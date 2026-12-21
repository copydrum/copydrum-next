import { create } from 'zustand';

interface DownloadHelpState {
  open: boolean;
  /** 이미 받아 둔 PDF. 공유 창은 누른 순간 바로 열려야 해서 미리 받아 둔다. */
  files: File[];
  show: (file: File | null) => void;
  close: () => void;
}

/** 휴대폰에서 같은 악보를 다시 받으려 할 때 뜨는 "저장이 안 되셨나요?" 안내창 상태 */
export const useDownloadHelpStore = create<DownloadHelpState>((set) => ({
  open: false,
  files: [],
  show: (file) =>
    set((state) => {
      const kept = state.open ? state.files.filter((f) => f.name !== file?.name) : [];
      return { open: true, files: file ? [...kept, file] : kept };
    }),
  close: () => set({ open: false, files: [] }),
}));
