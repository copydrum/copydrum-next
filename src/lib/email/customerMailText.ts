/** 고객 메일 문구 (사이트 언어 17개). {date} {song} {name} {count} 는 보낼 때 채운다. */
export interface CustomerMailText {
  brand: string;
  viewPurchases: string;
  orderNumber: string;
  receipt: {
    subject: string;
    subjectPreorder: string;
    more: string;
    heading: string;
    thanks: string;
    attached: string;
    useButton: string;
    tooLarge: string;
    making: string;
    makingNoDate: string;
    /** 드럼솔로 (제작 기간이 길다) */
    makingNoDateSolo: string;
    again: string;
  };
  ready: { subject: string; heading: string; body: string; attached: string; useButton: string };
}

export const CUSTOMER_MAIL_TEXT = {
  ko: {
    brand: '카피드럼',
    viewPurchases: '구매내역 보기',
    orderNumber: '주문번호',
    receipt: {
      subject: '구매하신 악보입니다 - {name}',
      subjectPreorder: '주문이 접수되었습니다 - {name}',
      more: ' 외 {count}곡',
      heading: '결제가 완료되었습니다',
      thanks: '카피드럼에서 구매해 주셔서 감사합니다. 결제가 완료되었습니다.',
      attached: '악보 PDF를 이 메일에 첨부했습니다.',
      useButton: '아래 버튼을 눌러 악보를 다운로드해 주세요.',
      tooLarge: '용량이 커서 첨부하지 못한 악보는 구매내역에서 받으실 수 있습니다.',
      making: '아래 악보는 구매 후 제작하는 악보로 지금 제작 중이며, {date}까지 완성해 이메일로 보내드리겠습니다.',
      makingNoDate: '아래 악보는 구매 후 제작하는 악보로 지금 제작 중이며, 영업일 기준 2~3일 안에 완성해 이메일로 보내드리겠습니다.',
      makingNoDateSolo: '아래 악보는 구매 후 제작하는 악보로 지금 제작 중이며, 영업일 기준 7~10일 안에 완성해 이메일로 보내드리겠습니다.',
      again: '구매하신 악보는 구매내역에서 언제든지 다시 다운로드하실 수 있습니다.',
    },
    ready: {
      subject: "주문하신 '{name}' 악보가 완성되었습니다",
      heading: '악보가 완성되었습니다',
      body: '주문하신 {song} 드럼 악보가 완성되었습니다.',
      attached: '악보 PDF를 이 메일에 첨부했으며, 구매내역에서도 언제든지 다운로드하실 수 있습니다.',
      useButton: '구매내역에서 바로 다운로드하실 수 있습니다.',
    },
  },
  en: {
    brand: 'CopyDrum',
    viewPurchases: 'View my purchases',
    orderNumber: 'Order number',
    receipt: {
      subject: 'Your drum sheet music: {name}',
      subjectPreorder: 'Order confirmed: {name}',
      more: ' and {count} more',
      heading: 'Payment complete',
      thanks: 'Thank you for your purchase at CopyDrum. Your payment is complete.',
      attached: 'Your sheet music is attached to this email as a PDF.',
      useButton: 'Use the button below to download your sheet music.',
      tooLarge: 'Some files were too large to attach. You can download them from your purchase history.',
      making: 'The sheet music below is being transcribed. We will email it to you by {date} (Korea time).',
      makingNoDate:
        'The sheet music below is being transcribed. We will email it to you within 2–3 business days (Korea time).',
      makingNoDateSolo:
        'The sheet music below is being transcribed. We will email it to you within 7–10 business days (Korea time).',
      again: 'You can download your purchases again anytime from your purchase history.',
    },
    ready: {
      subject: 'Your drum sheet is ready: {name}',
      heading: 'Your sheet music is ready',
      body: 'Your drum sheet music for {song} is ready.',
      attached: 'The PDF is attached to this email, and you can download it anytime from your purchase history.',
      useButton: 'You can download it now from your purchase history.',
    },
  },
  ja: {
    brand: 'CopyDrum',
    viewPurchases: '購入履歴を見る',
    orderNumber: '注文番号',
    receipt: {
      subject: 'ご購入のドラム楽譜です：{name}',
      subjectPreorder: 'ご注文を承りました：{name}',
      more: ' ほか{count}曲',
      heading: 'お支払いが完了しました',
      thanks: 'CopyDrumでお買い上げいただきありがとうございます。お支払いが完了しました。',
      attached: '楽譜のPDFをこのメールに添付しました。',
      useButton: '下のボタンから楽譜をダウンロードしてください。',
      tooLarge: '容量が大きく添付できなかった楽譜は、購入履歴からダウンロードできます。',
      making: '以下の楽譜は現在制作中です。{date}（韓国時間）までに完成し、メールでお送りします。',
      makingNoDate: '以下の楽譜は現在制作中です。2〜3営業日以内（韓国時間）に完成し、メールでお送りします。',
      makingNoDateSolo: '以下の楽譜は現在制作中です。7〜10営業日以内（韓国時間）に完成し、メールでお送りします。',
      again: 'ご購入の楽譜は、購入履歴からいつでも再ダウンロードできます。',
    },
    ready: {
      subject: 'ご注文の楽譜が完成しました：{name}',
      heading: '楽譜が完成しました',
      body: 'ご注文いただいた{song}のドラム楽譜が完成しました。',
      attached: 'PDFをこのメールに添付しました。購入履歴からもいつでもダウンロードできます。',
      useButton: '購入履歴からすぐにダウンロードできます。',
    },
  },
  de: {
    brand: 'CopyDrum',
    viewPurchases: 'Meine Käufe ansehen',
    orderNumber: 'Bestellnummer',
    receipt: {
      subject: 'Deine Schlagzeugnoten: {name}',
      subjectPreorder: 'Bestellung bestätigt: {name}',
      more: ' und {count} weitere',
      heading: 'Zahlung abgeschlossen',
      thanks: 'Vielen Dank für deinen Einkauf bei CopyDrum. Deine Zahlung ist abgeschlossen.',
      attached: 'Deine Noten sind dieser E-Mail als PDF angehängt.',
      useButton: 'Über die Schaltfläche unten kannst du deine Noten herunterladen.',
      tooLarge: 'Einige Dateien waren zu groß für den Anhang. Du kannst sie in deiner Kaufhistorie herunterladen.',
      making: 'Die folgenden Noten werden gerade erstellt. Wir senden sie dir bis zum {date} (koreanische Zeit) per E-Mail.',
      makingNoDate:
        'Die folgenden Noten werden gerade erstellt. Wir senden sie dir innerhalb von 2–3 Werktagen (koreanische Zeit) per E-Mail.',
      makingNoDateSolo:
        'Die folgenden Noten werden gerade erstellt. Wir senden sie dir innerhalb von 7–10 Werktagen (koreanische Zeit) per E-Mail.',
      again: 'Du kannst deine Noten jederzeit in deiner Kaufhistorie erneut herunterladen.',
    },
    ready: {
      subject: 'Deine Schlagzeugnoten sind fertig: {name}',
      heading: 'Deine Noten sind fertig',
      body: 'Deine Schlagzeugnoten für {song} sind fertig.',
      attached: 'Das PDF ist angehängt. Du kannst es auch jederzeit in deiner Kaufhistorie herunterladen.',
      useButton: 'Du kannst sie jetzt in deiner Kaufhistorie herunterladen.',
    },
  },
  es: {
    brand: 'CopyDrum',
    viewPurchases: 'Ver mis compras',
    orderNumber: 'Número de pedido',
    receipt: {
      subject: 'Tu partitura de batería: {name}',
      subjectPreorder: 'Pedido confirmado: {name}',
      more: ' y {count} más',
      heading: 'Pago completado',
      thanks: 'Gracias por tu compra en CopyDrum. Tu pago se ha completado.',
      attached: 'Tu partitura va adjunta a este correo en PDF.',
      useButton: 'Usa el botón de abajo para descargar tu partitura.',
      tooLarge: 'Algunos archivos eran demasiado grandes para adjuntarlos. Puedes descargarlos desde tu historial de compras.',
      making: 'Estamos elaborando las siguientes partituras. Te las enviaremos por correo a más tardar el {date} (hora de Corea).',
      makingNoDate:
        'Estamos elaborando las siguientes partituras. Te las enviaremos por correo en 2–3 días hábiles (hora de Corea).',
      makingNoDateSolo:
        'Estamos elaborando las siguientes partituras. Te las enviaremos por correo en 7–10 días hábiles (hora de Corea).',
      again: 'Puedes volver a descargar tus compras cuando quieras desde tu historial de compras.',
    },
    ready: {
      subject: 'Tu partitura está lista: {name}',
      heading: 'Tu partitura está lista',
      body: 'La partitura de batería de {song} que reservaste ya está lista.',
      attached: 'El PDF va adjunto a este correo y también puedes descargarlo cuando quieras desde tu historial de compras.',
      useButton: 'Ya puedes descargarla desde tu historial de compras.',
    },
  },
  fr: {
    brand: 'CopyDrum',
    viewPurchases: 'Voir mes achats',
    orderNumber: 'Numéro de commande',
    receipt: {
      subject: 'Votre partition de batterie : {name}',
      subjectPreorder: 'Commande confirmée : {name}',
      more: ' et {count} de plus',
      heading: 'Paiement effectué',
      thanks: 'Merci pour votre achat sur CopyDrum. Votre paiement a bien été effectué.',
      attached: 'Votre partition est jointe à cet e-mail au format PDF.',
      useButton: 'Cliquez sur le bouton ci-dessous pour télécharger votre partition.',
      tooLarge: "Certains fichiers étaient trop volumineux pour être joints. Vous pouvez les télécharger depuis votre historique d'achats.",
      making: 'Les partitions ci-dessous sont en cours de réalisation. Nous vous les enverrons par e-mail au plus tard le {date} (heure de Corée).',
      makingNoDate:
        'Les partitions ci-dessous sont en cours de réalisation. Nous vous les enverrons par e-mail sous 2 à 3 jours ouvrés (heure de Corée).',
      makingNoDateSolo:
        'Les partitions ci-dessous sont en cours de réalisation. Nous vous les enverrons par e-mail sous 7 à 10 jours ouvrés (heure de Corée).',
      again: "Vous pouvez retélécharger vos achats à tout moment depuis votre historique d'achats.",
    },
    ready: {
      subject: 'Votre partition est prête : {name}',
      heading: 'Votre partition est prête',
      body: 'La partition de batterie de {song} que vous avez commandée est prête.',
      attached: "Le PDF est joint à cet e-mail, et vous pouvez le télécharger à tout moment depuis votre historique d'achats.",
      useButton: "Vous pouvez la télécharger dès maintenant depuis votre historique d'achats.",
    },
  },
  hi: {
    brand: 'CopyDrum',
    viewPurchases: 'मेरी खरीदारी देखें',
    orderNumber: 'ऑर्डर नंबर',
    receipt: {
      subject: 'आपकी ड्रम शीट: {name}',
      subjectPreorder: 'ऑर्डर की पुष्टि: {name}',
      more: ' और {count} अन्य',
      heading: 'भुगतान पूरा हुआ',
      thanks: 'CopyDrum से खरीदारी के लिए धन्यवाद। आपका भुगतान पूरा हो गया है।',
      attached: 'आपकी शीट इस ईमेल के साथ PDF में संलग्न है।',
      useButton: 'शीट डाउनलोड करने के लिए नीचे दिए गए बटन का उपयोग करें।',
      tooLarge: 'कुछ फ़ाइलें संलग्न करने के लिए बहुत बड़ी थीं। आप उन्हें खरीद इतिहास से डाउनलोड कर सकते हैं।',
      making: 'नीचे दी गई शीट तैयार की जा रही है। हम इसे {date} (कोरिया समय) तक ईमेल से भेज देंगे।',
      makingNoDate: 'नीचे दी गई शीट तैयार की जा रही है। हम इसे 2–3 कार्य दिवसों (कोरिया समय) में ईमेल से भेज देंगे।',
      makingNoDateSolo: 'नीचे दी गई शीट तैयार की जा रही है। हम इसे 7–10 कार्य दिवसों (कोरिया समय) में ईमेल से भेज देंगे।',
      again: 'आप अपनी खरीदी हुई शीट कभी भी खरीद इतिहास से दोबारा डाउनलोड कर सकते हैं।',
    },
    ready: {
      subject: 'आपकी ड्रम शीट तैयार है: {name}',
      heading: 'आपकी शीट तैयार है',
      body: '{song} की आपकी ड्रम शीट तैयार है।',
      attached: 'PDF इस ईमेल के साथ संलग्न है, और आप इसे कभी भी खरीद इतिहास से डाउनलोड कर सकते हैं।',
      useButton: 'आप इसे अभी खरीद इतिहास से डाउनलोड कर सकते हैं।',
    },
  },
  id: {
    brand: 'CopyDrum',
    viewPurchases: 'Lihat pembelian saya',
    orderNumber: 'Nomor pesanan',
    receipt: {
      subject: 'Partitur drum Anda: {name}',
      subjectPreorder: 'Pesanan dikonfirmasi: {name}',
      more: ' dan {count} lainnya',
      heading: 'Pembayaran selesai',
      thanks: 'Terima kasih telah berbelanja di CopyDrum. Pembayaran Anda telah selesai.',
      attached: 'Partitur Anda terlampir di email ini dalam format PDF.',
      useButton: 'Gunakan tombol di bawah untuk mengunduh partitur Anda.',
      tooLarge: 'Beberapa file terlalu besar untuk dilampirkan. Anda dapat mengunduhnya dari riwayat pembelian.',
      making: 'Partitur di bawah ini sedang dikerjakan. Kami akan mengirimkannya lewat email paling lambat {date} (waktu Korea).',
      makingNoDate:
        'Partitur di bawah ini sedang dikerjakan. Kami akan mengirimkannya lewat email dalam 2–3 hari kerja (waktu Korea).',
      makingNoDateSolo:
        'Partitur di bawah ini sedang dikerjakan. Kami akan mengirimkannya lewat email dalam 7–10 hari kerja (waktu Korea).',
      again: 'Anda dapat mengunduh ulang pembelian Anda kapan saja dari riwayat pembelian.',
    },
    ready: {
      subject: 'Partitur drum Anda sudah siap: {name}',
      heading: 'Partitur Anda sudah siap',
      body: 'Partitur drum {song} yang Anda pesan sudah siap.',
      attached: 'PDF terlampir di email ini, dan Anda dapat mengunduhnya kapan saja dari riwayat pembelian.',
      useButton: 'Anda dapat mengunduhnya sekarang dari riwayat pembelian.',
    },
  },
  it: {
    brand: 'CopyDrum',
    viewPurchases: 'Vedi i miei acquisti',
    orderNumber: "Numero d'ordine",
    receipt: {
      subject: 'Il tuo spartito per batteria: {name}',
      subjectPreorder: 'Ordine confermato: {name}',
      more: ' e altri {count}',
      heading: 'Pagamento completato',
      thanks: 'Grazie per il tuo acquisto su CopyDrum. Il pagamento è stato completato.',
      attached: 'Il tuo spartito è allegato a questa e-mail in formato PDF.',
      useButton: 'Usa il pulsante qui sotto per scaricare lo spartito.',
      tooLarge: 'Alcuni file erano troppo grandi per essere allegati. Puoi scaricarli dalla cronologia acquisti.',
      making: 'Gli spartiti qui sotto sono in lavorazione. Te li invieremo via e-mail entro il {date} (ora coreana).',
      makingNoDate:
        'Gli spartiti qui sotto sono in lavorazione. Te li invieremo via e-mail entro 2–3 giorni lavorativi (ora coreana).',
      makingNoDateSolo:
        'Gli spartiti qui sotto sono in lavorazione. Te li invieremo via e-mail entro 7–10 giorni lavorativi (ora coreana).',
      again: 'Puoi scaricare di nuovo i tuoi acquisti in qualsiasi momento dalla cronologia acquisti.',
    },
    ready: {
      subject: 'Il tuo spartito è pronto: {name}',
      heading: 'Il tuo spartito è pronto',
      body: 'Lo spartito per batteria di {song} che hai ordinato è pronto.',
      attached: 'Il PDF è allegato a questa e-mail e puoi scaricarlo in qualsiasi momento dalla cronologia acquisti.',
      useButton: 'Puoi scaricarlo subito dalla cronologia acquisti.',
    },
  },
  pt: {
    brand: 'CopyDrum',
    viewPurchases: 'Ver minhas compras',
    orderNumber: 'Número do pedido',
    receipt: {
      subject: 'Sua partitura de bateria: {name}',
      subjectPreorder: 'Pedido confirmado: {name}',
      more: ' e mais {count}',
      heading: 'Pagamento concluído',
      thanks: 'Obrigado pela sua compra na CopyDrum. Seu pagamento foi concluído.',
      attached: 'Sua partitura está anexada a este e-mail em PDF.',
      useButton: 'Use o botão abaixo para baixar sua partitura.',
      tooLarge: 'Alguns arquivos eram grandes demais para anexar. Você pode baixá-los no histórico de compras.',
      making: 'As partituras abaixo estão sendo feitas. Enviaremos por e-mail até {date} (horário da Coreia).',
      makingNoDate:
        'As partituras abaixo estão sendo feitas. Enviaremos por e-mail em 2–3 dias úteis (horário da Coreia).',
      makingNoDateSolo:
        'As partituras abaixo estão sendo feitas. Enviaremos por e-mail em 7–10 dias úteis (horário da Coreia).',
      again: 'Você pode baixar suas compras novamente a qualquer momento no histórico de compras.',
    },
    ready: {
      subject: 'Sua partitura está pronta: {name}',
      heading: 'Sua partitura está pronta',
      body: 'A partitura de bateria de {song} que você encomendou está pronta.',
      attached: 'O PDF está anexado a este e-mail, e você pode baixá-lo a qualquer momento no histórico de compras.',
      useButton: 'Você já pode baixá-la no histórico de compras.',
    },
  },
  ru: {
    brand: 'CopyDrum',
    viewPurchases: 'Мои покупки',
    orderNumber: 'Номер заказа',
    receipt: {
      subject: 'Ваши ноты для ударных: {name}',
      subjectPreorder: 'Заказ принят: {name}',
      more: ' и ещё {count}',
      heading: 'Оплата прошла успешно',
      thanks: 'Спасибо за покупку в CopyDrum. Оплата прошла успешно.',
      attached: 'Ноты в формате PDF прикреплены к этому письму.',
      useButton: 'Нажмите кнопку ниже, чтобы скачать ноты.',
      tooLarge: 'Некоторые файлы слишком большие для вложения. Вы можете скачать их в истории покупок.',
      making: 'Ноты, указанные ниже, сейчас готовятся. Мы отправим их по электронной почте не позднее {date} (по корейскому времени).',
      makingNoDate:
        'Ноты, указанные ниже, сейчас готовятся. Мы отправим их по электронной почте в течение 2–3 рабочих дней (по корейскому времени).',
      makingNoDateSolo:
        'Ноты, указанные ниже, сейчас готовятся. Мы отправим их по электронной почте в течение 7–10 рабочих дней (по корейскому времени).',
      again: 'Вы можете в любое время снова скачать свои покупки в истории покупок.',
    },
    ready: {
      subject: 'Ваши ноты готовы: {name}',
      heading: 'Ваши ноты готовы',
      body: 'Ноты для ударных {song}, которые вы заказали, готовы.',
      attached: 'PDF прикреплён к этому письму. Его также можно в любое время скачать в истории покупок.',
      useButton: 'Вы уже можете скачать их в истории покупок.',
    },
  },
  th: {
    brand: 'CopyDrum',
    viewPurchases: 'ดูรายการที่ซื้อ',
    orderNumber: 'หมายเลขคำสั่งซื้อ',
    receipt: {
      subject: 'โน้ตกลองของคุณ: {name}',
      subjectPreorder: 'ยืนยันคำสั่งซื้อ: {name}',
      more: ' และอีก {count} เพลง',
      heading: 'ชำระเงินเรียบร้อยแล้ว',
      thanks: 'ขอบคุณที่ซื้อโน้ตกับ CopyDrum การชำระเงินของคุณเสร็จสมบูรณ์แล้ว',
      attached: 'เราแนบโน้ตเพลงเป็นไฟล์ PDF มากับอีเมลนี้แล้ว',
      useButton: 'กดปุ่มด้านล่างเพื่อดาวน์โหลดโน้ตเพลง',
      tooLarge: 'บางไฟล์มีขนาดใหญ่เกินกว่าจะแนบได้ คุณดาวน์โหลดได้จากประวัติการซื้อ',
      making: 'โน้ตด้านล่างกำลังจัดทำอยู่ เราจะส่งให้ทางอีเมลภายในวันที่ {date} (เวลาเกาหลี)',
      makingNoDate: 'โน้ตด้านล่างกำลังจัดทำอยู่ เราจะส่งให้ทางอีเมลภายใน 2–3 วันทำการ (เวลาเกาหลี)',
      makingNoDateSolo: 'โน้ตด้านล่างกำลังจัดทำอยู่ เราจะส่งให้ทางอีเมลภายใน 7–10 วันทำการ (เวลาเกาหลี)',
      again: 'คุณดาวน์โหลดโน้ตที่ซื้อซ้ำได้ทุกเมื่อจากประวัติการซื้อ',
    },
    ready: {
      subject: 'โน้ตกลองของคุณพร้อมแล้ว: {name}',
      heading: 'โน้ตเพลงของคุณพร้อมแล้ว',
      body: 'โน้ตกลองเพลง {song} ที่คุณสั่งจองไว้พร้อมแล้ว',
      attached: 'เราแนบไฟล์ PDF มากับอีเมลนี้แล้ว และคุณดาวน์โหลดได้ทุกเมื่อจากประวัติการซื้อ',
      useButton: 'คุณดาวน์โหลดได้เลยจากประวัติการซื้อ',
    },
  },
  tr: {
    brand: 'CopyDrum',
    viewPurchases: 'Satın aldıklarımı gör',
    orderNumber: 'Sipariş numarası',
    receipt: {
      subject: 'Davul notanız: {name}',
      subjectPreorder: 'Siparişiniz onaylandı: {name}',
      more: ' ve {count} nota daha',
      heading: 'Ödeme tamamlandı',
      thanks: "CopyDrum'dan alışveriş yaptığınız için teşekkür ederiz. Ödemeniz tamamlandı.",
      attached: 'Notanız bu e-postaya PDF olarak eklendi.',
      useButton: 'Notanızı indirmek için aşağıdaki düğmeyi kullanın.',
      tooLarge: 'Bazı dosyalar eklenemeyecek kadar büyüktü. Bunları satın alma geçmişinizden indirebilirsiniz.',
      making: 'Aşağıdaki notalar hazırlanıyor. En geç {date} tarihinde (Kore saati) e-posta ile göndereceğiz.',
      makingNoDate: 'Aşağıdaki notalar hazırlanıyor. 2–3 iş günü içinde (Kore saati) e-posta ile göndereceğiz.',
      makingNoDateSolo: 'Aşağıdaki notalar hazırlanıyor. 7–10 iş günü içinde (Kore saati) e-posta ile göndereceğiz.',
      again: 'Satın aldığınız notaları istediğiniz zaman satın alma geçmişinizden yeniden indirebilirsiniz.',
    },
    ready: {
      subject: 'Davul notanız hazır: {name}',
      heading: 'Notanız hazır',
      body: 'Sipariş verdiğiniz {song} davul notası hazır.',
      attached: 'PDF bu e-postaya eklendi. İstediğiniz zaman satın alma geçmişinizden de indirebilirsiniz.',
      useButton: 'Satın alma geçmişinizden hemen indirebilirsiniz.',
    },
  },
  uk: {
    brand: 'CopyDrum',
    viewPurchases: 'Мої покупки',
    orderNumber: 'Номер замовлення',
    receipt: {
      subject: 'Ваші ноти для ударних: {name}',
      subjectPreorder: 'Замовлення прийнято: {name}',
      more: ' та ще {count}',
      heading: 'Оплату завершено',
      thanks: 'Дякуємо за покупку в CopyDrum. Оплату успішно завершено.',
      attached: 'Ноти у форматі PDF додано до цього листа.',
      useButton: 'Натисніть кнопку нижче, щоб завантажити ноти.',
      tooLarge: 'Деякі файли завеликі для вкладення. Ви можете завантажити їх в історії покупок.',
      making: 'Наведені нижче ноти зараз готуються. Ми надішлемо їх електронною поштою не пізніше {date} (за корейським часом).',
      makingNoDate:
        'Наведені нижче ноти зараз готуються. Ми надішлемо їх електронною поштою протягом 2–3 робочих днів (за корейським часом).',
      makingNoDateSolo:
        'Наведені нижче ноти зараз готуються. Ми надішлемо їх електронною поштою протягом 7–10 робочих днів (за корейським часом).',
      again: 'Ви можете будь-коли знову завантажити свої покупки в історії покупок.',
    },
    ready: {
      subject: 'Ваші ноти готові: {name}',
      heading: 'Ваші ноти готові',
      body: 'Ноти для ударних {song}, які ви замовили, готові.',
      attached: 'PDF додано до цього листа. Його також можна будь-коли завантажити в історії покупок.',
      useButton: 'Ви вже можете завантажити їх в історії покупок.',
    },
  },
  vi: {
    brand: 'CopyDrum',
    viewPurchases: 'Xem lịch sử mua hàng',
    orderNumber: 'Mã đơn hàng',
    receipt: {
      subject: 'Bản nhạc trống của bạn: {name}',
      subjectPreorder: 'Đã xác nhận đơn hàng: {name}',
      more: ' và {count} bản khác',
      heading: 'Thanh toán hoàn tất',
      thanks: 'Cảm ơn bạn đã mua hàng tại CopyDrum. Thanh toán của bạn đã hoàn tất.',
      attached: 'Bản nhạc của bạn được đính kèm trong email này dưới dạng PDF.',
      useButton: 'Nhấn nút bên dưới để tải bản nhạc.',
      tooLarge: 'Một số tệp quá lớn nên không thể đính kèm. Bạn có thể tải về từ lịch sử mua hàng.',
      making: 'Bản nhạc dưới đây đang được soạn. Chúng tôi sẽ gửi qua email chậm nhất vào {date} (giờ Hàn Quốc).',
      makingNoDate:
        'Bản nhạc dưới đây đang được soạn. Chúng tôi sẽ gửi qua email trong 2–3 ngày làm việc (giờ Hàn Quốc).',
      makingNoDateSolo:
        'Bản nhạc dưới đây đang được soạn. Chúng tôi sẽ gửi qua email trong 7–10 ngày làm việc (giờ Hàn Quốc).',
      again: 'Bạn có thể tải lại các bản nhạc đã mua bất cứ lúc nào từ lịch sử mua hàng.',
    },
    ready: {
      subject: 'Bản nhạc trống của bạn đã sẵn sàng: {name}',
      heading: 'Bản nhạc của bạn đã sẵn sàng',
      body: 'Bản nhạc trống {song} bạn đặt mua đã hoàn thành.',
      attached: 'Tệp PDF được đính kèm trong email này, và bạn có thể tải về bất cứ lúc nào từ lịch sử mua hàng.',
      useButton: 'Bạn có thể tải về ngay từ lịch sử mua hàng.',
    },
  },
  'zh-CN': {
    brand: 'CopyDrum',
    viewPurchases: '查看购买记录',
    orderNumber: '订单号',
    receipt: {
      subject: '您购买的鼓谱：{name}',
      subjectPreorder: '订单已确认：{name}',
      more: ' 等，另有 {count} 首',
      heading: '付款已完成',
      thanks: '感谢您在 CopyDrum 购买乐谱。您的付款已完成。',
      attached: '乐谱 PDF 已附在本邮件中。',
      useButton: '请点击下方按钮下载乐谱。',
      tooLarge: '部分文件过大，无法作为附件发送，您可以在购买记录中下载。',
      making: '以下乐谱正在制作中，我们会在 {date}（韩国时间）前通过邮件发送给您。',
      makingNoDate: '以下乐谱正在制作中，我们会在 2–3 个工作日内（韩国时间）通过邮件发送给您。',
      makingNoDateSolo: '以下乐谱正在制作中，我们会在 7–10 个工作日内（韩国时间）通过邮件发送给您。',
      again: '您可以随时在购买记录中再次下载已购买的乐谱。',
    },
    ready: {
      subject: '您的鼓谱已完成：{name}',
      heading: '您的乐谱已完成',
      body: '您订购的 {song} 鼓谱已完成。',
      attached: 'PDF 已附在本邮件中，您也可以随时在购买记录中下载。',
      useButton: '您现在可以在购买记录中下载。',
    },
  },
  'zh-TW': {
    brand: 'CopyDrum',
    viewPurchases: '查看購買紀錄',
    orderNumber: '訂單編號',
    receipt: {
      subject: '您購買的鼓譜：{name}',
      subjectPreorder: '訂單已確認：{name}',
      more: ' 等，另有 {count} 首',
      heading: '付款已完成',
      thanks: '感謝您在 CopyDrum 購買樂譜。您的付款已完成。',
      attached: '樂譜 PDF 已附在本郵件中。',
      useButton: '請點選下方按鈕下載樂譜。',
      tooLarge: '部分檔案過大，無法附加，您可以在購買紀錄中下載。',
      making: '以下樂譜正在製作中，我們會在 {date}（韓國時間）前以電子郵件寄給您。',
      makingNoDate: '以下樂譜正在製作中，我們會在 2–3 個工作天內（韓國時間）以電子郵件寄給您。',
      makingNoDateSolo: '以下樂譜正在製作中，我們會在 7–10 個工作天內（韓國時間）以電子郵件寄給您。',
      again: '您可以隨時在購買紀錄中再次下載已購買的樂譜。',
    },
    ready: {
      subject: '您的鼓譜已完成：{name}',
      heading: '您的樂譜已完成',
      body: '您訂購的 {song} 鼓譜已完成。',
      attached: 'PDF 已附在本郵件中，您也可以隨時在購買紀錄中下載。',
      useButton: '您現在可以在購買紀錄中下載。',
    },
  },
} satisfies Record<string, CustomerMailText>;

export type MailLocale = keyof typeof CUSTOMER_MAIL_TEXT;

export const isMailLocale = (value: unknown): value is MailLocale =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(CUSTOMER_MAIL_TEXT, value);
