// 채팅 주제 버튼을 눌렀을 때 보여 주는 안내·바로가기 문구 (사이트 17개 언어).
// 주제 버튼은 메시지를 보내지 않는다. 안내를 먼저 보여 주고, 고객이 실제 질문을 쓰면 그때 전송한다.

export type ChatTopic = 'payment' | 'custom' | 'other';
export const CHAT_TOPICS: ChatTopic[] = ['payment', 'custom', 'other'];

export interface ChatTopicStrings {
  /** 주제별 안내 + 되묻는 질문 */
  guide: Record<ChatTopic, string>;
  linkPurchases: string;
  linkLogin: string;
  linkCustomNew: string;
  linkCustomStatus: string;
  linkFaq: string;
  /** 회원의 최근 주문제작 상태. {title} = 곡 제목 */
  orderQuoted: string;
  orderInProgress: string;
  orderCompleted: string;
  linkOrderDetail: string;
  /** 로그인하지 않은 고객: 회원가입 없이 주문해도 계정이 자동 생성된다는 안내 */
  guestNote: string;
  linkSetPassword: string;
  /** 비회원 첫 질문 직후 이메일 요청 */
  emailAskOptional: string;
}

const TOPIC_STRINGS: Record<string, ChatTopicStrings> = {
  ko: {
    guestNote: "회원가입 없이 주문하셨어도 주문에 쓴 이메일로 계정이 만들어져 있어요. 비밀번호를 정하고 로그인하시면 주문을 볼 수 있어요.",
    linkSetPassword: "비밀번호 정하기",
    guide: {
      payment:
        '구매한 악보는 로그인 후 구매내역에서 바로 다운로드하실 수 있어요.\n결제했는데 악보가 안 보이면, 주문에 쓴 이메일과 곡 제목을 아래에 적어 주세요. 확인해 드릴게요.',
      custom:
        '주문제작은 신청서를 남겨 주시면 견적을 보내 드려요.\n이미 신청하셨다면 주문제작 내역에서 견적과 진행 상황을 볼 수 있어요. 궁금한 점은 곡 제목과 함께 아래에 적어 주세요.',
      other: '어떤 점이 궁금하세요? 아래에 편하게 적어 주시면 확인하고 답변드릴게요.',
    },
    linkPurchases: '구매내역 보기',
    linkLogin: '로그인하기',
    linkCustomNew: '주문제작 신청하기',
    linkCustomStatus: '주문제작 내역 보기',
    linkFaq: '자주 묻는 질문',
    orderQuoted: "'{title}' 견적이 도착했어요. 주문 화면에서 금액을 확인하고 결제하실 수 있어요.",
    orderInProgress: "'{title}' 악보를 제작하고 있어요. 완성되면 주문 화면에서 다운로드하실 수 있어요.",
    orderCompleted: "'{title}' 악보가 완성됐어요. 주문 화면에서 다운로드하실 수 있어요.",
    linkOrderDetail: '주문 확인하기',
    emailAskOptional:
      '답변이 오면 이메일로 알려드릴게요. 이메일을 남기지 않으면 창을 닫은 뒤에는 답변이 온 것을 알려드릴 수 없어요.',
  },
  en: {
    guestNote: "Ordered without signing up? An account was created with the email you used. Set a password and sign in to see your order.",
    linkSetPassword: "Set a password",
    guide: {
      payment:
        "Sheets you've bought can be downloaded from your purchase history after you sign in.\nPaid but can't see your sheet? Type the email you ordered with and the song title below, and we'll check it.",
      custom:
        "Send us a custom order request and we'll reply with a quote.\nAlready requested one? You can see the quote and progress in your custom orders. For questions, type the song title and your question below.",
      other: "What would you like to know? Type it below and we'll get back to you.",
    },
    linkPurchases: 'Purchase history',
    linkLogin: 'Sign in',
    linkCustomNew: 'Request a custom sheet',
    linkCustomStatus: 'My custom orders',
    linkFaq: 'FAQ',
    orderQuoted: 'Your quote for "{title}" is ready. Open the order to see the price and pay.',
    orderInProgress: 'We\'re working on "{title}". You can download it from the order page once it\'s done.',
    orderCompleted: '"{title}" is finished. You can download it from the order page.',
    linkOrderDetail: 'View order',
    emailAskOptional:
      "We'll email you when we reply. Without an email, we can't let you know once you close this window.",
  },
  ja: {
    guestNote: "会員登録なしでご注文された場合も、ご注文時のメールアドレスでアカウントが作成されています。パスワードを設定してログインすると、注文を確認できます。",
    linkSetPassword: "パスワードを設定",
    guide: {
      payment:
        '購入した楽譜は、ログイン後に購入履歴からダウンロードできます。\n決済したのに楽譜が見つからない場合は、ご注文時のメールアドレスと曲名を下にご記入ください。確認いたします。',
      custom:
        '楽譜制作は、お申し込みいただくとお見積もりをお送りします。\nすでにお申し込みの方は、制作依頼の履歴でお見積もりと進行状況を確認できます。ご質問は曲名と一緒に下にご記入ください。',
      other: 'どのようなことでお困りですか？下にご記入いただければ、確認してお返事します。',
    },
    linkPurchases: '購入履歴を見る',
    linkLogin: 'ログイン',
    linkCustomNew: '楽譜制作を依頼する',
    linkCustomStatus: '制作依頼の履歴',
    linkFaq: 'よくある質問',
    orderQuoted: '「{title}」のお見積もりが届いています。注文画面で金額を確認してお支払いいただけます。',
    orderInProgress: '「{title}」の楽譜を制作中です。完成後、注文画面からダウンロードできます。',
    orderCompleted: '「{title}」の楽譜が完成しました。注文画面からダウンロードできます。',
    linkOrderDetail: '注文を確認する',
    emailAskOptional:
      '返信が届いたらメールでお知らせします。メールアドレスがない場合、画面を閉じた後に返信をお知らせできません。',
  },
  'zh-CN': {
    guestNote: "即使未注册就下单，系统也已用您填写的邮箱创建了账户。设置密码并登录后即可查看订单。",
    linkSetPassword: "设置密码",
    guide: {
      payment:
        '登录后即可在购买记录中下载已购买的乐谱。\n如果已付款却找不到乐谱，请在下方填写下单邮箱和歌曲名称，我们会为您核查。',
      custom:
        '提交定制申请后，我们会给您报价。\n如果已经申请，可以在定制订单中查看报价和进度。如有疑问，请在下方写下歌曲名称和问题。',
      other: '您想了解什么？请在下方留言，我们会尽快回复您。',
    },
    linkPurchases: '查看购买记录',
    linkLogin: '登录',
    linkCustomNew: '申请定制乐谱',
    linkCustomStatus: '我的定制订单',
    linkFaq: '常见问题',
    orderQuoted: '“{title}”的报价已出。您可以在订单页面查看金额并付款。',
    orderInProgress: '“{title}”的乐谱正在制作中。完成后可在订单页面下载。',
    orderCompleted: '“{title}”的乐谱已完成。您可以在订单页面下载。',
    linkOrderDetail: '查看订单',
    emailAskOptional: '我们回复后会通过邮件通知您。如果不留邮箱，关闭窗口后我们将无法通知您。',
  },
  'zh-TW': {
    guestNote: "即使未註冊就下單，系統也已用您填寫的電子郵件建立帳戶。設定密碼並登入後即可查看訂單。",
    linkSetPassword: "設定密碼",
    guide: {
      payment:
        '登入後即可在購買紀錄中下載已購買的樂譜。\n如果已付款卻找不到樂譜，請在下方填寫下單時的電子郵件和歌曲名稱，我們會為您確認。',
      custom:
        '送出訂製申請後，我們會提供報價給您。\n如果已經申請，可以在訂製訂單中查看報價和進度。如有疑問，請在下方寫下歌曲名稱和問題。',
      other: '您想了解什麼？請在下方留言，我們會盡快回覆您。',
    },
    linkPurchases: '查看購買紀錄',
    linkLogin: '登入',
    linkCustomNew: '申請訂製樂譜',
    linkCustomStatus: '我的訂製訂單',
    linkFaq: '常見問題',
    orderQuoted: '「{title}」的報價已完成。您可以在訂單頁面查看金額並付款。',
    orderInProgress: '「{title}」的樂譜正在製作中。完成後可在訂單頁面下載。',
    orderCompleted: '「{title}」的樂譜已完成。您可以在訂單頁面下載。',
    linkOrderDetail: '查看訂單',
    emailAskOptional: '我們回覆後會以電子郵件通知您。如果不留電子郵件，關閉視窗後我們將無法通知您。',
  },
  de: {
    guestNote: "Ohne Registrierung bestellt? Mit Ihrer E-Mail-Adresse wurde ein Konto erstellt. Legen Sie ein Passwort fest und melden Sie sich an, um Ihre Bestellung zu sehen.",
    linkSetPassword: "Passwort festlegen",
    guide: {
      payment:
        'Gekaufte Noten können Sie nach der Anmeldung in Ihrer Kaufhistorie herunterladen.\nBezahlt, aber keine Noten zu sehen? Schreiben Sie unten die E-Mail-Adresse Ihrer Bestellung und den Songtitel, wir prüfen das.',
      custom:
        'Senden Sie uns eine Anfrage für individuelle Noten, und Sie erhalten ein Angebot.\nSchon angefragt? Angebot und Stand sehen Sie in Ihren Sonderanfertigungen. Bei Fragen schreiben Sie unten den Songtitel und Ihre Frage.',
      other: 'Was möchten Sie wissen? Schreiben Sie uns unten, wir melden uns bei Ihnen.',
    },
    linkPurchases: 'Kaufhistorie',
    linkLogin: 'Anmelden',
    linkCustomNew: 'Noten anfertigen lassen',
    linkCustomStatus: 'Meine Sonderanfertigungen',
    linkFaq: 'Häufige Fragen',
    orderQuoted: 'Ihr Angebot für „{title}“ ist da. Auf der Bestellseite sehen Sie den Preis und können bezahlen.',
    orderInProgress: 'Wir arbeiten an „{title}“. Nach Fertigstellung können Sie die Noten auf der Bestellseite herunterladen.',
    orderCompleted: '„{title}“ ist fertig. Sie können die Noten auf der Bestellseite herunterladen.',
    linkOrderDetail: 'Bestellung ansehen',
    emailAskOptional:
      'Wir benachrichtigen Sie per E-Mail, sobald wir antworten. Ohne E-Mail-Adresse können wir Sie nach dem Schließen des Fensters nicht erreichen.',
  },
  fr: {
    guestNote: "Commandé sans inscription ? Un compte a été créé avec votre e-mail. Définissez un mot de passe et connectez-vous pour voir votre commande.",
    linkSetPassword: "Définir un mot de passe",
    guide: {
      payment:
        "Vos partitions achetées sont téléchargeables dans votre historique d'achats après connexion.\nVous avez payé mais ne voyez pas la partition ? Indiquez ci-dessous l'e-mail de la commande et le titre du morceau, nous vérifierons.",
      custom:
        "Envoyez-nous une demande de partition sur mesure et nous vous répondrons avec un devis.\nDemande déjà envoyée ? Le devis et l'avancement sont visibles dans vos commandes sur mesure. Pour toute question, écrivez ci-dessous le titre du morceau et votre question.",
      other: 'Que souhaitez-vous savoir ? Écrivez-nous ci-dessous et nous vous répondrons.',
    },
    linkPurchases: 'Historique d’achats',
    linkLogin: 'Se connecter',
    linkCustomNew: 'Demander une partition',
    linkCustomStatus: 'Mes commandes sur mesure',
    linkFaq: 'FAQ',
    orderQuoted: 'Votre devis pour « {title} » est prêt. Ouvrez la commande pour voir le prix et payer.',
    orderInProgress: 'Nous travaillons sur « {title} ». Vous pourrez télécharger la partition depuis la page de commande une fois terminée.',
    orderCompleted: '« {title} » est terminé. Vous pouvez télécharger la partition depuis la page de commande.',
    linkOrderDetail: 'Voir la commande',
    emailAskOptional:
      'Nous vous préviendrons par e-mail dès que nous répondrons. Sans e-mail, nous ne pourrons pas vous prévenir une fois la fenêtre fermée.',
  },
  es: {
    guestNote: "¿Pediste sin registrarte? Se creó una cuenta con el correo que usaste. Crea una contraseña e inicia sesión para ver tu pedido.",
    linkSetPassword: "Crear contraseña",
    guide: {
      payment:
        'Puedes descargar las partituras que compraste en tu historial de compras después de iniciar sesión.\n¿Pagaste y no ves la partitura? Escribe abajo el correo del pedido y el título de la canción, y lo revisaremos.',
      custom:
        'Envíanos una solicitud de partitura personalizada y te responderemos con un presupuesto.\n¿Ya la enviaste? Puedes ver el presupuesto y el progreso en tus pedidos personalizados. Si tienes dudas, escribe abajo el título de la canción y tu pregunta.',
      other: '¿Qué te gustaría saber? Escríbelo abajo y te responderemos.',
    },
    linkPurchases: 'Historial de compras',
    linkLogin: 'Iniciar sesión',
    linkCustomNew: 'Pedir una partitura',
    linkCustomStatus: 'Mis pedidos personalizados',
    linkFaq: 'Preguntas frecuentes',
    orderQuoted: 'El presupuesto de "{title}" está listo. Abre el pedido para ver el precio y pagar.',
    orderInProgress: 'Estamos trabajando en "{title}". Podrás descargarla desde la página del pedido cuando esté lista.',
    orderCompleted: '"{title}" está terminada. Puedes descargarla desde la página del pedido.',
    linkOrderDetail: 'Ver pedido',
    emailAskOptional:
      'Te avisaremos por correo cuando respondamos. Sin un correo, no podremos avisarte después de que cierres esta ventana.',
  },
  vi: {
    guestNote: "Bạn đã đặt hàng mà không đăng ký? Một tài khoản đã được tạo bằng email của bạn. Hãy đặt mật khẩu và đăng nhập để xem đơn hàng.",
    linkSetPassword: "Đặt mật khẩu",
    guide: {
      payment:
        'Bạn có thể tải bản nhạc đã mua trong lịch sử mua hàng sau khi đăng nhập.\nĐã thanh toán nhưng không thấy bản nhạc? Hãy ghi email đặt hàng và tên bài hát bên dưới, chúng tôi sẽ kiểm tra.',
      custom:
        'Hãy gửi yêu cầu làm bản nhạc riêng, chúng tôi sẽ báo giá cho bạn.\nBạn đã gửi yêu cầu? Bạn có thể xem báo giá và tiến độ trong đơn đặt làm. Nếu có thắc mắc, hãy ghi tên bài hát và câu hỏi bên dưới.',
      other: 'Bạn muốn hỏi điều gì? Hãy viết bên dưới, chúng tôi sẽ trả lời bạn.',
    },
    linkPurchases: 'Lịch sử mua hàng',
    linkLogin: 'Đăng nhập',
    linkCustomNew: 'Yêu cầu làm bản nhạc',
    linkCustomStatus: 'Đơn đặt làm của tôi',
    linkFaq: 'Câu hỏi thường gặp',
    orderQuoted: 'Đã có báo giá cho "{title}". Mở đơn hàng để xem giá và thanh toán.',
    orderInProgress: 'Chúng tôi đang làm "{title}". Bạn có thể tải về từ trang đơn hàng khi hoàn thành.',
    orderCompleted: '"{title}" đã hoàn thành. Bạn có thể tải về từ trang đơn hàng.',
    linkOrderDetail: 'Xem đơn hàng',
    emailAskOptional:
      'Chúng tôi sẽ gửi email cho bạn khi trả lời. Nếu không có email, chúng tôi không thể báo cho bạn sau khi bạn đóng cửa sổ này.',
  },
  th: {
    guestNote: "สั่งซื้อโดยไม่ได้สมัครสมาชิก? ระบบสร้างบัญชีด้วยอีเมลที่คุณใช้ไว้แล้ว ตั้งรหัสผ่านแล้วเข้าสู่ระบบเพื่อดูคำสั่งซื้อ",
    linkSetPassword: "ตั้งรหัสผ่าน",
    guide: {
      payment:
        'ดาวน์โหลดโน้ตที่ซื้อแล้วได้ที่ประวัติการซื้อหลังเข้าสู่ระบบ\nชำระเงินแล้วแต่ไม่พบโน้ต? พิมพ์อีเมลที่ใช้สั่งซื้อและชื่อเพลงด้านล่าง เราจะตรวจสอบให้',
      custom:
        'ส่งคำขอทำโน้ตเพลงมาได้เลย เราจะแจ้งราคาให้\nถ้าส่งคำขอแล้ว ดูราคาและความคืบหน้าได้ที่รายการสั่งทำ หากมีคำถาม พิมพ์ชื่อเพลงและคำถามด้านล่าง',
      other: 'อยากสอบถามเรื่องอะไร? พิมพ์ด้านล่างได้เลย เราจะตอบกลับ',
    },
    linkPurchases: 'ประวัติการซื้อ',
    linkLogin: 'เข้าสู่ระบบ',
    linkCustomNew: 'สั่งทำโน้ตเพลง',
    linkCustomStatus: 'รายการสั่งทำของฉัน',
    linkFaq: 'คำถามที่พบบ่อย',
    orderQuoted: 'ใบเสนอราคาสำหรับ "{title}" พร้อมแล้ว เปิดคำสั่งซื้อเพื่อดูราคาและชำระเงิน',
    orderInProgress: 'กำลังทำโน้ต "{title}" เมื่อเสร็จแล้วดาวน์โหลดได้จากหน้าคำสั่งซื้อ',
    orderCompleted: 'โน้ต "{title}" เสร็จแล้ว ดาวน์โหลดได้จากหน้าคำสั่งซื้อ',
    linkOrderDetail: 'ดูคำสั่งซื้อ',
    emailAskOptional:
      'เราจะแจ้งทางอีเมลเมื่อตอบกลับ หากไม่ใส่อีเมล เราจะแจ้งคุณไม่ได้หลังจากปิดหน้าต่างนี้',
  },
  hi: {
    guestNote: "बिना साइन अप किए ऑर्डर किया था? आपके ईमेल से एक खाता बन चुका है। पासवर्ड सेट करें और लॉग इन करके अपना ऑर्डर देखें।",
    linkSetPassword: "पासवर्ड सेट करें",
    guide: {
      payment:
        'खरीदी हुई शीट लॉग इन करने के बाद खरीद इतिहास से डाउनलोड की जा सकती है।\nभुगतान हो गया लेकिन शीट नहीं दिख रही? नीचे ऑर्डर वाला ईमेल और गाने का नाम लिखें, हम जाँच करेंगे।',
      custom:
        'कस्टम शीट का अनुरोध भेजें, हम आपको कीमत बताएँगे।\nपहले ही अनुरोध कर चुके हैं? कीमत और प्रगति अपने कस्टम ऑर्डर में देखें। कोई सवाल हो तो नीचे गाने का नाम और अपना सवाल लिखें।',
      other: 'आप क्या जानना चाहते हैं? नीचे लिखें, हम जवाब देंगे।',
    },
    linkPurchases: 'खरीद इतिहास',
    linkLogin: 'लॉग इन करें',
    linkCustomNew: 'कस्टम शीट का अनुरोध करें',
    linkCustomStatus: 'मेरे कस्टम ऑर्डर',
    linkFaq: 'अक्सर पूछे जाने वाले सवाल',
    orderQuoted: '"{title}" की कीमत तय हो गई है। ऑर्डर खोलकर कीमत देखें और भुगतान करें।',
    orderInProgress: 'हम "{title}" पर काम कर रहे हैं। पूरा होने पर आप इसे ऑर्डर पेज से डाउनलोड कर सकेंगे।',
    orderCompleted: '"{title}" तैयार है। आप इसे ऑर्डर पेज से डाउनलोड कर सकते हैं।',
    linkOrderDetail: 'ऑर्डर देखें',
    emailAskOptional:
      'जवाब देने पर हम आपको ईमेल से बताएँगे। ईमेल के बिना, यह विंडो बंद करने के बाद हम आपको सूचित नहीं कर पाएँगे।',
  },
  id: {
    guestNote: "Memesan tanpa mendaftar? Akun sudah dibuat dengan email yang Anda gunakan. Atur kata sandi lalu masuk untuk melihat pesanan.",
    linkSetPassword: "Atur kata sandi",
    guide: {
      payment:
        'Partitur yang sudah dibeli bisa diunduh dari riwayat pembelian setelah masuk.\nSudah bayar tapi partitur tidak muncul? Tulis email pemesanan dan judul lagu di bawah, kami akan memeriksanya.',
      custom:
        'Kirim permintaan partitur khusus dan kami akan membalas dengan penawaran harga.\nSudah mengirim permintaan? Lihat penawaran dan progresnya di pesanan khusus Anda. Jika ada pertanyaan, tulis judul lagu dan pertanyaan Anda di bawah.',
      other: 'Apa yang ingin Anda tanyakan? Tulis di bawah dan kami akan membalasnya.',
    },
    linkPurchases: 'Riwayat pembelian',
    linkLogin: 'Masuk',
    linkCustomNew: 'Pesan partitur khusus',
    linkCustomStatus: 'Pesanan khusus saya',
    linkFaq: 'Pertanyaan umum',
    orderQuoted: 'Penawaran untuk "{title}" sudah siap. Buka pesanan untuk melihat harga dan membayar.',
    orderInProgress: 'Kami sedang mengerjakan "{title}". Anda bisa mengunduhnya dari halaman pesanan setelah selesai.',
    orderCompleted: '"{title}" sudah selesai. Anda bisa mengunduhnya dari halaman pesanan.',
    linkOrderDetail: 'Lihat pesanan',
    emailAskOptional:
      'Kami akan mengirim email saat membalas. Tanpa email, kami tidak bisa memberi tahu Anda setelah jendela ini ditutup.',
  },
  pt: {
    guestNote: "Pediu sem se cadastrar? Uma conta foi criada com o e-mail que você usou. Defina uma senha e entre para ver seu pedido.",
    linkSetPassword: "Definir senha",
    guide: {
      payment:
        'Você pode baixar as partituras compradas no seu histórico de compras depois de entrar na conta.\nPagou e não encontrou a partitura? Escreva abaixo o e-mail do pedido e o título da música, e vamos verificar.',
      custom:
        'Envie um pedido de partitura personalizada e responderemos com um orçamento.\nJá enviou? Veja o orçamento e o andamento nos seus pedidos personalizados. Em caso de dúvida, escreva abaixo o título da música e a sua pergunta.',
      other: 'O que você gostaria de saber? Escreva abaixo e responderemos.',
    },
    linkPurchases: 'Histórico de compras',
    linkLogin: 'Entrar',
    linkCustomNew: 'Pedir uma partitura',
    linkCustomStatus: 'Meus pedidos personalizados',
    linkFaq: 'Perguntas frequentes',
    orderQuoted: 'O orçamento de "{title}" está pronto. Abra o pedido para ver o preço e pagar.',
    orderInProgress: 'Estamos trabalhando em "{title}". Você poderá baixar a partitura na página do pedido quando ficar pronta.',
    orderCompleted: '"{title}" está pronta. Você pode baixar a partitura na página do pedido.',
    linkOrderDetail: 'Ver pedido',
    emailAskOptional:
      'Avisaremos por e-mail quando respondermos. Sem um e-mail, não poderemos avisar depois que você fechar esta janela.',
  },
  ru: {
    guestNote: "Заказали без регистрации? Аккаунт уже создан на ваш email. Задайте пароль и войдите, чтобы увидеть заказ.",
    linkSetPassword: "Задать пароль",
    guide: {
      payment:
        'Купленные ноты можно скачать в истории покупок после входа в аккаунт.\nОплатили, но не видите ноты? Напишите ниже email заказа и название песни, мы проверим.',
      custom:
        'Отправьте заявку на создание нот, и мы ответим с расчётом стоимости.\nУже отправили? Стоимость и статус видны в ваших индивидуальных заказах. Если есть вопросы, напишите ниже название песни и свой вопрос.',
      other: 'Что вы хотели бы узнать? Напишите ниже, и мы ответим.',
    },
    linkPurchases: 'История покупок',
    linkLogin: 'Войти',
    linkCustomNew: 'Заказать ноты',
    linkCustomStatus: 'Мои индивидуальные заказы',
    linkFaq: 'Частые вопросы',
    orderQuoted: 'Стоимость заказа «{title}» рассчитана. Откройте заказ, чтобы увидеть цену и оплатить.',
    orderInProgress: 'Мы работаем над «{title}». Когда ноты будут готовы, их можно будет скачать на странице заказа.',
    orderCompleted: 'Ноты «{title}» готовы. Их можно скачать на странице заказа.',
    linkOrderDetail: 'Открыть заказ',
    emailAskOptional:
      'Мы сообщим по email, когда ответим. Без email мы не сможем уведомить вас после закрытия этого окна.',
  },
  it: {
    guestNote: "Hai ordinato senza registrarti? È stato creato un account con la tua email. Imposta una password e accedi per vedere l'ordine.",
    linkSetPassword: "Imposta password",
    guide: {
      payment:
        "Puoi scaricare gli spartiti acquistati dalla cronologia acquisti dopo l'accesso.\nHai pagato ma non vedi lo spartito? Scrivi qui sotto l'email dell'ordine e il titolo del brano, controlleremo.",
      custom:
        'Inviaci una richiesta di spartito personalizzato e ti risponderemo con un preventivo.\nHai già inviato la richiesta? Trovi preventivo e avanzamento nei tuoi ordini personalizzati. Per domande, scrivi qui sotto il titolo del brano e la tua domanda.',
      other: 'Cosa vorresti sapere? Scrivilo qui sotto e ti risponderemo.',
    },
    linkPurchases: 'Cronologia acquisti',
    linkLogin: 'Accedi',
    linkCustomNew: 'Richiedi uno spartito',
    linkCustomStatus: 'I miei ordini personalizzati',
    linkFaq: 'Domande frequenti',
    orderQuoted: 'Il preventivo per "{title}" è pronto. Apri l\'ordine per vedere il prezzo e pagare.',
    orderInProgress: 'Stiamo lavorando a "{title}". Potrai scaricare lo spartito dalla pagina dell\'ordine quando sarà pronto.',
    orderCompleted: '"{title}" è pronto. Puoi scaricarlo dalla pagina dell\'ordine.',
    linkOrderDetail: "Vedi l'ordine",
    emailAskOptional:
      "Ti avviseremo via email quando risponderemo. Senza un'email non potremo avvisarti dopo la chiusura di questa finestra.",
  },
  tr: {
    guestNote: "Üye olmadan mı sipariş verdiniz? Kullandığınız e-postayla bir hesap oluşturuldu. Siparişinizi görmek için şifre belirleyip giriş yapın.",
    linkSetPassword: "Şifre belirle",
    guide: {
      payment:
        'Satın aldığınız notaları giriş yaptıktan sonra satın alma geçmişinizden indirebilirsiniz.\nÖdeme yaptınız ama notayı göremiyor musunuz? Sipariş e-postanızı ve şarkı adını aşağıya yazın, kontrol edelim.',
      custom:
        'Özel nota talebi gönderin, size fiyat teklifiyle dönelim.\nZaten talep gönderdiyseniz teklifi ve durumu özel siparişlerinizde görebilirsiniz. Sorunuz varsa şarkı adını ve sorunuzu aşağıya yazın.',
      other: 'Ne öğrenmek istersiniz? Aşağıya yazın, size dönelim.',
    },
    linkPurchases: 'Satın alma geçmişi',
    linkLogin: 'Giriş yap',
    linkCustomNew: 'Özel nota talep et',
    linkCustomStatus: 'Özel siparişlerim',
    linkFaq: 'Sık sorulan sorular',
    orderQuoted: '"{title}" için fiyat teklifiniz hazır. Fiyatı görmek ve ödeme yapmak için siparişi açın.',
    orderInProgress: '"{title}" üzerinde çalışıyoruz. Tamamlandığında sipariş sayfasından indirebilirsiniz.',
    orderCompleted: '"{title}" tamamlandı. Sipariş sayfasından indirebilirsiniz.',
    linkOrderDetail: 'Siparişi gör',
    emailAskOptional:
      'Yanıtladığımızda size e-posta göndeririz. E-posta bırakmazsanız bu pencereyi kapattıktan sonra size haber veremeyiz.',
  },
  uk: {
    guestNote: "Замовили без реєстрації? Акаунт уже створено на ваш email. Задайте пароль і увійдіть, щоб побачити замовлення.",
    linkSetPassword: "Задати пароль",
    guide: {
      payment:
        'Придбані ноти можна завантажити в історії покупок після входу в акаунт.\nОплатили, але не бачите ноти? Напишіть нижче email замовлення та назву пісні, ми перевіримо.',
      custom:
        'Надішліть заявку на створення нот, і ми відповімо з розрахунком вартості.\nВже надіслали? Вартість і статус видно у ваших індивідуальних замовленнях. Якщо є запитання, напишіть нижче назву пісні та своє запитання.',
      other: 'Що ви хотіли б дізнатися? Напишіть нижче, і ми відповімо.',
    },
    linkPurchases: 'Історія покупок',
    linkLogin: 'Увійти',
    linkCustomNew: 'Замовити ноти',
    linkCustomStatus: 'Мої індивідуальні замовлення',
    linkFaq: 'Поширені запитання',
    orderQuoted: 'Вартість замовлення «{title}» розраховано. Відкрийте замовлення, щоб побачити ціну й оплатити.',
    orderInProgress: 'Ми працюємо над «{title}». Коли ноти будуть готові, їх можна буде завантажити на сторінці замовлення.',
    orderCompleted: 'Ноти «{title}» готові. Їх можна завантажити на сторінці замовлення.',
    linkOrderDetail: 'Відкрити замовлення',
    emailAskOptional:
      'Ми повідомимо email-ом, коли відповімо. Без email ми не зможемо сповістити вас після закриття цього вікна.',
  },
};

export function getChatTopicStrings(lang?: string): ChatTopicStrings {
  const locale = lang ?? 'en';
  return TOPIC_STRINGS[locale] ?? TOPIC_STRINGS[locale.split('-')[0]] ?? TOPIC_STRINGS.en;
}
