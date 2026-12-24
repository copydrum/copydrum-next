/**
 * 드럼솔로 대량 등록 때 넣는 17개 언어 설명.
 * 제작 기간이 길어(영업일 7~10일) "즉시 착수", "가장 빠른" 같은 말은 쓰지 않는다.
 * ko 의 "본 악보는 아직 PDF로 제작되지 않았으나, 결제해 주시면" 은 isAutoPreorderDescription 이 찾는 문구라 바꾸면 안 된다.
 */
export function drumSoloDescriptions(artist: string, title: string): Record<string, string> {
  return {
    ko: `${artist}의 ${title} 드럼 악보는 카피드럼이 구매 후 제작해 드리는 악보입니다. 본 악보는 아직 PDF로 제작되지 않았으나, 결제해 주시면 카피드럼이 직접 듣고 채보해 정확한 악보로 만들어 드립니다. 작업이 완료되면 고객님의 이메일로 안내해 드립니다.`,
    en: `CopyDrum makes this drum sheet music for ${artist}'s ${title} after purchase. This sheet music has not yet been produced as a PDF. Once you complete payment, CopyDrum transcribes it by ear into accurate drum notation. When it is finished, we will notify you by email.`,
    ja: `${artist}の${title}ドラム楽譜は、CopyDrumがご購入後に制作する楽譜です。この楽譜はまだPDFとして制作されていませんが、お支払い後にCopyDrumが実際に音を聴いて採譜し、正確な楽譜に仕上げます。完成しましたら、メールでお知らせいたします。`,
    'zh-CN': `${artist}的${title}鼓谱由CopyDrum在您购买后制作。此乐谱尚未制作成PDF，付款后，CopyDrum会亲自听音扒谱，制作出准确的鼓谱。完成后，我们将通过电子邮件通知您。`,
    'zh-TW': `${artist}的${title}鼓譜由CopyDrum在您購買後製作。此樂譜尚未製作成PDF，付款後，CopyDrum會親自聽音採譜，製作出準確的鼓譜。完成後，我們將以電子郵件通知您。`,
    es: `CopyDrum elabora esta partitura de batería de ${title} de ${artist} después de la compra. Esta partitura aún no se ha producido en PDF. Una vez completado el pago, CopyDrum la transcribe de oído con precisión. Cuando esté lista, te avisaremos por correo electrónico.`,
    fr: `CopyDrum réalise cette partition de batterie de ${title} de ${artist} après votre achat. Cette partition n'existe pas encore en PDF. Après le paiement, CopyDrum la transcrit à l'oreille avec précision. Une fois le travail terminé, nous vous prévenons par e-mail.`,
    de: `CopyDrum erstellt diese Schlagzeug-Noten zu ${title} von ${artist} nach dem Kauf. Diese Noten liegen noch nicht als PDF vor. Nach der Zahlung transkribiert CopyDrum sie genau nach Gehör. Sobald sie fertig sind, benachrichtigen wir Sie per E-Mail.`,
    it: `CopyDrum crea questo spartito per batteria di ${title} di ${artist} dopo l'acquisto. Questo spartito non è ancora disponibile in PDF. Dopo il pagamento, CopyDrum lo trascrive a orecchio con precisione. Quando sarà pronto, ti avviseremo via e-mail.`,
    pt: `A CopyDrum faz esta partitura de bateria de ${title} de ${artist} após a compra. Esta partitura ainda não existe em PDF. Após o pagamento, a CopyDrum a transcreve de ouvido com precisão. Quando estiver pronta, avisaremos você por e-mail.`,
    ru: `CopyDrum создаёт эти ноты для ударных ${title} (${artist}) после покупки. Эти ноты ещё не подготовлены в формате PDF. После оплаты CopyDrum точно расшифрует партию на слух. Когда работа будет завершена, мы сообщим вам по электронной почте.`,
    th: `CopyDrum จัดทำโน้ตกลอง ${title} ของ ${artist} หลังจากคุณสั่งซื้อ โน้ตนี้ยังไม่ได้จัดทำเป็น PDF เมื่อชำระเงินแล้ว CopyDrum จะฟังและแกะโน้ตให้อย่างแม่นยำ เมื่อเสร็จแล้วเราจะแจ้งให้คุณทราบทางอีเมล`,
    vi: `CopyDrum soạn bản nhạc trống ${title} của ${artist} sau khi bạn mua. Bản nhạc này chưa có dưới dạng PDF. Sau khi bạn thanh toán, CopyDrum sẽ nghe và ký âm chính xác. Khi hoàn tất, chúng tôi sẽ thông báo cho bạn qua email.`,
    hi: `${artist} के ${title} की यह ड्रम शीट CopyDrum आपकी खरीद के बाद तैयार करता है। यह शीट अभी PDF के रूप में तैयार नहीं है। भुगतान के बाद CopyDrum इसे सुनकर सटीक रूप से ट्रांसक्राइब करता है। तैयार होने पर हम आपको ईमेल से सूचित करेंगे।`,
    id: `CopyDrum membuat partitur drum ${title} oleh ${artist} ini setelah Anda membelinya. Partitur ini belum tersedia dalam bentuk PDF. Setelah pembayaran, CopyDrum mentranskripsikannya dengan akurat langsung dari pendengaran. Setelah selesai, kami akan memberi tahu Anda lewat email.`,
    tr: `CopyDrum, ${artist} - ${title} davul notasını satın almanızdan sonra hazırlar. Bu nota henüz PDF olarak hazırlanmamıştır. Ödemeden sonra CopyDrum parçayı dinleyerek doğru şekilde notaya döker. Tamamlandığında size e-posta ile haber veririz.`,
    uk: `CopyDrum створює ці ноти для ударних ${title} (${artist}) після покупки. Ці ноти ще не підготовлені у форматі PDF. Після оплати CopyDrum точно розшифрує партію на слух. Коли роботу буде завершено, ми повідомимо вас електронною поштою.`,
  };
}
