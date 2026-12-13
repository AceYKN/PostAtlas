import type { Locale } from '../../i18n'

// Authored questions, not rate or service claims. Keep both sides together so
// translations never imply that a particular card, route or service is accepted.
function line(cn: string, tw: string, en: string, ja: string, de: string): Record<Locale, string> {
  return { 'zh-CN': cn, 'zh-TW': tw, en, ja, de }
}
export const ui = {
  title: line('柜台沟通卡', '櫃檯溝通卡', 'At the counter', '窓口での会話', 'Am Postschalter'),
  show: line('全屏出示', '全螢幕出示', 'Show full screen', '全画面で見せる', 'Vollbild'),
  copy: line('复制原文', '複製原文', 'Copy phrase', '原文をコピー', 'Satz kopieren'),
  manual: line(
    '已选中原文，请手动复制。',
    '已選取原文，請手動複製。',
    'Copy the selected text manually.',
    '選択した文を手動でコピーしてください。',
    'Den markierten Text bitte manuell kopieren.',
  ),
  topic: line('想问什么', '想問什麼', 'Question', '質問', 'Frage'),
  prev: line('上一句', '上一句', 'Previous phrase', '前の文', 'Voriger Satz'),
  next: line('下一句', '下一句', 'Next phrase', '次の文', 'Nächster Satz'),
  domestic: line('国内', '國內', 'Domestic', '国内', 'Inland'),
}

export const phrases = {
  quote: {
    label: line(
      '能否寄送和邮费',
      '能否寄送與郵資',
      'Availability and cost',
      '引受けと料金',
      'Versand und Porto',
    ),
    text: line(
      '请问现在能寄到这里吗？邮费一共多少钱？',
      '請問現在能寄到這裡嗎？郵資一共多少錢？',
      'Are you accepting mail to this destination today? How much is the postage in total?',
      '今、この宛先に送れますか。料金は全部でいくらですか。',
      'Kann ich das heute dorthin schicken? Wie viel kostet der Versand insgesamt?',
    ),
  },
  address: {
    label: line('核对地址', '確認地址', 'Check the address', '宛名の確認', 'Anschrift prüfen'),
    text: line(
      '请帮我看看地址写得对吗？还需要填什么表吗？',
      '請幫我看看地址寫得對嗎？還需要填什麼表嗎？',
      'Could you check how I wrote the address? Do I need to fill in any forms?',
      '宛名の書き方はこれで合っていますか。ほかに記入する用紙はありますか。',
      'Ist die Anschrift so richtig? Muss ich noch ein Formular ausfüllen?',
    ),
  },
  inspect: {
    label: line('封口前验视', '封口前查驗', 'Before sealing', '封をする前に', 'Vor dem Verschließen'),
    text: line(
      '请您先看一下里面的印刷品。现在可以封口了吗？',
      '請先幫我看一下裡面的印刷品。現在可以封口了嗎？',
      'Could you check the printed material inside? May I seal it now?',
      '中の印刷物を確認していただけますか。もう封をしてもいいですか。',
      'Könnten Sie die Drucksachen darin prüfen? Darf ich die Sendung jetzt verschließen?',
    ),
  },
  stamps: {
    label: line('买邮票', '買郵票', 'Buy stamps', '切手を買う', 'Briefmarken kaufen'),
    text: line(
      '我想自己贴邮票。能帮我配好这件邮件需要的邮票吗？',
      '我想自己貼郵票。可以幫我配好這件郵件需要的郵票嗎？',
      'I’d like to put the stamps on myself. Could I buy the right amount of postage in stamps?',
      '自分で切手を貼りたいので、必要な料金分の切手をいただけますか。',
      'Ich möchte die Briefmarken selbst aufkleben. Könnte ich bitte die passenden Marken dafür haben?',
    ),
  },
  extra: {
    label: line('补邮资', '補郵資', 'Check existing stamps', '切手の不足分', 'Porto ergänzen'),
    text: line(
      '我贴的邮票够吗？不够的话，还差多少钱？',
      '我貼的郵票夠嗎？不夠的話，還差多少錢？',
      'Are these stamps enough? If not, how much more do I need?',
      '貼った切手で足りますか。足りない場合は、あといくら必要ですか。',
      'Reichen die aufgeklebten Marken? Falls nicht, wie viel fehlt noch?',
    ),
  },
  pay: {
    label: line(
      '境外卡和现金',
      '海外銀行卡與現金',
      'Foreign cards and cash',
      '海外発行のカードと現金',
      'Ausländische Karten und Bargeld',
    ),
    text: line(
      '能用境外发行的银行卡付款吗？如果不能，可以付现金吗？',
      '可以用海外發行的銀行卡付款嗎？如果不行，可以付現金嗎？',
      'Can I pay with a card issued abroad? If not, can I pay in cash?',
      '海外で発行されたカードは使えますか。使えない場合は、現金で払えますか。',
      'Kann ich mit einer im Ausland ausgestellten Karte bezahlen? Wenn nicht, geht es auch bar?',
    ),
  },
  total: {
    label: line(
      '请写下金额',
      '請寫下金額',
      'Write down the total',
      '金額を書いてもらう',
      'Betrag aufschreiben',
    ),
    text: line(
      '麻烦您把总金额写下来给我看一下，谢谢。',
      '麻煩您把總金額寫下來給我看一下，謝謝。',
      'Could you write down the total for me, please?',
      '合計金額を書いていただけますか。',
      'Könnten Sie mir bitte den Gesamtbetrag aufschreiben?',
    ),
  },
  post: {
    label: line('柜台还是投筒', '臨櫃或投郵筒', 'Where to post', '差し出し方', 'Wo abgeben?'),
    text: line(
      '请问这件要交给您，还是可以直接投邮筒？',
      '請問這件要交給您，還是可以直接投郵筒？',
      'Should I hand this to you, or can I put it in a postbox?',
      'こちらは窓口で出す必要がありますか。それともポストに入れてもいいですか。',
      'Soll ich die Sendung hier abgeben oder darf ich sie in den Briefkasten werfen?',
    ),
  },
  receipt: {
    label: line(
      '交寄凭证和单号',
      '交寄憑證與編號',
      'Receipt and tracking',
      '受領証と追跡番号',
      'Beleg und Sendungsnummer',
    ),
    text: line(
      '可以给我一份交寄凭证吗？如果能追踪，单号在哪里？',
      '可以給我一份交寄憑證嗎？如果能追蹤，郵件編號在哪裡？',
      'Could I have proof of posting? If I can track this, where is the tracking number?',
      '差し出しの控えをいただけますか。追跡できる場合、どれがお問い合わせ番号ですか。',
      'Bekomme ich einen Einlieferungsbeleg? Falls die Sendung verfolgbar ist, wo steht die Sendungsnummer?',
    ),
  },
  restart: {
    label: line(
      '何时恢复收寄',
      '何時恢復收寄',
      'Service resumption',
      '引受再開の見込み',
      'Wiederaufnahme',
    ),
    text: line(
      '请问什么时候可以恢复寄送？有其他寄法吗？',
      '請問什麼時候可以恢復寄送？有其他寄法嗎？',
      'When might service resume? Is there another way to send this?',
      '引受けはいつごろ再開する予定ですか。ほかに送る方法はありますか。',
      'Wann ist der Versand voraussichtlich wieder möglich? Gibt es eine Alternative?',
    ),
  },
}
export type Phrase = keyof typeof phrases
