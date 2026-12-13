// Short, original questions for any paper item. These ask about availability,
// not what a particular office accepts. Keep the meaning aligned with messages.ts.
import { phrases } from '../CounterCard/messages'
export const questions: Record<string, [string, string]> = {
  en: [phrases.quote.text.en, phrases.pay.text.en],
  de: [phrases.quote.text.de, phrases.pay.text.de],
  fr: [
    'Puis-je envoyer ceci à cette destination aujourd’hui ? Combien coûte l’affranchissement au total ?',
    'Puis-je payer avec une carte bancaire étrangère ? Sinon, acceptez-vous les espèces ?',
  ],
  es: [
    '¿Puedo enviar esto hoy a este destino? ¿Cuánto cuesta el envío en total?',
    '¿Puedo pagar con una tarjeta extranjera? Si no, ¿aceptan efectivo?',
  ],
  pt: [
    'Posso enviar isto hoje para este destino? Quanto custa o envio no total?',
    'Posso pagar com um cartão estrangeiro? Caso contrário, aceitam dinheiro?',
  ],
  it: [
    'Posso spedire questo oggi a questa destinazione? Quanto costa in tutto?',
    'Posso pagare con una carta estera? Altrimenti accettate contanti?',
  ],
  nl: [
    'Kan ik dit vandaag naar deze bestemming sturen? Hoeveel porto moet ik in totaal betalen?',
    'Kan ik met een buitenlandse bankkaart betalen? Zo niet, kan ik contant betalen?',
  ],
  sv: [
    'Kan jag skicka det här dit i dag? Hur mycket kostar portot totalt?',
    'Kan jag betala med ett utländskt kort? Annars, tar ni emot kontanter?',
  ],
  da: [
    'Kan jeg sende det her til denne destination i dag? Hvad koster portoen i alt?',
    'Kan jeg betale med et udenlandsk kort? Ellers, tager I imod kontanter?',
  ],
  fi: [
    'Voinko lähettää tämän tähän osoitteeseen tänään? Paljonko postimaksu on yhteensä?',
    'Voinko maksaa ulkomaisella kortilla? Jos en, hyväksyttekö käteisen?',
  ],
  nb: [
    'Kan jeg sende dette dit i dag? Hvor mye koster portoen totalt?',
    'Kan jeg betale med et utenlandsk kort? Hvis ikke, tar dere kontanter?',
  ],
  is: [
    'Get ég sent þetta þangað í dag? Hvað kostar burðargjaldið samtals?',
    'Get ég borgað með erlendu korti? Ef ekki, takið þið við reiðufé?',
  ],
  el: [
    'Μπορώ να το στείλω εκεί σήμερα; Πόσο κοστίζουν συνολικά τα ταχυδρομικά τέλη;',
    'Μπορώ να πληρώσω με κάρτα εξωτερικού; Αν όχι, δέχεστε μετρητά;',
  ],
  pl: [
    'Czy mogę to dzisiaj wysłać pod ten adres? Ile wynosi całkowita opłata za wysyłkę?',
    'Czy mogę zapłacić zagraniczną kartą? Jeśli nie, czy można zapłacić gotówką?',
  ],
  cs: [
    'Mohu to dnes poslat na tuto adresu? Kolik celkem stojí poštovné?',
    'Mohu platit zahraniční kartou? Pokud ne, přijímáte hotovost?',
  ],
  sk: [
    'Môžem to dnes poslať na túto adresu? Koľko stojí poštovné spolu?',
    'Môžem platiť zahraničnou kartou? Ak nie, prijímate hotovosť?',
  ],
  hr: [
    'Mogu li ovo danas poslati na ovu adresu? Kolika je ukupna poštarina?',
    'Mogu li platiti inozemnom karticom? Ako ne, primate li gotovinu?',
  ],
  sl: [
    'Ali lahko to danes pošljem na ta naslov? Koliko znaša skupna poštnina?',
    'Ali lahko plačam s tujo kartico? Če ne, sprejemate gotovino?',
  ],
  sr: [
    'Mogu li ovo danas da pošaljem na ovu adresu? Kolika je ukupna poštarina?',
    'Mogu li da platim stranom karticom? Ako ne, primate li gotovinu?',
  ],
  bs: [
    'Mogu li ovo danas poslati na ovu adresu? Kolika je ukupna poštarina?',
    'Mogu li platiti stranom karticom? Ako ne, primate li gotovinu?',
  ],
  sq: [
    'A mund ta dërgoj këtë sot në këtë adresë? Sa kushton gjithsej posta?',
    'A mund të paguaj me kartë të huaj? Nëse jo, pranoni para në dorë?',
  ],
  hu: [
    'Feladhatom ezt ma erre a címre? Mennyi a teljes postaköltség?',
    'Fizethetek külföldön kibocsátott bankkártyával? Ha nem, elfogadnak készpénzt?',
  ],
  bg: [
    'Мога ли да изпратя това днес до този адрес? Колко струва изпращането общо?',
    'Мога ли да платя с чуждестранна карта? Ако не, приемате ли плащане в брой?',
  ],
  ro: [
    'Pot trimite asta azi la această adresă? Cât costă expedierea în total?',
    'Pot plăti cu un card emis în străinătate? Dacă nu, acceptați numerar?',
  ],
  et: [
    'Kas ma saan selle täna sellele aadressile saata? Kui palju on postikulu kokku?',
    'Kas saan maksta välismaal väljastatud kaardiga? Kui ei, kas võtate vastu sularaha?',
  ],
  lt: [
    'Ar galiu šiandien tai išsiųsti šiuo adresu? Kiek iš viso kainuoja siuntimas?',
    'Ar galiu atsiskaityti užsienyje išduota kortele? Jei ne, ar priimate grynuosius?',
  ],
  lv: [
    'Vai šodien varu to nosūtīt uz šo adresi? Cik kopā maksā nosūtīšana?',
    'Vai varu maksāt ar ārzemēs izdotu karti? Ja ne, vai pieņemat skaidru naudu?',
  ],
  tr: [
    'Bunu bugün bu adrese gönderebilir miyim? Toplam posta ücreti ne kadar?',
    'Yurt dışında verilmiş bir banka kartıyla ödeme yapabilir miyim? Olmazsa nakit kabul ediyor musunuz?',
  ],
  ar: [
    'هل يمكنني إرسال هذا إلى هذا العنوان اليوم؟ كم تبلغ رسوم البريد الإجمالية؟',
    'هل يمكنني الدفع ببطاقة مصرفية صادرة في الخارج؟ وإن لم يكن ذلك ممكنًا، فهل تقبلون الدفع نقدًا؟',
  ],
  he: [
    'אפשר לשלוח את זה היום לכתובת הזאת? כמה עולה המשלוח בסך הכול?',
    'אפשר לשלם בכרטיס שהונפק בחו״ל? אם לא, אפשר לשלם במזומן?',
  ],
  sw: [
    'Naweza kutuma hii kwa anwani hii leo? Jumla ya gharama ya posta ni kiasi gani?',
    'Naweza kulipa kwa kadi ya benki iliyotolewa nje ya nchi? Kama sivyo, mnakubali pesa taslimu?',
  ],
  ko: [
    '오늘 이 주소로 보낼 수 있나요? 우편 요금은 전부 얼마인가요?',
    '해외에서 발급받은 카드로 결제할 수 있나요? 안 되면 현금으로 낼 수 있나요?',
  ],
  th: ['วันนี้ส่งไปที่อยู่นี้ได้ไหม ค่าส่งทั้งหมดเท่าไหร่', 'ชำระด้วยบัตรที่ออกในต่างประเทศได้ไหม ถ้าไม่ได้ รับเงินสดไหม'],
  id: [
    'Bisakah saya mengirim ini ke alamat ini hari ini? Berapa total biaya kirimnya?',
    'Bisakah saya membayar dengan kartu yang diterbitkan di luar negeri? Kalau tidak, apakah bisa membayar tunai?',
  ],
  ms: [
    'Bolehkah saya menghantar ini ke alamat ini hari ini? Berapakah jumlah bayaran pos?',
    'Bolehkah saya bayar dengan kad yang dikeluarkan di luar negara? Jika tidak, bolehkah saya bayar secara tunai?',
  ],
  vi: [
    'Hôm nay tôi có thể gửi cái này đến địa chỉ này không? Tổng cước phí là bao nhiêu?',
    'Tôi có thể thanh toán bằng thẻ phát hành ở nước ngoài không? Nếu không, tôi có thể trả bằng tiền mặt không?',
  ],
  hi: [
    'क्या आज इसे इस पते पर भेजा जा सकता है? कुल डाक शुल्क कितना है?',
    'क्या विदेश में जारी कार्ड से भुगतान हो सकता है? अगर नहीं, तो क्या नकद भुगतान कर सकते हैं?',
  ],
  bn: [
    'আজ কি এটা এই ঠিকানায় পাঠানো যাবে? মোট ডাকমাশুল কত?',
    'বিদেশে ইস্যু করা কার্ড দিয়ে কি টাকা দেওয়া যাবে? না হলে নগদে দেওয়া যাবে কি?',
  ],
  ne: [
    'के आज यो ठेगानामा यो पठाउन मिल्छ? जम्मा हुलाक शुल्क कति लाग्छ?',
    'विदेशमा जारी गरिएको कार्डले भुक्तानी गर्न मिल्छ? नमिले नगद दिन मिल्छ?',
  ],
  ur: [
    'کیا آج یہ اس پتے پر بھیجا جا سکتا ہے؟ کل ڈاک خرچ کتنا ہے؟',
    'کیا بیرون ملک جاری کردہ کارڈ سے ادائیگی ہو سکتی ہے؟ اگر نہیں، تو کیا نقد رقم دے سکتے ہیں؟',
  ],
  si: [
    'අද මේක මේ ලිපිනයට යවන්න පුළුවන්ද? මුළු තැපැල් ගාස්තුව කීයද?',
    'විදේශයක නිකුත් කළ කාඩ්පතකින් ගෙවන්න පුළුවන්ද? බැරි නම් මුදලින් ගෙවන්න පුළුවන්ද?',
  ],
  mn: [
    'Өнөөдөр үүнийг энэ хаяг руу илгээж болох уу? Шуудангийн нийт төлбөр хэд вэ?',
    'Гадаадад олгосон картаар төлж болох уу? Болохгүй бол бэлнээр төлж болох уу?',
  ],
}
questions.no = questions.nb
questions.cnr = questions.bs
questions.fil = [
  'Maaari ko po bang ipadala ito sa address na ito ngayon? Magkano po ang kabuuang bayad sa pagpapadala?',
  'Puwede po bang magbayad gamit ang kard na inisyu sa ibang bansa? Kung hindi, tumatanggap po ba kayo ng cash?',
]
questions.hy = [
  'Կարո՞ղ եմ սա այսօր ուղարկել այս հասցեով։ Որքա՞ն է առաքման ընդհանուր արժեքը։',
  'Կարո՞ղ եմ վճարել արտասահմանում թողարկված քարտով։ Եթե ոչ, կանխիկ ընդունո՞ւմ եք։',
]
questions.az = [
  'Bunu bu gün bu ünvana göndərə bilərəmmi? Ümumi poçt haqqı nə qədərdir?',
  'Xaricdə verilmiş kartla ödəyə bilərəmmi? Olmazsa, nağd ödəniş qəbul edirsinizmi?',
]
questions.km = [
  'តើថ្ងៃនេះខ្ញុំអាចផ្ញើរបស់នេះទៅអាសយដ្ឋាននេះបានទេ? ថ្លៃផ្ញើសរុបប៉ុន្មាន?',
  'តើខ្ញុំអាចបង់ប្រាក់ដោយប្រើកាតធនាគារដែលចេញនៅបរទេសបានទេ? បើមិនបាន តើអាចបង់ជាសាច់ប្រាក់បានទេ?',
]
questions.my = [
  'ဒီလိပ်စာကို ဒီနေ့ ပို့လို့ရပါသလား။ စုစုပေါင်း စာပို့ခ ဘယ်လောက်ကျပါသလဲ။',
  'နိုင်ငံခြားမှာ ထုတ်ပေးထားတဲ့ ဘဏ်ကတ်နဲ့ ငွေပေးချေလို့ရပါသလား။ မရရင် ငွေသားနဲ့ ပေးလို့ရပါသလား။',
]
