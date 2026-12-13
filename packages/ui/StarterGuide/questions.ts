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
questions.zh = [phrases.quote.text['zh-TW'], phrases.pay.text['zh-TW']]

// Additional first-time counter survival questions: [address, total, post, receipt].
// Shown after the country-specific phrase so existing phrase positions remain stable.
export const extraQuestions: Record<string, readonly [string, string, string, string]> = {
  en: [phrases.address.text.en, phrases.total.text.en, phrases.post.text.en, phrases.receipt.text.en],
  de: [phrases.address.text.de, phrases.total.text.de, phrases.post.text.de, phrases.receipt.text.de],
  zh: [
    phrases.address.text['zh-TW'],
    phrases.total.text['zh-TW'],
    phrases.post.text['zh-TW'],
    phrases.receipt.text['zh-TW'],
  ],
  fr: [
    'Pouvez-vous vérifier si l’adresse est bien écrite ? Dois-je remplir un formulaire ?',
    'Pourriez-vous écrire le montant total pour moi, s’il vous plaît ?',
    'Dois-je vous le remettre au guichet ou puis-je le mettre dans la boîte aux lettres ?',
    'Puis-je avoir un justificatif de dépôt ? Si un suivi est inclus, où est le numéro ?',
  ],
  es: [
    '¿Puede comprobar si la dirección está bien escrita? ¿Necesito rellenar algún formulario?',
    '¿Podría escribirme el importe total, por favor?',
    '¿Debo entregárselo en ventanilla o puedo echarlo en el buzón?',
    '¿Me puede dar un justificante de envío? Si tiene seguimiento, ¿dónde está el número?',
  ],
  pt: [
    'Pode verificar se o endereço está escrito corretamente? Preciso preencher algum formulário?',
    'Poderia escrever o valor total para mim, por favor?',
    'Devo entregar no balcão ou posso colocar na caixa de correio?',
    'Posso receber um comprovante de envio? Se houver rastreamento, onde está o código?',
  ],
  it: [
    'Può controllare se l’indirizzo è scritto correttamente? Devo compilare un modulo?',
    'Potrebbe scrivermi l’importo totale, per favore?',
    'Devo consegnarlo allo sportello o posso imbucarlo nella cassetta postale?',
    'Posso avere una ricevuta di spedizione? Se è tracciabile, dov’è il codice?',
  ],
  nl: [
    'Kunt u controleren of het adres goed is geschreven? Moet ik nog een formulier invullen?',
    'Kunt u het totaalbedrag voor mij opschrijven, alstublieft?',
    'Moet ik dit bij u afgeven of mag het in de brievenbus?',
    'Mag ik een verzendbewijs? Als het te volgen is, waar staat de code?',
  ],
  sv: [
    'Kan du kontrollera om adressen är rätt skriven? Behöver jag fylla i någon blankett?',
    'Skulle du kunna skriva ner totalbeloppet åt mig, tack?',
    'Ska jag lämna det här hos dig eller kan jag lägga det i brevlådan?',
    'Kan jag få ett inlämningskvitto? Om det går att spåra, var står kollinumret?',
  ],
  da: [
    'Kan du tjekke, om adressen er skrevet rigtigt? Skal jeg udfylde en formular?',
    'Vil du skrive det samlede beløb ned til mig?',
    'Skal jeg aflevere den her, eller må jeg lægge den i postkassen?',
    'Kan jeg få en kvittering? Hvis den kan spores, hvor står sporingsnummeret?',
  ],
  fi: [
    'Voitko tarkistaa, onko osoite kirjoitettu oikein? Pitääkö minun täyttää lomake?',
    'Voisitko kirjoittaa kokonaissumman minulle näkyviin, kiitos?',
    'Jätänkö tämän tiskille vai voinko pudottaa sen kirjelaatikkoon?',
    'Saisinko kuitin lähetyksestä? Jos tässä on seuranta, missä lähetystunnus on?',
  ],
  nb: [
    'Kan du sjekke om adressen er skrevet riktig? Må jeg fylle ut et skjema?',
    'Kan du skrive ned totalbeløpet for meg, vær så snill?',
    'Skal jeg levere denne i skranken, eller kan jeg legge den i postkassen?',
    'Kan jeg få en innleveringskvittering? Hvis den kan spores, hvor står sporingsnummeret?',
  ],
  pl: [
    'Czy może Pan/Pani sprawdzić, czy adres jest poprawnie zapisany? Czy trzeba wypełnić formularz?',
    'Czy może Pan/Pani zapisać dla mnie łączną kwotę?',
    'Czy mam to oddać przy okienku, czy wrzucić do skrzynki pocztowej?',
    'Czy mogę prosić o potwierdzenie nadania? Jeśli jest śledzenie, gdzie jest numer?',
  ],
  cs: [
    'Můžete prosím zkontrolovat, zda je adresa napsaná správně? Musím vyplnit nějaký formulář?',
    'Mohl(a) byste mi prosím napsat celkovou částku?',
    'Mám to odevzdat u přepážky, nebo to mohu vhodit do poštovní schránky?',
    'Mohu dostat podací lístek? Pokud má zásilka sledování, kde je podací číslo?',
  ],
  sk: [
    'Môžete prosím skontrolovať, či je adresa napísaná správne? Musím vyplniť nejaký formulár?',
    'Mohli by ste mi prosím napísať celkovú sumu?',
    'Mám to odovzdať pri priehradke, alebo to môžem hodiť do poštovej schránky?',
    'Môžem dostať podací lístok? Ak má zásielka sledovanie, kde je podacie číslo?',
  ],
  el: [
    'Μπορείτε να ελέγξετε αν η διεύθυνση είναι σωστή; Χρειάζεται να συμπληρώσω κάποιο έντυπο;',
    'Μπορείτε να μου γράψετε το συνολικό ποσό, παρακαλώ;',
    'Να το παραδώσω στο ταμείο ή μπορώ να το ρίξω στο ταχυδρομικό κουτί;',
    'Μπορώ να έχω απόδειξη αποστολής; Αν έχει ιχνηλάτηση, πού είναι ο αριθμός;',
  ],
  tr: [
    'Adres doğru yazılmış mı kontrol edebilir misiniz? Herhangi bir form doldurmam gerekiyor mu?',
    'Toplam tutarı benim için yazabilir misiniz, lütfen?',
    'Bunu gişeye mi teslim etmeliyim, yoksa posta kutusuna atabilir miyim?',
    'Gönderi makbuzu alabilir miyim? Takip ediliyorsa takip numarası nerede?',
  ],
  ar: [
    'هل يمكنك التحقق من أن العنوان مكتوب بشكل صحيح؟ وهل أحتاج إلى تعبئة أي استمارة؟',
    'هل يمكنك كتابة المبلغ الإجمالي لي من فضلك؟',
    'هل يجب أن أسلم هذا عند الشباك أم يمكنني وضعه في صندوق البريد؟',
    'هل يمكنني الحصول على إيصال إرسال؟ وإذا كان قابلًا للتتبع، فأين رقم التتبع؟',
  ],
  he: [
    'אפשר לבדוק אם הכתובת כתובה נכון? האם צריך למלא טופס כלשהו?',
    'אפשר לכתוב לי את הסכום הכולל בבקשה?',
    'האם למסור את זה בדלפק או שאפשר לשלשל לתיבת הדואר?',
    'אפשר לקבל קבלה על המשלוח? ואם יש מעקב, איפה מספר המעקב?',
  ],
  ko: [
    '주소가 맞게 적혀 있는지 확인해 주실 수 있나요? 추가로 작성할 서류가 있나요?',
    '총 금액을 종이에 적어 주실 수 있을까요?',
    '창구에 직접 맡겨야 하나요, 아니면 우체통에 넣어도 되나요?',
    '접수 영수증을 받을 수 있나요? 추적이 가능하면 등기번호가 어디에 있나요?',
  ],
  th: [
    'ช่วยตรวจดูหน่อยได้ไหมว่าเขียนที่อยู่ถูกต้องหรือไม่ ต้องกรอกเอกสารอะไรเพิ่มไหม',
    'ช่วยเขียนยอดเงินทั้งหมดให้ดูหน่อยได้ไหม ขอบคุณครับ/ค่ะ',
    'ต้องฝากไว้ที่เคาน์เตอร์ หรือหย่อนลงตู้ไปรษณีย์ได้เลย',
    'ขอใบเสร็จได้ไหม ถ้าเช็กสถานะได้ หมายเลขพัสดุอยู่ตรงไหน',
  ],
  vi: [
    'Bạn có thể kiểm tra xem địa chỉ đã viết đúng chưa? Tôi có cần điền thêm tờ khai nào không?',
    'Bạn vui lòng viết tổng số tiền ra giấy giúp tôi được không?',
    'Tôi nên gửi trực tiếp tại quầy hay có thể bỏ vào thùng thư?',
    'Tôi có thể lấy biên lai gửi không? Nếu có theo dõi, mã vận đơn ở đâu?',
  ],
  id: [
    'Bisakah Anda memeriksa apakah alamat ini sudah benar? Apakah saya perlu mengisi formulir?',
    'Bisakah Anda menuliskan total biayanya untuk saya?',
    'Apakah harus diserahkan di loket atau bisa dimasukkan ke kotak pos?',
    'Bisakah saya minta resi pengiriman? Jika bisa dilacak, di mana nomor resinya?',
  ],
  ms: [
    'Bolehkah anda semak sama ada alamat ini betul? Perlukah saya isi sebarang borang?',
    'Bolehkah anda tuliskan jumlah bayaran untuk saya?',
    'Perlukah saya serahkan di kaunter atau boleh masukkan ke dalam peti pos?',
    'Bolehkah saya dapatkan resit pengeposan? Jika boleh dijejak, di manakah nombor penjejakan?',
  ],
  hi: [
    'क्या आप जाँच सकते हैं कि पता सही लिखा है? क्या मुझे कोई फॉर्म भरना होगा?',
    'कृपया क्या आप कुल राशि लिखकर दिखा सकते हैं?',
    'क्या मुझे इसे काउंटर पर देना होगा या डाकपेटी में डाल सकता हूँ?',
    'क्या मुझे रसीद मिल सकती है? यदि ट्रैक हो सकता है तो ट्रैकिंग नंबर कहाँ है?',
  ],
  ro: [
    'Puteți verifica dacă adresa este scrisă corect? Trebuie să completez vreun formular?',
    'Îmi puteți scrie suma totală, vă rog?',
    'Trebuie să îl predau la ghișeu sau îl pot pune în cutia poștală?',
    'Pot primi o chitanță de expediere? Dacă are urmărire, unde este numărul?',
  ],
  hu: [
    'Ellenőrizné, hogy jól írtam-e a címet? Kell még valamilyen nyomtatványt kitöltenem?',
    'Le tudná írni nekem a teljes összeget, kérem?',
    'Az ablaknál adjam fel, vagy bedobhatom a postaládába?',
    'Kaphatok feladóvevényt? Ha nyomon követhető, hol találom a ragszámot?',
  ],
  hr: [
    'Možete li provjeriti je li adresa dobro napisana? Trebam li ispuniti neki obrazac?',
    'Možete li mi molim vas napisati ukupan iznos?',
    'Trebam li ovo predati na šalteru ili mogu ubaciti u poštanski sandučić?',
    'Mogu li dobiti potvrdu o slanju? Ako postoji praćenje, gdje je broj pošiljke?',
  ],
  sr: [
    'Можете ли да проверите да ли је адреса добро написана? Да ли треба да попуним неки образац?',
    'Можете ли да ми напишете укупан износ, молим вас?',
    'Да ли ово треба да предам на шалтеру или могу да убацим у сандуче?',
    'Могу ли добити потврду о слању? Ако постоји праћење, где је број пошиљке?',
  ],
  bg: [
    'Можете ли да проверите дали адресът е написан правилно? Трябва ли да попълня формуляр?',
    'Бихте ли ми написали общата сума, моля?',
    'Трябва ли да го предам на гишето или мога да го пусна в пощенската кутия?',
    'Мога ли да получа разписка? Ако може да се проследява, къде е номерът?',
  ],
  fil: [
    'Puwede po bang patingnan kung tama ang pagkakasulat ng address? May kailangan pa po bang form?',
    'Puwede po bang pakisulat ang kabuuang halaga para sa akin?',
    'Sa counter po ba ito ibibigay o puwedeng ihulog sa postbox?',
    'Puwede po bang makahingi ng resibo? Kung may tracking, saan po ang tracking number?',
  ],
}
extraQuestions.no = extraQuestions.nb
extraQuestions.bs = extraQuestions.hr
extraQuestions.cnr = extraQuestions.hr
