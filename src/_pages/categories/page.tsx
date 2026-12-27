'use client';
import { pickCover } from '@/lib/bookImages';
import { useLocaleRouter } from '@/hooks/useLocaleRouter';

import { useState, useEffect, useCallback, useMemo, useRef, useTransition } from 'react';
import { useSearchParams} from 'next/navigation';
import { supabase } from '../../lib/supabase';
import type { User } from '@supabase/supabase-js';
import React from 'react';
import { useCart } from '../../hooks/useCart';
import { generateDefaultThumbnail } from '../../lib/defaultThumbnail';
import { fetchUserFavorites, toggleFavorite } from '../../lib/favorites';
import MainHeader from '../../components/common/MainHeader';
import Footer from '../../components/common/Footer';
import LocaleLink from '../../components/common/LocaleLink';
import { processCashPurchase } from '../../lib/cashPurchases';
import { hasPurchasedSheet } from '../../lib/purchaseCheck';
import StarRating from '../../components/reviews/StarRating';
import {
  SHEET_SELECT,
  fetchGenrePage,
  genrePageSize,
  genreQueryKey,
  isVideoGenre,
  readGenreQuery,
  type GenrePage,
} from '../../lib/categories/genreSheets';
import VideoSheetImage from '../../components/categories/VideoSheetImage';
import { splitCoverDrummer } from '../../lib/categories/coverDrummer';
import { fetchReviewStatsMap, type ReviewStatsMap } from '../../lib/reviews/reviewStats';
import { BankTransferInfoModal, PaymentMethodSelector, InsufficientCashModal, PayPalPaymentModal } from '../../components/payments';
import { VirtualAccountInfoModal } from '../../components/payments/VirtualAccountInfoModal';
import type { PaymentMethod } from '../../components/payments';
import { startSheetPurchase, buySheetNow } from '../../lib/payments';
import type { VirtualAccountInfo } from '../../lib/payments';
import { useTranslation } from 'react-i18next';

import { getSiteCurrency, convertFromKrw, formatCurrency as formatCurrencyUtil } from '../../lib/currency';
import { useSiteLanguage } from '../../hooks/useSiteLanguage';
import { useBuyNow } from '../../hooks/useBuyNow';
import { useEventSales } from '../../hooks/useEventSales';
import SalePrice from '../../components/event-sale/SalePrice';
import { useUserCredits } from '../../hooks/useUserCredits';
import Seo from '../../components/Seo';
import { buildCategorySeoStrings } from '../../lib/seo';
import { languageDomainMap } from '../../config/languageDomainMap';
import {
  cleanYouTubeTitle,
  expandKoreanAliases,
  parseYouTubeVideoId,
  stripGluedFillers,
} from '../../lib/search/queryHelpers';

interface Category {
  id: string;
  name: string;
  description: string;
  slug: string | null;
}

interface DrumSheet {
  id: string;
  title: string;
  artist: string;
  category_id: string;
  difficulty: string;
  price: number;
  tempo?: number;
  preview_image_url: string;
  is_featured: boolean;
  created_at: string;
  categories?: { name: string } | null;
  thumbnail_url?: string;
  thumbnail_url_en?: string | null;
  album_name?: string;
  page_count?: number;
  sales_type?: 'INSTANT' | 'PREORDER';
  youtube_url?: string | null;
  sales_count?: number | null;
  view_count_7d?: number | null;
  view_count_total?: number | null;
  category_ids?: string[]; // drum_sheet_categories에서 가져온 추가 카테고리 ID 목록
  slug: string;
}

/** DB에는 난이도가 한국어("초급/중급/고급")로 저장돼 있어 필터 값(beginner…)과 맞춘다 */
const DIFFICULTY_CODES: Record<string, string> = { 초급: 'beginner', 중급: 'intermediate', 고급: 'advanced' };
const normalizeDifficulty = (value: string | null | undefined) => (value ? DIFFICULTY_CODES[value.trim()] ?? value : '');

/** 정렬 값. 비어 있으면 화면에 따라 기본값(검색: 관련도순, 목록: 최신순)을 쓴다 */
const SORT_VALUES = ['relevance', 'popular', 'newest', 'oldest', 'price-low', 'price-high'];
const parseSortParam = (value: string | null | undefined) => (value && SORT_VALUES.includes(value) ? value : '');

/**
 * 검색어에서 빼고 찾는 말. 구글에서 "곡명 + drum sheet" 처럼 검색하던 습관대로 쳐도 찾히게 한다.
 * 곡명·가수가 이 말을 포함하면(예: "Cover Me") 원래 검색어 그대로 맞는 곡이 맨 위에 온다.
 */
// 곡명일 리가 거의 없는 말: 항상 뺀다
const SEARCH_FILLER_WORDS = new Set([
  'drum', 'drums', 'drummer', 'sheet', 'sheets', 'score', 'scores', 'pdf', 'tab', 'tabs',
  'notation', 'notations', 'transcription', 'transcriptions',
  'partitura', 'partition', 'noten', 'schlagzeug', 'batteria', 'bateria', 'batterie',
  '악보', '드럼', '드럼악보', '드럼보', '채보', 'ドラム', '楽譜', 'ドラム譜', '譜面', '鼓谱', '架子鼓', '乐谱', '鼓譜', '樂譜',
]);
// 곡명에도 쓰이는 말("Cover Me", "Music"): 이것까지 뺀 결과는 뒤로 보낸다
const SEARCH_WEAK_FILLER_WORDS = new Set(['music', 'cover', 'covers', 'chart', 'charts']);

/** DB 행을 목록용 악보로 정리한다 (서버 첫 화면과 브라우저 조회가 같이 쓴다) */
function normalizeSheetRows(data: any[]): DrumSheet[] {
  const sheetMap = new Map<string, DrumSheet>();

  data.forEach((sheet: any) => {
    const normalizedCategory =
      Array.isArray(sheet?.categories) && sheet.categories.length > 0
        ? sheet.categories[0]
        : sheet?.categories ?? null;

    const relationCategoryIds = Array.isArray(sheet?.drum_sheet_categories)
      ? sheet.drum_sheet_categories
          .map((relation: any) => relation?.category_id)
          .filter((id: string | null | undefined): id is string => Boolean(id))
      : [];

    const existing = sheetMap.get(sheet.id);
    const mergedCategoryIds = new Set<string>([
      ...(existing?.category_ids || []),
      ...relationCategoryIds,
    ]);

    sheetMap.set(sheet.id, {
      ...existing,
      ...sheet,
      categories: normalizedCategory ? { name: normalizedCategory.name ?? '' } : null,
      category_ids: Array.from(mergedCategoryIds),
    } as DrumSheet);
  });

  return Array.from(sheetMap.values());
}

/**
 * 서버에서 읽은 장르 화면의 한 쪽. 첫 HTML 에 곡 목록이 바로 들어가고(구글 Soft 404 방지),
 * 쪽·정렬·필터를 바꾸면 주소가 바뀌면서 새 쪽이 이 값으로 다시 온다.
 */
export interface CategoriesInitialData {
  categories: Category[];
  sheets: any[];
  /** 조건에 맞는 전체 곡 수 */
  total: number;
  /** 이 쪽의 조건 (genreQueryKey) */
  queryKey: string;
  /** 첫 화면에 보여 준 장르 (slug 또는 id) */
  categoryParam: string;
}

const CategoriesPage: React.FC<{ initialData?: CategoriesInitialData | null }> = ({ initialData = null }) => {
  // ... existing code ...

  const searchParams = useSearchParams();
  const router = useLocaleRouter();
  const [user, setUser] = useState<User | null>(null);
  const [categories, setCategories] = useState<Category[]>(() => initialData?.categories ?? []);
  const [drumSheets, setDrumSheets] = useState<DrumSheet[]>([]); // 검색·가수·앨범 결과
  // 일반 검색이 0곡이라 '비슷한 곡'(오타 허용)으로 보여 주는 중인 검색어
  const [fuzzyQuery, setFuzzyQuery] = useState('');
  const [reviewStats, setReviewStats] = useState<ReviewStatsMap>({});
  const [loading, setLoading] = useState(!initialData);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    () => searchParams.get('category') || (initialData && !searchParams.get('search') ? initialData.categoryParam : ''),
  );
  const [searchTerm, setSearchTerm] = useState<string>(() => searchParams.get('search') || '');
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<string>(() => parseSortParam(searchParams.get('sort')));
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>(() => searchParams.get('difficulty') || '');
  const [priceRange, setPriceRange] = useState(() => ({
    min: searchParams.get('priceMin') || '',
    max: searchParams.get('priceMax') || '',
  }));
  const [selectedArtist, setSelectedArtist] = useState<string>(() => searchParams.get('artist') || '');
  const [selectedAlbum, setSelectedAlbum] = useState<string>(() => searchParams.get('album') || '');
  const [currentPage, setCurrentPage] = useState<number>(() => {
    const pageParam = parseInt(searchParams.get('page') || '1', 10);
    return Number.isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;
  });
  const ITEMS_PER_PAGE = 20;
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [favoriteLoadingIds, setFavoriteLoadingIds] = useState<Set<string>>(new Set());
  const [buyingSheetId, setBuyingSheetId] = useState<string | null>(null);
  const [showInsufficientCashModal, setShowInsufficientCashModal] = useState(false);
  const [insufficientCashInfo, setInsufficientCashInfo] = useState<{ currentBalance: number; requiredAmount: number } | null>(null);
  const [showPayPalModal, setShowPayPalModal] = useState(false);
  const { i18n, t } = useTranslation();
  const { isKoreanSite } = useSiteLanguage();
  const fetchIdRef = useRef(0);
  const genreNavRef = useRef<HTMLElement>(null);
  const [mounted, setMounted] = useState(false);
  const isGenreList = !searchTerm.trim() && !selectedArtist && !selectedAlbum;
  const listKey = [selectedCategory, searchTerm.trim(), selectedArtist, selectedAlbum].join('|');
  const [loadedListKey, setLoadedListKey] = useState<string | null>(null);

  // 장르 목록은 주소의 조건(쪽·정렬·필터)대로 서버가 한 쪽씩 보낸다
  const [isNavigating, startNavigation] = useTransition();
  const isGenreUrl = !searchParams.get('search')?.trim() && !searchParams.get('artist') && !searchParams.get('album');
  const genreQuery = readGenreQuery((key) => searchParams.get(key), initialData?.categoryParam);
  const genreKey = genreQueryKey(genreQuery);
  // 서버가 못 읽었을 때만 브라우저가 직접 읽은 쪽
  const [clientGenrePage, setClientGenrePage] = useState<(GenrePage & { queryKey: string }) | null>(null);
  const genrePage = !isGenreUrl
    ? null
    : initialData?.queryKey === genreKey
      ? initialData
      : clientGenrePage?.queryKey === genreKey
        ? clientGenrePage
        : null;

  useEffect(() => {
    setMounted(true);
  }, []);

  // 통합 통화 로직 적용 (locale 기반)
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'copydrum.com';
  const currency = getSiteCurrency(hostname, i18n.language);

  // 장르 목록 (순서대로) - 한글 원본 (한글 사이트용)
  const genreListKo = ['가요', '팝', '락', 'CCM', '트로트/성인가요', '재즈', 'J-POP', 'C-POP', 'OST', '드럼솔로', '드럼커버'];

  // 영문 사이트용 장르 순서 (기준 순서)
  const genreListEn = ['팝', '락', '가요', '재즈', 'J-POP', 'C-POP', 'OST', 'CCM', '트로트/성인가요', '드럼솔로', '드럼커버'];

  // 현재 언어에 맞는 장르 목록 가져오기
  // 한국어(ko)는 genreListKo, 영어(en)는 genreListEn, 나머지 모든 언어는 genreListEn(영어 순서) 사용
  const genreList = i18n.language === 'ko' ? genreListKo : genreListEn;

  // 카테고리 이름을 번역하는 함수
  const getCategoryName = (categoryName: string | null | undefined): string => {
    if (!categoryName) return t('categoriesPage.categories.other');
    if (i18n.language === 'ko') return categoryName;

    const categoryMap: Record<string, string> = {
      '가요': t('categoriesPage.categories.kpop'),
      '팝': t('categoriesPage.categories.pop'),
      '락': t('categoriesPage.categories.rock'),
      'CCM': t('categoriesPage.categories.ccm'),
      '트로트/성인가요': t('categoriesPage.categories.trot'),
      '재즈': t('categoriesPage.categories.jazz'),
      'J-POP': t('categoriesPage.categories.jpop'),
      'OST': t('categoriesPage.categories.ost'),
      '드럼솔로': t('categoriesPage.categories.drumSolo'),
      '드럼커버': t('categoriesPage.categories.drumCover'),
      '기타': t('categoriesPage.categories.other'),
    };

    return categoryMap[categoryName] || categoryName;
  };

  // 난이도 이름을 번역하는 함수
  const getDifficultyName = (difficulty: string | null | undefined): string => {
    const code = normalizeDifficulty(difficulty);
    if (!code) return t('categoriesPage.difficultyNotSet');
    if (code === 'beginner') return t('categoriesPage.beginner');
    if (code === 'intermediate') return t('categoriesPage.intermediate');
    if (code === 'advanced') return t('categoriesPage.advanced');
    return code;
  };

  const { addToCart, isInCart } = useCart();

  const latestQueryRef = useRef(searchParams?.toString() ?? '');
  const priceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateQueryParams = useCallback(
    (updates: Record<string, string | null | undefined>, options: { replace?: boolean } = {}) => {
      // 앞서 누른 조건이 아직 주소에 안 들어갔어도 빠뜨리지 않게 마지막으로 보낸 조건에 이어 붙인다
      const newParams = new URLSearchParams(latestQueryRef.current);
      Object.entries(updates).forEach(([key, value]) => {
        if (
          value === undefined ||
          value === null ||
          value === '' ||
          (key === 'page' && value === '1')
        ) {
          newParams.delete(key);
        } else {
          newParams.set(key, value);
        }
      });
      const qs = newParams.toString();
      const url = qs ? `/categories?${qs}` : '/categories';
      latestQueryRef.current = qs;
      startNavigation(() => {
        if (options.replace) {
          router.replace(url);
        } else {
          router.push(url);
        }
      });
    },
    [router]
  );

  useEffect(() => {
    checkAuth();
    if (!initialData) loadCategories();
  }, []);

  useEffect(() => {
    // 장르 목록은 서버가 보낸 쪽을 쓴다
    if (isGenreList) return;
    // categories가 로드된 후에만 실행 (slug 변환을 위해 필요)
    if (categories.length > 0 || !selectedCategory) {
      loadDrumSheets();
    }
  }, [selectedCategory, searchTerm, selectedArtist, selectedAlbum, categories]);

  // 서버가 장르 목록을 못 읽었으면 브라우저가 직접 읽는다
  useEffect(() => {
    if (!isGenreUrl || genrePage || isNavigating || !genreQuery.category || categories.length === 0) return;
    let active = true;
    const category = categories.find((cat) => cat.id === genreQuery.category || cat.slug === genreQuery.category);
    (category
      ? fetchGenrePage(supabase, categories, category, genreQuery, i18n.language)
      : Promise.resolve({ sheets: [], total: 0 })
    )
      .catch((err): GenrePage => {
        console.error('Drum sheets loading error:', err);
        return { sheets: [], total: 0 };
      })
      .then((page) => {
        if (active) setClientGenrePage({ ...page, queryKey: genreKey });
      });
    return () => {
      active = false;
    };
  }, [isGenreUrl, genrePage, isNavigating, genreKey, categories]);

  // 주소가 바뀌면 화면 상태를 맞춘다. 누른 조건은 주소보다 먼저 화면에 표시되므로 상태가 바뀔 때는 돌리지 않는다
  useEffect(() => {
    latestQueryRef.current = searchParams?.toString() ?? '';
    const categoryParam = searchParams.get('category');
    const searchParam = searchParams.get('search') || '';
    const sortParam = parseSortParam(searchParams.get('sort'));
    const difficultyParamRaw = searchParams.get('difficulty');
    const difficultyParam = difficultyParamRaw && difficultyParamRaw !== 'all' ? difficultyParamRaw : '';
    const priceMinParam = searchParams.get('priceMin') || '';
    const priceMaxParam = searchParams.get('priceMax') || '';
    const artistParam = searchParams.get('artist') || '';
    const albumParam = searchParams.get('album') || '';
    const pageParam = parseInt(searchParams.get('page') || '1', 10);
    const normalizedPage = Number.isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;

    // 카테고리 파라미터가 없고 검색어가 없으면 첫 번째 장르로 자동 이동
    if (!categoryParam && !searchParam.trim() && categories.length > 0) {
      const firstGenre = genreList[0];
      const firstCategory = categories.find(cat => cat.name === firstGenre);
      if (firstCategory) {
        // slug 우선 사용, 없으면 ID
        const categoryParam = firstCategory.slug || firstCategory.id;
        setSelectedCategory(categoryParam);
        const newParams = new URLSearchParams(searchParams?.toString() ?? '');
        newParams.set('category', categoryParam);
        newParams.delete('page');
        const qs = newParams.toString();
        router.replace(qs ? `/categories?${qs}` : '/categories');
        return;
      }
    }

    const categoryValue = categoryParam || '';
    if (selectedCategory !== categoryValue) {
      setSelectedCategory(categoryValue);
    }
    if (searchTerm !== searchParam) {
      setSearchTerm(searchParam);
    }
    if (sortBy !== sortParam) {
      setSortBy(sortParam);
    }
    if (selectedDifficulty !== difficultyParam) {
      setSelectedDifficulty(difficultyParam);
    }
    // 가격을 입력하는 중이면 덮어쓰지 않는다
    if (!priceTimerRef.current && (priceRange.min !== priceMinParam || priceRange.max !== priceMaxParam)) {
      setPriceRange({ min: priceMinParam, max: priceMaxParam });
    }
    if (selectedArtist !== artistParam) {
      setSelectedArtist(artistParam);
    }
    if (selectedAlbum !== albumParam) {
      setSelectedAlbum(albumParam);
    }
    if (currentPage !== normalizedPage) {
      setCurrentPage(normalizedPage);
    }
  }, [searchParams, categories]);


  const checkAuth = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    } catch (err) {
      console.error('Auth check failed:', err);
    }
  };

  // ✅ Buy Now는 useBuyNow 훅을 사용


  const loadFavorites = useCallback(async () => {
    if (!user) {
      setFavoriteIds(new Set());
      setFavoriteLoadingIds(new Set());
      return;
    }

    try {
      const favorites = await fetchUserFavorites(user.id);
      setFavoriteIds(new Set(favorites.map((favorite) => favorite.sheet_id)));
      setFavoriteLoadingIds(new Set());
    } catch (err) {
      console.error('찜 목록 로드 오류:', err);
    }
  }, [user]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);


  const loadCategories = async () => {
    try {
      // slug 컬럼이 없을 수도 있으므로 먼저 기본 필드만 조회
      let { data, error } = await supabase
        .from('categories')
        .select('id, name, description')
        .order('name');

      if (error) throw error;

      // slug 컬럼 존재 여부 확인 후 재조회
      if (data && data.length > 0) {
        const { data: dataWithSlug, error: slugError } = await supabase
          .from('categories')
          .select('id, name, description, slug')
          .order('name');

        // slug 컬럼이 있으면 slug 포함 데이터 사용, 없으면 기본 데이터 사용
        if (!slugError && dataWithSlug) {
          setCategories(dataWithSlug);
        } else {
          // slug 없으면 null로 처리
          setCategories(data.map(cat => ({ ...cat, slug: null })));
        }
      } else {
        setCategories(data ?? []);
      }
    } catch (err) {
      console.error('Category loading error:', err);
      setLoading(false);
    }
  };

  const normalizeSheets = normalizeSheetRows;

  /** 검색어·결과 수 기록 (곡 선정 자료). 같은 브라우저 탭에서 같은 검색어는 한 번만. 실패해도 검색에 영향 없음 */
  const logSearch = (query: string, resultCount: number, exactCount: number, isFuzzy: boolean) => {
    try {
      const key = `cd_search_logged:${query.toLowerCase()}`;
      if (typeof window === 'undefined' || sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
      const device = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
      fetch('/api/search-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, resultCount, exactCount, isFuzzy, locale: i18n.language, device, isMember: Boolean(user) }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      // 기록 실패는 무시
    }
  };

  const loadDrumSheets = async () => {
    const trimmedSearch = searchTerm.trim();
    const requestKey = listKey;
    if (!trimmedSearch && !selectedArtist && !selectedAlbum) {
      setDrumSheets([]);
      setLoadedListKey(requestKey);
      setLoading(false);
      return;
    }

    const fetchId = ++fetchIdRef.current;
    setLoading(true);

    const baseSelect = SHEET_SELECT;

    try {
      if (trimmedSearch) {
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        // 통합 검색 로직 (cross-field flexible search)
        //
        // 지원 케이스:
        //  1) "윤종신 지난날"        → artist=윤종신, title=지난날 매칭
        //  2) "윤종신 - 지난날"      → 구분자(-, ·, |, /, : 등) 무시
        //  3) "윤종신 - 지 난날"     → 띄어쓰기 오류 무시 (정규화 키)
        //  4) "지난날"               → 단일 단어 부분 매칭
        //  5) "Heize Even if"        → 영문 다중 단어
        //  6) "헤이즈 (Heize) Even"  → 괄호 안 별칭/영문병기 무시
        //
        // 전략:
        //   A) DB에서는 광범위(loose) OR 쿼리로 후보 행을 가져옴
        //      - 각 단어 개별 ilike (title/artist/album_name)
        //      - normalized_key.ilike (artist+title 결합 정규화 키)
        //   B) 클라이언트에서 정밀 채점 (cross-field AND, 결합 매칭, 정규화)
        // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

        // PostgREST ilike 패턴에서만 % 와 _ 를 escape 한다
        const escapePattern = (s: string) => s.replace(/[%_]/g, (m) => `\\${m}`);

        // 단어 분리용 클린업: 구분자/특수문자를 공백으로 치환
        // (대시 - 는 반드시 포함해야 "윤종신 - 지난날"이 ["윤종신","지난날"]로 분리됨)
        const cleanQuery = trimmedSearch.replace(
          /[()[\]{},.!?;:'"\-_~`@#$^&*+=|<>/\\·•∙ㆍ]/g,
          ' ',
        );
        const rawWords = cleanQuery
          .split(/\s+/)
          .filter((w) => w.length > 0);
        // "superstition drum sheet" 처럼 곡명 뒤에 붙이는 말은 빼고 찾는다.
        // 1차: drum·sheet·pdf·악보 같은 말만 빼고 찾는다. 0건이면 2차: music·cover 까지 빼고 다시 찾는다.
        // 다 빼면 아무것도 안 남는 검색어("drum", "악보")는 원래 검색어 그대로 찾는다.
        const level1Words = rawWords.filter((w) => !SEARCH_FILLER_WORDS.has(w.toLowerCase()));
        const coreWords = level1Words.filter((w) => !SEARCH_WEAK_FILLER_WORDS.has(w.toLowerCase()));

        // normalized_key 컬럼과 동일한 방식으로 검색어 정규화
        // (괄호/대괄호 내용 제거 + 모든 공백 제거 + 한/영/숫자만 유지)
        const normalize = (s: string) =>
          s
            .toLowerCase()
            .replace(/\([^)]*\)/g, '')
            .replace(/\[[^\]]*\]/g, '')
            .replace(/\s+/g, '')
            .replace(/[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ一-鿿㐀-䶿々ぁ-ゖァ-ヺー]/g, '');

        const runSearch = async (searchWords: string[]): Promise<any[] | null> => {
        const coreQuery = searchWords.join(' ');
        // 빼는 말을 덜 뺀 검색어(원래 검색어 등). 이게 곡명·가수에 그대로 맞는 곡이 맨 위
        const priorityPhrases = Array.from(
          new Set([rawWords.join(' '), level1Words.join(' ')].filter((phrase) => phrase && phrase !== coreQuery)),
        );
        const hasFiller = priorityPhrases.length > 0;

        // 덜 뺀 검색어들의 정규화 값 (곡명이 "Cover Me", "Music" 처럼 빼는 말을 포함한 경우 대비)
        const priorityNormalized = priorityPhrases.map((phrase) => normalize(phrase));
        // 빼는 말을 뺀 검색어 기준
        const normalizedSearchQuery = normalize(coreQuery);

        // ── A) DB 광범위 OR 조회 (후보군 확보) ──────────────────
        const orConditions: string[] = [];

        // 각 단어를 title/artist/album_name 어디서든 매칭 (cross-field 후보군)
        searchWords.forEach((word) => {
          const wordPattern = `%${escapePattern(word)}%`;
          orConditions.push(`title.ilike.${wordPattern}`);
          orConditions.push(`artist.ilike.${wordPattern}`);
          orConditions.push(`album_name.ilike.${wordPattern}`);
        });

        // 정규화된 전체 검색어 (artist+title 결합/공백 오류/괄호 무시 모두 처리)
        if (normalizedSearchQuery.length > 0) {
          const normalizedPattern = `%${escapePattern(normalizedSearchQuery)}%`;
          orConditions.push(`normalized_key.ilike.${normalizedPattern}`);
        }

        // 빼는 말이 있으면, 원래 검색어 전체가 곡명·가수에 그대로 들어간 곡도 후보로 가져온다
        priorityPhrases.forEach((phrase, index) => {
          const phrasePattern = `%${escapePattern(phrase)}%`;
          orConditions.push(`title.ilike.${phrasePattern}`);
          orConditions.push(`artist.ilike.${phrasePattern}`);
          if (priorityNormalized[index]) {
            orConditions.push(`normalized_key.ilike.%${escapePattern(priorityNormalized[index])}%`);
          }
        });

        if (orConditions.length === 0) return [];

        // 여러 낱말 검색은 낱말마다 넓게 찾다 보니("wipe out" 의 "out") 최신 500곡 안에 맞는 곡이 못 들어올 수 있다.
        // 검색어 전체가 곡명·가수에 그대로 들어간 곡은 따로 먼저 가져와 합친다.
        const phraseConditions: string[] = [];
        if (searchWords.length > 1) {
          const phrasePattern = `%${escapePattern(coreQuery)}%`;
          phraseConditions.push(`title.ilike.${phrasePattern}`, `artist.ilike.${phrasePattern}`);
          if (normalizedSearchQuery.length > 0) {
            phraseConditions.push(`normalized_key.ilike.%${escapePattern(normalizedSearchQuery)}%`);
          }
        }
        const broadQuery = () =>
          supabase
            .from('drum_sheets')
            .select(baseSelect)
            .eq('is_active', true)
            .or(orConditions.join(','))
            .order('created_at', { ascending: false })
            .limit(500); // 안전 상한선
        // 한꺼번에 올린 선주문 곡이 500곡 자리를 채워 바로 받을 수 있는 곡이 빠지지 않게 따로 가져온다
        const [broadResult, preorderResult, phraseResult] = await Promise.all([
          broadQuery().or('sales_type.is.null,sales_type.neq.PREORDER'),
          broadQuery().eq('sales_type', 'PREORDER'),
          phraseConditions.length > 0
            ? supabase
                .from('drum_sheets')
                .select(baseSelect)
                .eq('is_active', true)
                .or(phraseConditions.join(','))
                .limit(200)
            : Promise.resolve({ data: [] as any[], error: null }),
        ]);

        if (broadResult.error) {
          throw broadResult.error;
        }
        if (preorderResult.error) {
          throw preorderResult.error;
        }
        const mergedById = new Map<string, any>();
        for (const row of [
          ...((phraseResult.data as any[]) || []),
          ...((broadResult.data as any[]) || []),
          ...((preorderResult.data as any[]) || []),
        ]) {
          if (row?.id && !mergedById.has(row.id)) mergedById.set(row.id, row);
        }
        const data = Array.from(mergedById.values());

        if (fetchId !== fetchIdRef.current) return null;

        // ── B) 클라이언트 정밀 채점 & 필터링 ─────────────────────
        const exactLower = coreQuery.toLowerCase();
        const noSpacesLower = coreQuery.replace(/\s+/g, '').toLowerCase();
        const priorityLower = priorityPhrases.map((phrase) => phrase.toLowerCase());

        const scored = (data || [])
          .map((sheet: any) => {
            const title: string = sheet.title || '';
            const artist: string = sheet.artist || '';
            const album: string = sheet.album_name || '';

            const titleLower = title.toLowerCase();
            const artistLower = artist.toLowerCase();
            const albumLower = album.toLowerCase();

            // 정규화 (괄호 제거 + 공백 제거 + 한/영/숫자만)
            const titleN = normalize(title);
            const artistN = normalize(artist);
            const albumN = normalize(album);

            // artist+title / title+artist 결합 (cross-field 매칭용)
            const combinedAT = artistN + titleN;
            const combinedTA = titleN + artistN;

            let score = 0;

            // (1) 원본 그대로 단일 필드 포함 (가장 높은 점수)
            if (titleLower.includes(exactLower)) score = 100;
            else if (artistLower.includes(exactLower)) score = 95;
            else if (albumLower.includes(exactLower)) score = 90;
            // (2) 공백 제거 후 단일 필드 포함
            else if (noSpacesLower && titleLower.replace(/\s+/g, '').includes(noSpacesLower)) score = 85;
            else if (noSpacesLower && artistLower.replace(/\s+/g, '').includes(noSpacesLower)) score = 80;
            else if (noSpacesLower && albumLower.replace(/\s+/g, '').includes(noSpacesLower)) score = 75;
            // (3) 정규화 후 단일 필드 포함 (괄호/특수문자 제거 효과)
            else if (normalizedSearchQuery && titleN.includes(normalizedSearchQuery)) score = 78;
            else if (normalizedSearchQuery && artistN.includes(normalizedSearchQuery)) score = 73;
            else if (normalizedSearchQuery && albumN.includes(normalizedSearchQuery)) score = 68;
            // (4) artist+title / title+artist 결합 매칭
            //     예: 검색 "윤종신지난날" → artistN("윤종신")+titleN("지난날")="윤종신지난날" 매칭
            else if (normalizedSearchQuery && combinedAT.includes(normalizedSearchQuery)) score = 65;
            else if (normalizedSearchQuery && combinedTA.includes(normalizedSearchQuery)) score = 62;
            // (5) 다중 단어 cross-field AND
            //     각 단어가 title/artist/album/결합 어디서든 매칭되면 통과
            //     예: "윤종신 지난날" → "윤종신"은 artistN, "지난날"은 titleN
            else if (searchWords.length > 1) {
              const allWordsMatch = searchWords.every((word) => {
                const wn = normalize(word);
                if (!wn) return true;
                return (
                  titleN.includes(wn) ||
                  artistN.includes(wn) ||
                  albumN.includes(wn) ||
                  combinedAT.includes(wn) ||
                  combinedTA.includes(wn)
                );
              });
              if (allWordsMatch) score = 50;
            }
            // (6) 단일 단어 — DB ilike가 이미 매칭했으므로 통과
            else if (searchWords.length === 1) {
              const wn = normalize(searchWords[0]);
              if (
                titleN.includes(wn) ||
                artistN.includes(wn) ||
                albumN.includes(wn)
              ) {
                score = 30;
              }
            }

            // 원래 검색어(빼는 말 포함)가 곡명·가수에 그대로 들어간 곡은 맨 위로
            if (hasFiller) {
              for (let i = 0; i < priorityPhrases.length; i += 1) {
                const base = 200 - i * 20;
                const phraseLower = priorityLower[i];
                const phraseN = priorityNormalized[i];
                let bonus = 0;
                if (titleLower.includes(phraseLower) || (phraseN && titleN.includes(phraseN))) bonus = base;
                else if (artistLower.includes(phraseLower) || (phraseN && artistN.includes(phraseN))) bonus = base - 5;
                else if (phraseN && (combinedAT.includes(phraseN) || combinedTA.includes(phraseN))) bonus = base - 10;
                if (bonus > score) score = bonus;
                if (bonus > 0) break;
              }
            }

            return { sheet, score };
          })
          .filter((item) => item.score > 0)
          .sort(
            (a, b) =>
              b.score - a.score ||
              // 똑같이 맞는 곡끼리는 바로 받을 수 있는 곡이 먼저
              Number(a.sheet.sales_type === 'PREORDER') - Number(b.sheet.sales_type === 'PREORDER') ||
              new Date(b.sheet.created_at).getTime() -
                new Date(a.sheet.created_at).getTime(),
          )
          .map((item) => item.sheet);
        return scored;
        };

        const firstWords = level1Words.length > 0 ? level1Words : rawWords;
        let scored: any[] | null = [];
        const youTubeId = parseYouTubeVideoId(trimmedSearch);
        // 유튜브 영상 제목만으로 찾은 결과는 정확한 곡이 아니라 '비슷한 곡'으로 알린다
        let youTubeLoose = false;

        if (youTubeId) {
          // 유튜브 주소를 붙여 넣은 검색: ① 그 영상이 걸린 악보 ② 없으면 영상 제목·채널 이름으로 찾는다
          const { data: videoHits } = await supabase
            .from('drum_sheets')
            .select(baseSelect)
            .eq('is_active', true)
            .ilike('youtube_url', `%${youTubeId}%`)
            .limit(20);
          if (fetchId !== fetchIdRef.current) return;
          scored = videoHits || [];
          if (scored.length === 0) {
            try {
              const res = await fetch(`/api/youtube-title?id=${encodeURIComponent(youTubeId)}`);
              const info = res.ok ? ((await res.json()) as { title?: string; author?: string }) : null;
              if (fetchId !== fetchIdRef.current) return;
              const titleWords = cleanYouTubeTitle(info?.title || '').split(/\s+/).filter(Boolean);
              const authorWords = (info?.author || '')
                .replace(/\s*-\s*topic$/i, '')
                .replace(/vevo$/i, '')
                .split(/\s+/)
                .filter(Boolean);
              if (titleWords.length > 0) {
                scored = await runSearch([...authorWords, ...titleWords]);
                if (scored === null) return;
                if (scored.length === 0) {
                  scored = await runSearch(titleWords);
                  if (scored === null) return;
                  youTubeLoose = scored.length > 0;
                }
              }
            } catch {
              // 제목을 못 받으면 0건으로 둔다
            }
          }
        } else {
          scored = await runSearch(firstWords);
          if (scored === null) return;
          if (scored.length === 0 && coreWords.length > 0 && coreWords.length < firstWords.length) {
            scored = await runSearch(coreWords);
            if (scored === null) return;
          }
          const baseWords = coreWords.length > 0 ? coreWords : firstWords;
          // 한글로 쓴 해외 가수·곡 (와이프아웃 → wipe out, 티나터너 → tina turner)
          if (scored.length === 0) {
            const aliasWords = expandKoreanAliases(baseWords);
            if (aliasWords) {
              scored = await runSearch(aliasWords);
              if (scored === null) return;
            }
          }
          // 뒤에 붙여 쓴 '드럼·악보' 떼기 (체념드럼 → 체념)
          if (scored.length === 0) {
            const stripped = stripGluedFillers(baseWords);
            if (stripped && stripped.length > 0) {
              scored = await runSearch(stripped);
              if (scored === null) return;
              if (scored.length === 0) {
                const aliasStripped = expandKoreanAliases(stripped);
                if (aliasStripped) {
                  scored = await runSearch(aliasStripped);
                  if (scored === null) return;
                }
              }
            }
          }
        }

        if (scored === null) return;
        // 그래도 0곡이면 오타를 허용해 비슷한 곡을 찾는다 (superstision → Superstition, 지난낧 → 지난날)
        let usedFuzzy = youTubeLoose;
        if (scored.length === 0 && !youTubeId) {
          const fuzzyTerm = (coreWords.length > 0 ? coreWords : firstWords).join(' ');
          const { data: fuzzyHits, error: fuzzyError } = await supabase.rpc('search_sheets_fuzzy', {
            q: fuzzyTerm,
            max_results: 30,
          });
          if (fetchId !== fetchIdRef.current) return;
          if (!fuzzyError && Array.isArray(fuzzyHits) && fuzzyHits.length > 0) {
            const order = new Map<string, number>(fuzzyHits.map((hit: { id: string }, index: number) => [hit.id, index]));
            const { data: fuzzySheets, error: fuzzySheetsError } = await supabase
              .from('drum_sheets')
              .select(baseSelect)
              .in('id', Array.from(order.keys()))
              .eq('is_active', true);
            if (fetchId !== fetchIdRef.current) return;
            if (!fuzzySheetsError && fuzzySheets && fuzzySheets.length > 0) {
              scored = [...fuzzySheets].sort((a: any, b: any) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
              usedFuzzy = true;
            }
          } else if (fuzzyError) {
            console.warn('비슷한 곡 검색 실패:', fuzzyError.message);
          }
        }

        setFuzzyQuery(usedFuzzy ? trimmedSearch : '');
        setDrumSheets(normalizeSheets(scored));
        // 정확히 맞은 곡 수와 '비슷한 곡' 여부를 따로 남긴다 (사이트에 없는 곡을 뽑기 위해)
        logSearch(trimmedSearch, scored.length, usedFuzzy ? 0 : scored.length, usedFuzzy);
      } else if (selectedArtist || selectedAlbum) {
        // 아티스트나 앨범 필터가 있을 때는 카테고리 제한 없이 모든 곡을 가져옴
        let query = supabase
          .from('drum_sheets')
          .select(baseSelect)
          .eq('is_active', true);

        if (selectedArtist) {
          query = query.eq('artist', selectedArtist);
        }
        if (selectedAlbum) {
          query = query.eq('album_name', selectedAlbum);
        }

        const { data, error } = await query
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        if (fetchId !== fetchIdRef.current) return;
        setDrumSheets(normalizeSheets(data || []));
      }
    } catch (err) {
      console.error('Drum sheets loading error:', err);
    } finally {
      if (fetchId === fetchIdRef.current) {
        setLoadedListKey(requestKey);
        setLoading(false);
      }
    }
  };


  // 썸네일 순서: 등록 썸네일 → 유튜브 영상 썸네일 → 기본 그림
  // (미리보기 악보는 작게 줄이면 흰 종이로만 보여 쓰지 않는다)
  // (Spotify에서 썸네일을 못 가져온 곡이 회색 기본 그림으로만 보이지 않게)
  const getThumbnailUrl = (sheet: DrumSheet): string => {
    const cover = pickCover(sheet, i18n.language);
    if (cover) {
      // 유튜브 maxresdefault 는 고화질 원본이 없는 영상이면 회색 '…' 그림(120px)이나 빈칸이 된다.
      // 목록 썸네일은 작게 보이므로 항상 있는 hqdefault 로 바꿔 쓴다.
      if (/(ytimg\.com|img\.youtube\.com)\/vi\//.test(cover)) {
        return cover.replace(/\/(maxresdefault|sddefault)\.(jpg|webp)/, '/hqdefault.jpg').replace('/vi_webp/', '/vi/');
      }
      return cover;
    }
    const videoId = extractYouTubeVideoId(sheet.youtube_url);
    if (videoId) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    return generateDefaultThumbnail(400, 400);
  };

  const extractYouTubeVideoId = (url: string | null | undefined): string | null => {
    if (!url) return null;
    try {
      const parsed = new URL(url);
      if (parsed.hostname.includes('youtu.be')) return parsed.pathname.replace('/', '');
      if (parsed.searchParams.has('v')) return parsed.searchParams.get('v');
      const pathMatch = parsed.pathname.match(/\/embed\/([^/?]+)/);
      if (pathMatch && pathMatch[1]) return pathMatch[1];
      const shortsMatch = parsed.pathname.match(/\/shorts\/([^/?]+)/);
      if (shortsMatch && shortsMatch[1]) return shortsMatch[1];
    } catch {
      // ignore
    }
    return null;
  };

  // 모바일에서는 장르 탭이 가로 스크롤이라, 선택된 탭이 화면 밖이면 가운데로 옮긴다
  useEffect(() => {
    const nav = genreNavRef.current;
    const active = nav?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    const navRect = nav.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    const left = activeRect.left - navRect.left + nav.scrollLeft - (nav.clientWidth - activeRect.width) / 2;
    nav.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [selectedCategory, categories.length, searchTerm]);

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setSearchTerm('');
    setCurrentPage(1);
    updateQueryParams(
      {
        category: categoryId || null,
        search: null,
        page: null,
      }
    );
  };

  const handleAddToCart = async (sheetId: string) => {
    // 비회원은 로그인 없이 게스트 장바구니(localStorage)에 담는다.
    if (!user) {
      await addToCart(sheetId);
      return;
    }

    try {
      const alreadyPurchased = await hasPurchasedSheet(user.id, sheetId);
      if (alreadyPurchased) {
        const targetSheet = drumSheets.find((sheet) => sheet.id === sheetId);

        const title = targetSheet?.title || '';
        alert(t('categoriesPage.alreadyPurchased', { title }));
        return;
      }
    } catch (error) {
      console.error('장바구니 담기 전 구매 이력 확인 오류:', error);
      alert(t('categoriesPage.purchaseCheckError'));
      return;
    }

    await addToCart(sheetId);
  };

  const [buyingNowSheetId, setBuyingNowSheetId] = useState<string | null>(null);

  // ✅ 공유 useBuyNow 훅 사용
  const buyNow = useBuyNow(user);
  const eventSales = useEventSales();
  const handleBankTransferConfirm = buyNow.handleBankTransferConfirm;
  const { credits } = useUserCredits(user);

  const handleBuyNow = async (sheet: DrumSheet) => {
    await buyNow.handleBuyNow({
      id: sheet.id,
      title: sheet.title,
      price: Math.max(0, sheet.price ?? 0),
    });
  };



  const handleToggleFavorite = async (sheetId: string) => {
    if (!user) {
      alert(t('categoriesPage.loginRequired'));
      return;
    }

    const wasFavorite = favoriteIds.has(sheetId);

    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (wasFavorite) {
        next.delete(sheetId);
      } else {
        next.add(sheetId);
      }
      return next;
    });

    setFavoriteLoadingIds((prev) => {
      const next = new Set(prev);
      next.add(sheetId);
      return next;
    });

    try {
      const isNowFavorite = await toggleFavorite(sheetId, user.id);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (isNowFavorite) {
          next.add(sheetId);
        } else {
          next.delete(sheetId);
        }
        return next;
      });
    } catch (error) {
      console.error('찜하기 처리 오류:', error);
      alert(t('categoriesPage.favoriteError'));
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (wasFavorite) {
          next.add(sheetId);
        } else {
          next.delete(sheetId);
        }
        return next;
      });
    } finally {
      setFavoriteLoadingIds((prev) => {
        const next = new Set(prev);
        next.delete(sheetId);
        return next;
      });
    }
  };

  // Helper function to remove spaces and convert to lowercase for fuzzy search
  // Helper function to remove spaces and convert to lowercase for fuzzy search
  const normalizeString = (str: string): string => {
    return str.replace(/\s+/g, '').toLowerCase();
  };

  const formatCurrency = (value: number) => {
    const convertedAmount = convertFromKrw(value, currency, i18n.language);
    return formatCurrencyUtil(convertedAmount, currency);
  };

  const getDisplayPrice = (sheet: DrumSheet) => {
    return sheet.price;
  };

  const isSearchMode = Boolean(searchTerm.trim());
  // 정렬 기본값: 검색 결과는 관련도순, 장르·카테고리 목록은 최신순
  const defaultSort = isSearchMode ? 'relevance' : 'newest';
  const effectiveSort = sortBy || defaultSort;

  // Filtered sheets based on search, category, difficulty, price range, artist, album
  const filteredSheets = React.useMemo(() => {
    // 장르 목록은 DB 에서 이미 거르고 정렬한 한 쪽이다
    if (isGenreList) return normalizeSheetRows(genrePage?.sheets ?? []);

    let filtered = [...drumSheets];

    // 검색 필터링은 loadDrumSheets()에서 이미 수행됨 (공백 무시, 괄호 제거, 다중 단어 AND 등)
    // 여기서 중복 필터링하면 loadDrumSheets의 유연한 매칭 결과가 무효화될 수 있으므로 스킵
    // (예: "헤이즈 Even if" 검색 시 artist "헤이즈 (Heize)"의 괄호 내용 때문에 매칭 실패)

    // Category filter는 제거 - loadDrumSheets에서 이미 category_id로 필터링됨
    // (slug를 UUID와 비교하는 문제 방지)

    // Artist filter
    if (selectedArtist) {
      filtered = filtered.filter(sheet => sheet.artist === selectedArtist);
    }

    // Album filter
    if (selectedAlbum) {
      filtered = filtered.filter(sheet => sheet.album_name === selectedAlbum);
    }

    // Difficulty filter
    if (selectedDifficulty && selectedDifficulty !== 'all') {
      filtered = filtered.filter(sheet => normalizeDifficulty(sheet.difficulty) === selectedDifficulty);
    }

    // Price range filter (입력값은 화면에 보이는 통화 기준이다)
    const shownPrice = (sheet: DrumSheet) => convertFromKrw(getDisplayPrice(sheet), currency, i18n.language);
    if (priceRange.min) {
      const minPrice = parseFloat(priceRange.min);
      if (!Number.isNaN(minPrice)) {
        filtered = filtered.filter(sheet => shownPrice(sheet) >= minPrice);
      }
    }
    if (priceRange.max) {
      const maxPrice = parseFloat(priceRange.max);
      if (!Number.isNaN(maxPrice)) {
        filtered = filtered.filter(sheet => shownPrice(sheet) <= maxPrice);
      }
    }

    // Sort
    let sorted = [...filtered];
    switch (effectiveSort) {
      case 'popular':
        // 판매 수 많은 순 → 최근 7일 조회수 → 전체 조회수. 모두 같으면 원래 순서(검색: 관련도, 목록: 최신) 유지
        sorted.sort(
          (a, b) =>
            (b.sales_count ?? 0) - (a.sales_count ?? 0) ||
            (b.view_count_7d ?? 0) - (a.view_count_7d ?? 0) ||
            (b.view_count_total ?? 0) - (a.view_count_total ?? 0),
        );
        break;
      case 'newest':
        // 바로 받는 곡과 구매 후 제작 곡을 나누지 않고 올린 순서대로
        sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      case 'oldest':
        sorted.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        break;
      case 'price-low':
        sorted.sort((a, b) => getDisplayPrice(a) - getDisplayPrice(b));
        break;
      case 'price-high':
        sorted.sort((a, b) => getDisplayPrice(b) - getDisplayPrice(a));
        break;
      default:
        break;
    }

    return sorted;
  }, [isGenreList, genrePage, drumSheets, searchTerm, selectedCategory, selectedDifficulty, priceRange, effectiveSort, selectedArtist, selectedAlbum, currency, i18n.language]);

  const itemsPerPage = isGenreList
    ? genrePageSize(categories.find((c) => c.id === selectedCategory || c.slug === selectedCategory)?.name)
    : ITEMS_PER_PAGE;
  const resultCount = isGenreList ? genrePage?.total ?? 0 : filteredSheets.length;
  const totalPages = Math.ceil(resultCount / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedSheets = isGenreList ? filteredSheets : filteredSheets.slice(startIndex, startIndex + itemsPerPage);

  // 지금 보이는 쪽의 별점만 읽는다
  const visibleSheetIds = paginatedSheets.map((sheet) => sheet.id).join(',');
  useEffect(() => {
    if (!visibleSheetIds) return;
    let active = true;
    fetchReviewStatsMap(visibleSheetIds.split(',')).then((stats) => {
      if (active) setReviewStats((prev) => ({ ...prev, ...stats }));
    });
    return () => {
      active = false;
    };
  }, [visibleSheetIds]);

  // 장르·검색 조건이 바뀐 직후에는 이전 목록이 남아 있으므로 새 목록이 올 때까지 로딩으로 취급
  const hasListCriteria = Boolean(selectedCategory || searchTerm.trim() || selectedArtist || selectedAlbum);
  const listLoading = isGenreList
    ? !genrePage || genreQuery.category !== selectedCategory || (genrePage.sheets.length === 0 && genrePage.total > 0)
    : loading || (hasListCriteria && loadedListKey !== listKey);
  // 같은 장르에서 쪽·정렬·필터만 바꾸는 중: 목록을 지우지 않고 흐리게 둔다
  const listRefreshing = isGenreList && isNavigating && !listLoading;

  useEffect(() => {
    // 마지막 쪽보다 뒤를 열었으면 마지막 쪽으로 옮긴다
    if (isNavigating || (isGenreList ? !genrePage : listLoading) || !totalPages || currentPage <= totalPages) return;
    const clampedPage = Math.max(1, totalPages);
    setCurrentPage(clampedPage);
    updateQueryParams(
      {
        page: clampedPage > 1 ? String(clampedPage) : null,
      },
      { replace: true }
    );
  }, [isNavigating, isGenreList, genrePage, listLoading, totalPages, currentPage, updateQueryParams]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    updateQueryParams(
      {
        page: page > 1 ? String(page) : null,
      }
    );
  };

  // Build SEO strings
  const selectedCategoryObj = categories.find(cat => cat.id === selectedCategory || cat.slug === selectedCategory);
  const categoryName = selectedCategoryObj ? getCategoryName(selectedCategoryObj.name) : '';
  const isYouTubeCategory = isVideoGenre(selectedCategoryObj?.name);
  const categorySeo = categoryName ? buildCategorySeoStrings(categoryName, t) : {
    title: `${t('categoriesPage.pageTitle')} | COPYDRUM`,
    description: t('categoriesPage.pageDescription'),
  };
  
  // Build canonical URL
  const baseUrl = languageDomainMap[i18n.language as keyof typeof languageDomainMap] || (typeof window !== 'undefined' ? window.location.origin : '');
  const canonicalUrl = baseUrl ? `${baseUrl}/categories${selectedCategory ? `?category=${selectedCategory}` : ''}` : '/categories';

  const hasListFilters = Boolean(selectedDifficulty || priceRange.min || priceRange.max);

  const genreCategories = genreList
    .map((name) => categories.find((cat) => cat.name === name))
    .filter((cat): cat is Category => Boolean(cat));

  const headingTitle = isSearchMode
    ? t('categoriesPage.searchResultsTitle', { query: searchTerm.trim() })
    : selectedArtist
      ? `${selectedArtist}${t('categoriesPage.artistSongs')}`
      : selectedAlbum
        ? `${selectedAlbum} ${t('categoriesPage.album')}`
        : categoryName || t('categoriesPage.pageTitle');

  const clearArtistAlbum = () => {
    setSelectedArtist('');
    setSelectedAlbum('');
    setCurrentPage(1);
    updateQueryParams({ artist: null, album: null, page: null });
  };

  const setDifficulty = (value: string) => {
    setSelectedDifficulty(value);
    setCurrentPage(1);
    updateQueryParams({ difficulty: value || null, page: null });
  };

  const setPrice = (key: 'min' | 'max', value: string) => {
    const next = { ...priceRange, [key]: value };
    setPriceRange(next);
    setCurrentPage(1);
    // 글자를 칠 때마다 목록을 다시 읽지 않게 입력이 멈추면 적용한다
    if (priceTimerRef.current) clearTimeout(priceTimerRef.current);
    priceTimerRef.current = setTimeout(() => {
      priceTimerRef.current = null;
      updateQueryParams({ priceMin: next.min || null, priceMax: next.max || null, page: null });
    }, 400);
  };

  const resetFilters = () => {
    if (priceTimerRef.current) clearTimeout(priceTimerRef.current);
    priceTimerRef.current = null;
    setSelectedDifficulty('');
    setPriceRange({ min: '', max: '' });
    setCurrentPage(1);
    updateQueryParams({ difficulty: null, priceMin: null, priceMax: null, page: null });
  };

  const changeSort = (value: string) => {
    setSortBy(value);
    setCurrentPage(1);
    updateQueryParams({ sort: value === defaultSort ? null : value, page: null });
  };

  const activeFilters: { key: string; label: string; onRemove: () => void }[] = [
    ...(selectedDifficulty
      ? [{ key: 'difficulty', label: getDifficultyName(selectedDifficulty), onRemove: () => setDifficulty('') }]
      : []),
    ...(priceRange.min
      ? [{ key: 'min', label: t('categoriesPage.priceFrom', { value: priceRange.min }), onRemove: () => setPrice('min', '') }]
      : []),
    ...(priceRange.max
      ? [{ key: 'max', label: t('categoriesPage.priceTo', { value: priceRange.max }), onRemove: () => setPrice('max', '') }]
      : []),
  ];


  const renderCartButton = (sheet: DrumSheet, variant: 'icon' | 'compact') => {
    const inCart = isInCart(sheet.id);
    const label = inCart ? t('categoriesPage.inCart') : t('categoriesPage.addToCart');
    if (variant === 'icon') {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void handleAddToCart(sheet.id);
          }}
          disabled={inCart}
          aria-label={label}
          title={label}
          className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border transition-colors ${
            inCart ? 'border-blue-200 bg-blue-50 text-blue-600' : 'border-gray-200 text-gray-700 active:bg-gray-100 hover:border-blue-200 hover:text-blue-700'
          }`}
        >
          <i className={`${inCart ? 'ri-check-line' : 'ri-shopping-cart-2-line'} text-lg`} />
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          void handleAddToCart(sheet.id);
        }}
        disabled={inCart}
        aria-label={label}
        title={label}
        className={`inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
          inCart ? 'bg-blue-50 text-blue-600' : 'bg-ink text-white hover:bg-ink-light'
        }`}
      >
        <i className={inCart ? 'ri-check-line' : 'ri-shopping-cart-2-line'} />
        {/* 좁은 PC 화면에서는 글자가 세로로 깨져서 그림만 보여 준다 */}
        <span className="hidden xl:inline">{label}</span>
      </button>
    );
  };

  const renderFavoriteButton = (sheet: DrumSheet, className = '') => {
    const isFavorite = favoriteIds.has(sheet.id);
    const isFavoriteLoading = favoriteLoadingIds.has(sheet.id);
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          void handleToggleFavorite(sheet.id);
        }}
        disabled={isFavoriteLoading}
        aria-label={isFavorite ? t('categoriesPage.favoriteRemove') : t('categoriesPage.favoriteAdd')}
        className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full transition-colors ${
          isFavorite ? 'bg-rose-50 text-rose-500' : 'text-gray-400 hover:bg-gray-100 hover:text-rose-500'
        } ${isFavoriteLoading ? 'cursor-not-allowed opacity-60' : ''} ${className}`}
      >
        <i className={`ri-heart-${isFavorite ? 'fill' : 'line'} text-lg`} />
      </button>
    );
  };

  const renderFilterControls = () => (
    <div className="space-y-5 md:flex md:flex-wrap md:items-end md:gap-6 md:space-y-0">
      <div>
        <p className="mb-2 text-sm font-semibold text-gray-800">{t('categoriesPage.difficultyLabelFilter')}</p>
        <div className="flex flex-wrap gap-2">
          {[
            { value: '', label: t('categoriesPage.allDifficulties') },
            { value: 'beginner', label: t('categoriesPage.beginner') },
            { value: 'intermediate', label: t('categoriesPage.intermediate') },
            { value: 'advanced', label: t('categoriesPage.advanced') },
          ].map((option) => (
            <button
              key={option.value || 'all'}
              type="button"
              onClick={() => setDifficulty(option.value)}
              aria-pressed={selectedDifficulty === option.value}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                selectedDifficulty === option.value ? 'bg-ink text-white' : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-gray-800">
          {t('categoriesPage.priceRange')} <span className="font-normal text-gray-400">({currency})</span>
        </p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={t('categoriesPage.min')}
            value={priceRange.min}
            onChange={(e) => setPrice('min', e.target.value)}
            className="h-10 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 md:w-28"
          />
          <span className="text-gray-400">~</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={t('categoriesPage.max')}
            value={priceRange.max}
            onChange={(e) => setPrice('max', e.target.value)}
            className="h-10 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 md:w-28"
          />
        </div>
      </div>

      {activeFilters.length > 0 && (
        <button type="button" onClick={resetFilters} className="text-sm font-medium text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline md:pb-2">
          {t('categoriesPage.resetFilters')}
        </button>
      )}
    </div>
  );

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (page) => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 2,
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* SEO Meta Tags */}
      <Seo
        title={categorySeo.title}
        description={categorySeo.description}
        canonicalUrl={canonicalUrl}
        locale={i18n.language}
      />

      <div className="hidden md:block">
        <MainHeader user={user} />
      </div>

      <main className="mx-auto max-w-7xl px-4 pb-14 pt-4 sm:px-6 md:pt-8 lg:px-8">
        {buyNow.bankTransferInfo ? (
          <div className="mb-4 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-gray-700">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-blue-900">{t('categoriesPage.bankTransferInfo')}</h3>
              <button type="button" onClick={() => buyNow.closeBankTransferModal()} className="text-xs text-blue-600 hover:text-blue-800">
                {t('categoriesPage.close')}
              </button>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div>
                <span className="font-medium text-gray-900">{t('categoriesPage.bank')}</span> {buyNow.bankTransferInfo.bankName}
              </div>
              <div>
                <span className="font-medium text-gray-900">{t('categoriesPage.accountNumber')}</span> {buyNow.bankTransferInfo.accountNumber}
              </div>
              <div>
                <span className="font-medium text-gray-900">{t('categoriesPage.accountHolder')}</span> {buyNow.bankTransferInfo.depositor}
              </div>
              <div>
                <span className="font-medium text-gray-900">{t('categoriesPage.depositAmount')}</span>{' '}
                {formatCurrency(buyNow.bankTransferInfo.amount ?? 0)}
              </div>
              {buyNow.bankTransferInfo.expectedDepositor ? (
                <div className="sm:col-span-2">
                  <span className="font-medium text-gray-900">{t('categoriesPage.depositorName')}</span>{' '}
                  <span className="font-semibold text-blue-600">{buyNow.bankTransferInfo.expectedDepositor}</span>
                </div>
              ) : null}
            </div>
            {buyNow.bankTransferInfo.message ? <p className="mt-3 text-xs text-gray-600">{buyNow.bankTransferInfo.message}</p> : null}
          </div>
        ) : null}

        {/* 장르 */}
        <nav
          ref={genreNavRef}
          aria-label={t('categoriesPage.categoryLabel')}
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {genreCategories.map((category) => {
            const isActive = !isSearchMode && (selectedCategory === category.id || selectedCategory === category.slug);
            const categoryParam = category.slug || category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setSelectedArtist('');
                  setSelectedAlbum('');
                  setSelectedCategory(categoryParam);
                  setSearchTerm('');
                  setCurrentPage(1);
                  updateQueryParams({ category: categoryParam, search: null, artist: null, album: null, page: null });
                }}
                className={`flex-shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-semibold transition-colors md:text-sm ${
                  isActive ? 'bg-ink text-white' : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                {getCategoryName(category.name)}
              </button>
            );
          })}
        </nav>

        {/* 제목 · 결과 수 · 필터 · 정렬 */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between md:mt-6">
          <div className="min-w-0">
            <h1 className="line-clamp-2 break-words text-xl font-extrabold text-gray-900 sm:truncate md:text-3xl">{headingTitle}</h1>
            {/* 곡 수는 검색·가수·앨범 결과에서만 보여 준다 (장르 화면에는 표시하지 않음) */}
            {!isGenreList && (
              <p className="mt-0.5 text-sm text-gray-500" suppressHydrationWarning>
                {listLoading ? '\u00a0' : t('categoriesPage.resultsCount', { count: filteredSheets.length })}
                {(selectedArtist || selectedAlbum) && (
                  <button type="button" onClick={clearArtistAlbum} className="ml-3 font-medium text-blue-700 hover:underline">
                    {t('categoriesPage.backToAllSheets')}
                  </button>
                )}
              </p>
            )}
            {isSearchMode && !listLoading && fuzzyQuery && fuzzyQuery === searchTerm.trim() && filteredSheets.length > 0 && (
              <p className="mt-1 text-sm text-amber-700">
                <i className="ri-information-line mr-1 align-[-2px]" />
                {t('categoriesPage.fuzzyNotice', { query: fuzzyQuery })}
              </p>
            )}
          </div>
          <div className="flex flex-shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((open) => !open)}
              aria-expanded={showFilters}
              className={`relative inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
                showFilters || activeFilters.length > 0 ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <i className="ri-equalizer-line text-base" />
              {t('categoriesPage.filter')}
              {activeFilters.length > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] font-bold text-white">
                  {activeFilters.length}
                </span>
              )}
            </button>
            <div className="relative min-w-0">
              <select
                value={effectiveSort}
                onChange={(e) => changeSort(e.target.value)}
                aria-label={t('categoriesPage.sort')}
                className="h-10 w-full appearance-none truncate rounded-full border border-gray-200 bg-white pl-3.5 pr-8 text-sm font-semibold text-gray-700 outline-none hover:bg-gray-50 focus:ring-2 focus:ring-blue-100"
              >
                {isSearchMode && <option value="relevance">{t('categoriesPage.sortRelevance')}</option>}
                <option value="popular">{t('categoriesPage.sortPopular')}</option>
                <option value="newest">{t('categoriesPage.sortNewest')}</option>
                <option value="price-low">{t('categoriesPage.sortPriceLow')}</option>
                <option value="price-high">{t('categoriesPage.sortPriceHigh')}</option>
              </select>
              <i className="ri-arrow-down-s-line pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
            </div>
          </div>
        </div>

        {/* 적용된 필터 */}
        {activeFilters.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {activeFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={filter.onRemove}
                aria-label={`${filter.label} ${t('categoriesPage.removeFilter')}`}
                className="inline-flex items-center gap-1 rounded-full bg-blue-50 py-1 pl-3 pr-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                {filter.label}
                <i className="ri-close-line text-sm" />
              </button>
            ))}
            <button type="button" onClick={resetFilters} className="text-xs font-medium text-gray-500 hover:text-gray-800 hover:underline">
              {t('categoriesPage.resetFilters')}
            </button>
          </div>
        )}

        {/* PC 필터 바 */}
        {showFilters && (
          <div className="mt-3 hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:block">{renderFilterControls()}</div>
        )}

        {/* 목록 */}
        <div
          aria-busy={listRefreshing}
          className={`mt-4 transition-opacity md:mt-5 ${listRefreshing ? 'pointer-events-none opacity-50' : ''}`}
        >
          {listLoading ? (
            <div className="py-20 text-center text-gray-500">
              <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-b-2 border-blue-600" />
              <p className="text-sm font-medium" suppressHydrationWarning>{t('categoriesPage.loadingSheetsMessage')}</p>
            </div>
          ) : paginatedSheets.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white px-6 py-14 text-center shadow-sm">
              <i className="ri-file-music-line text-4xl text-gray-300" />
              <p className="mt-3 font-semibold text-gray-700">{isSearchMode ? t('categoriesPage.noSearchResults') : t('categoriesPage.noSheets')}</p>
              <p className="mt-1 text-sm text-gray-500">{t('categoriesPage.tryDifferentSearch')}</p>
              <p className="mt-5 text-sm text-gray-500">{t('categoriesPage.customOrderCta')}</p>
              <button
                type="button"
                onClick={() =>
                  router.push(searchTerm.trim() ? `/custom-order?title=${encodeURIComponent(searchTerm.trim())}` : '/custom-order')
                }
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <i className="ri-edit-line" />
                {t('categoriesPage.customOrderCtaButton')}
              </button>
            </div>
          ) : isYouTubeCategory ? (
            /* 드럼솔로·드럼커버: 영상 썸네일 카드 */
            <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-3">
              {paginatedSheets.map((sheet, index) => {
                const card = splitCoverDrummer(sheet.title, sheet.artist);
                return (
                  <div key={sheet.id} className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md">
                    <LocaleLink href={`/drum-sheet/${sheet.slug}`} prefetch={false} className="relative block text-left" aria-label={sheet.title}>
                      <VideoSheetImage
                        videoId={extractYouTubeVideoId(sheet.youtube_url)}
                        thumbnailUrl={sheet.thumbnail_url}
                        previewUrl={sheet.preview_image_url}
                        priority={index < 6}
                      />
                    </LocaleLink>
                    <div className="flex flex-1 flex-col p-3 md:p-4">
                      <LocaleLink href={`/drum-sheet/${sheet.slug}`} prefetch={false} className="text-left">
                        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-gray-900 group-hover:text-blue-700 md:text-base">{card.title}</h3>
                        <p className="mt-0.5 truncate text-xs text-gray-500 md:text-sm">{card.artist}</p>
                        {card.drummer && (
                          <p className="mt-0.5 truncate text-xs font-medium text-gray-700 md:text-sm">
                            {t('categoriesPage.drummerLabel', { name: card.drummer })}
                          </p>
                        )}
                      </LocaleLink>
                      {(sheet.difficulty || sheet.page_count) && (
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-gray-500 md:text-xs">
                          {sheet.difficulty && (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 font-semibold text-gray-700">{getDifficultyName(sheet.difficulty)}</span>
                          )}
                          {sheet.page_count ? <span>{t('freeLessons.card.pages', { count: sheet.page_count })}</span> : null}
                        </p>
                      )}
                      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                        <SalePrice
                          price={getDisplayPrice(sheet)}
                          event={eventSales.getActiveEvent(sheet.id)}
                          size="sm"
                          stacked
                          regularClassName="text-sm font-bold text-gray-900"
                        />
                        <div className="flex items-center gap-1">
                          <span className="hidden md:block">{renderFavoriteButton(sheet)}</span>
                          {renderCartButton(sheet, 'icon')}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              {/* 모바일: 한 줄 목록 + 바로 담기 */}
              <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white px-3 shadow-sm md:hidden">
                {paginatedSheets.map((sheet) => (
                  <li key={sheet.id} className="flex items-center gap-3 py-2.5">
                    <LocaleLink href={`/drum-sheet/${sheet.slug}`} prefetch={false} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <img
                        src={getThumbnailUrl(sheet)}
                        alt=""
                        loading="lazy"
                        className="h-14 w-14 flex-shrink-0 rounded-lg border border-gray-100 object-cover"
                        onError={(event) => {
                          (event.target as HTMLImageElement).src = generateDefaultThumbnail(200, 200);
                        }}
                        onLoad={(event) => {
                          // 유튜브가 그림 없는 영상에 주는 회색 '…' 그림(가로 120px)이면 기본 그림으로
                          const img = event.currentTarget;
                          if (img.naturalWidth > 0 && img.naturalWidth <= 120 && /ytimg\.com|img\.youtube\.com/.test(img.src)) {
                            img.src = generateDefaultThumbnail(200, 200);
                          }
                        }}
                      />
                      <span className="min-w-0">
                        <span className="line-clamp-2 break-words text-[15px] font-semibold leading-snug text-gray-900">{sheet.title}</span>
                        <span className="block truncate text-xs text-gray-500">{sheet.artist}</span>
                        <span className="mt-0.5 flex items-center gap-2">
                          <SalePrice
                            price={getDisplayPrice(sheet)}
                            event={eventSales.getActiveEvent(sheet.id)}
                            size="sm"
                            regularClassName="text-sm font-bold text-gray-900"
                          />
                          <StarRating rating={reviewStats[sheet.id]?.avgRating ?? 0} count={reviewStats[sheet.id]?.reviewCount ?? 0} />
                        </span>
                      </span>
                    </LocaleLink>
                    {renderCartButton(sheet, 'icon')}
                  </li>
                ))}
              </ul>

              {/* PC: 표 */}
              <div className="hidden overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm md:block">
                <table className="w-full table-fixed">
                  <thead className="border-b border-gray-100 bg-gray-50/80">
                    <tr className="text-left text-xs font-semibold text-gray-500">
                      <th className="w-[40%] px-5 py-3">{t('categoriesPage.colSheet')}</th>
                      <th className="w-[17%] px-4 py-3">{t('categoriesPage.tableAlbum')}</th>
                      <th className="w-[13%] px-4 py-3">{t('categoriesPage.colPrice')}</th>
                      <th className="w-[30%] px-3 py-3 text-right xl:px-5">{t('categoriesPage.colActions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {paginatedSheets.map((sheet) => (
                      <tr key={sheet.id} className="group transition-colors hover:bg-gray-50/70">
                        <td className="px-5 py-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <LocaleLink href={`/drum-sheet/${sheet.slug}`} prefetch={false} className="flex-shrink-0" aria-label={sheet.title}>
                              <img
                                src={getThumbnailUrl(sheet)}
                                alt=""
                                loading="lazy"
                                className="h-12 w-12 rounded-lg border border-gray-100 object-cover"
                                onError={(event) => {
                                  (event.target as HTMLImageElement).src = generateDefaultThumbnail(200, 200);
                                }}
                                onLoad={(event) => {
                                  const img = event.currentTarget;
                                  if (img.naturalWidth > 0 && img.naturalWidth <= 120 && /ytimg\.com|img\.youtube\.com/.test(img.src)) {
                                    img.src = generateDefaultThumbnail(200, 200);
                                  }
                                }}
                              />
                            </LocaleLink>
                            <div className="min-w-0">
                              <LocaleLink href={`/drum-sheet/${sheet.slug}`} prefetch={false}
                                title={sheet.title}
                                className="block max-w-full truncate text-left text-[15px] font-semibold text-gray-900 hover:text-blue-700"
                              >
                                {sheet.title}
                              </LocaleLink>
                              <div className="flex min-w-0 items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedArtist(sheet.artist);
                                    setCurrentPage(1);
                                    updateQueryParams({ artist: sheet.artist, page: null });
                                  }}
                                  className="truncate text-left text-sm text-gray-500 hover:text-blue-700"
                                >
                                  {sheet.artist}
                                </button>
                                <StarRating rating={reviewStats[sheet.id]?.avgRating ?? 0} count={reviewStats[sheet.id]?.reviewCount ?? 0} />
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {sheet.album_name ? (
                            <button
                              type="button"
                              title={sheet.album_name}
                              onClick={() => {
                                setSelectedAlbum(sheet.album_name || '');
                                setCurrentPage(1);
                                updateQueryParams({ album: sheet.album_name, page: null });
                              }}
                              className="block max-w-full truncate text-left text-sm text-gray-600 hover:text-blue-700"
                            >
                              {sheet.album_name}
                            </button>
                          ) : (
                            <span className="text-sm text-gray-300">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <SalePrice
                            price={getDisplayPrice(sheet)}
                            event={eventSales.getActiveEvent(sheet.id)}
                            size="sm"
                            stacked
                            regularClassName="text-sm font-bold text-gray-900"
                          />
                        </td>
                        <td className="px-3 py-3 xl:px-5">
                          <div className="flex items-center justify-end gap-1.5">
                            {renderFavoriteButton(sheet)}
                            {renderCartButton(sheet, 'compact')}
                            {/* 평소엔 연한 테두리로 두고, 줄에 마우스를 올리면 진하게 바꿔 표를 가볍게 한다 */}
                            <button
                              type="button"
                              onClick={() => void handleBuyNow(sheet)}
                              disabled={buyingNowSheetId === sheet.id}
                              className="inline-flex flex-shrink-0 items-center whitespace-nowrap rounded-lg border border-blue-200 bg-white px-3 py-[7px] text-xs font-semibold text-blue-600 transition hover:!bg-blue-700 group-hover:border-blue-600 group-hover:bg-blue-600 group-hover:text-white focus-visible:border-blue-600 focus-visible:bg-blue-600 focus-visible:text-white disabled:opacity-60"
                            >
                              {buyingNowSheetId === sheet.id ? t('sheet.buyNowProcessing') || '처리 중...' : t('sheet.buyNow')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* 페이지 나누기 */}
        {!listLoading && totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              aria-label="Previous page"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <i className="ri-arrow-left-s-line text-lg" />
            </button>
            <span className="px-3 text-sm text-gray-600 md:hidden">
              {currentPage} / {totalPages}
            </span>
            <div className="hidden items-center gap-1.5 md:flex">
              {pageNumbers.map((page, index) => (
                <React.Fragment key={page}>
                  {index > 0 && page - pageNumbers[index - 1] > 1 && <span className="px-1 text-gray-400">…</span>}
                  <button
                    type="button"
                    onClick={() => handlePageChange(page)}
                    aria-current={currentPage === page ? 'page' : undefined}
                    className={`h-10 min-w-[40px] rounded-full px-3 text-sm font-semibold transition-colors ${
                      currentPage === page ? 'bg-ink text-white' : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                </React.Fragment>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              aria-label="Next page"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <i className="ri-arrow-right-s-line text-lg" />
            </button>
          </div>
        )}
      </main>

      <Footer />

      {/* 모바일 필터 창 */}
      {showFilters && (
        // 떠 있는 채팅 버튼(z-[9999])보다 위에 띄워 [결과 보기]를 가리지 않게 한다
        <div className="fixed inset-0 z-[10000] flex items-end bg-black/50 md:hidden" onClick={() => setShowFilters(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('categoriesPage.filter')}
            className="w-full rounded-t-3xl bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-gray-200" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">{t('categoriesPage.filter')}</h2>
              <button type="button" onClick={() => setShowFilters(false)} aria-label={t('categoriesPage.close')} className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100">
                <i className="ri-close-line text-xl" />
              </button>
            </div>
            {renderFilterControls()}
            <button
              type="button"
              onClick={() => setShowFilters(false)}
              className="mt-6 w-full rounded-xl bg-blue-600 py-3.5 text-base font-bold text-white hover:bg-blue-700"
            >
              {t('categoriesPage.applyFilters')}
              {(!isGenreList || hasListFilters) && !listLoading &&
                !listRefreshing &&
                ` · ${t('categoriesPage.resultsCount', { count: resultCount })}`}
            </button>
          </div>
        </div>
      )}

      {/* ✅ 공유 useBuyNow 훅의 모달들 */}
      <PaymentMethodSelector
        open={buyNow.showPaymentSelector}
        amount={buyNow.pendingSheet ? buyNow.pendingSheet.price : 0}
        onSelect={buyNow.handlePaymentMethodSelect}
        onClose={buyNow.closePaymentSelector}
        context="buyNow"
        userCredits={credits}
      />

      <BankTransferInfoModal
        open={buyNow.showBankTransferModal}
        amount={buyNow.pendingSheet ? buyNow.pendingSheet.price : 0}
        userName={(user?.user_metadata?.name as string | undefined) ?? user?.email ?? undefined}
        onConfirm={buyNow.handleBankTransferConfirm}
        onClose={buyNow.closeBankTransferModal}
        processing={buyNow.paymentProcessing}
        orderCreated={!!buyNow.bankTransferInfo}
        successMessage={t('categoriesPage.bankTransferCreated') || '무통장입금 계좌가 생성되었습니다. 입금을 완료해주세요.'}
      />

      {buyNow.showPayPalModal && buyNow.pendingSheet && (
        <PayPalPaymentModal
          open={buyNow.showPayPalModal}
          amount={buyNow.pendingSheet.price}
          orderTitle={buyNow.pendingSheet.title}
          onClose={buyNow.closePayPalModal}
          onSuccess={(response) => {
            buyNow.closePayPalModal();
            // PayPal은 리다이렉트되므로 여기서 추가 처리 불필요할 수 있음
          }}
          onError={(error) => {
            console.error('PayPal 결제 오류:', error);
            alert(t('categoriesPage.purchaseError'));
          }}
          initiatePayment={buyNow.handlePayPalInitiate}
        />
      )}


      <VirtualAccountInfoModal
        open={buyNow.showVirtualAccountModal}
        amount={buyNow.pendingSheet ? buyNow.pendingSheet.price : 0}
        virtualAccountInfo={buyNow.virtualAccountInfo}
        onClose={buyNow.closeVirtualAccountModal}
      />

      {
        insufficientCashInfo && (
          <InsufficientCashModal
            open={showInsufficientCashModal}
            currentBalance={insufficientCashInfo.currentBalance}
            requiredAmount={insufficientCashInfo.requiredAmount}
            onClose={() => {
              setShowInsufficientCashModal(false);
              setInsufficientCashInfo(null);
            }}
          />
        )
      }
    </div >
  );
};

export default CategoriesPage;
