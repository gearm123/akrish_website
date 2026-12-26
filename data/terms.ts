/**
 * The order terms, as /terms shows them. Hebrew is the business's own wording, word for word;
 * it prevails. English is a draft translation of it.
 */
export type TermsSection = { title: string; paragraphs: string[] };

export const terms: { he: TermsSection[]; en: TermsSection[] } = {
  he: [
    {
      title: "הדמיות ועיצוב",
      paragraphs: ["התמונות וההדמיות הן להמחשה, והעיצוב הסופי מאושר לפני ההדפסה.", "ההדמיות והסקיצות הן להמחשה בלבד. ייתכנו שינויים בגוונים, בצבעים ובמראה בפועל לעומת מה שמוצג על המסך. אנו עושים את מירב המאמצים להגיע למקסימום התאמה בין צבעי ההדפסה לצבעי ההדמיה על גבי המסך, אך יש לקחת בחשבון כי ייתכנו סטיות טבעיות עקב שינויי גוונים בין מסך למסך."],
    },
    {
      title: "אספקה ומשלוחים",
      paragraphs: ["זמן אספקה להזמנה: 1–4 ימי עסקים (לא כולל שישי, שבת וחגים). זמני המשלוח תלויים בחברת השליחויות בלבד, ואינם בשליטת העסק."],
    },
    {
      title: "תשלום ומקדמות",
      paragraphs: ["לאחר ביצוע תשלום מלא או מקדמה – לא ניתן לבטל או לשנות את ההזמנה. במקרה של מקדמה: המקדמה אינה ניתנת להחזר. תוקף המקדמה – 3 חודשים בלבד. יתרת תשלום בהתקנה – תשולם במלואה עם סיום העבודה במקום."],
    },
    {
      title: "התקנה ואחריות",
      paragraphs: ['אחריות ניתנת ל־12 חודשים מפני דהיית צבעים ופגמים בחומר בלבד. האחריות אינה חלה על: התקנה שבוצעה ע"י גורם חיצוני; חשיפה לחומרים כימיים, שטיפה בלחץ גבוה, שמש קיצונית, תנאי שטח חריגים או פגיעות פיזיות. האחריות אינה כוללת הדבקה מחדש או פיצוי בגין נזקים עקיפים.'],
    },
    {
      title: "סטיות מידות והתאמות",
      paragraphs: ["ייתכנו סטיות קלות במידות בפועל בהתאם לשינויים בין כלי לכלי או בין שנות ייצור שונות. בחלק מהסטים ייתכנו התאמות וחיתוכים קלים על הכלי עצמו במהלך ההתקנה, כחלק מתהליך העבודה התקין. יש לקחת בחשבון כי עקב זוויות, קימורים ומבנה שונה של כל כלי, ייתכנו מקומות בהם הגרפיקה לא תתחבר באופן מושלם של 100%, אך הדבר נחשב כחלק טבעי מתהליך ההתקנה. הלקוח מודע לכך שההדמיות הן להמחשה בלבד ואינן משקפות התאמה מילימטרית."],
    },
    {
      title: "חלקים ומארזים",
      paragraphs: ["אנו מקפידים לוודא שכל החלקים המוצגים בהדמיה/בדוגמה נכללים במארז שמסופק ללקוח. עם מסירת ההזמנה – האחריות על בדיקת המארז עוברת ללקוח. העסק אינו אחראי לטענות על חוסרים לאחר קבלת המארז."],
    },
    {
      title: "חומרים מיוחדים וגימורים",
      paragraphs: ["בסטים מודפסים על ניקל (כרום), ניקל מחליף צבע (הולוגרמה) – יש לקחת בחשבון שכל מה שמופיע בצבע לבן בהדמיה, בפועל יודפס על חומר מתכתי/הולוגרפי וייראה כגוון כסוף, כרום או הולוגרמה בהתאם לחומר שנבחר. הדבר אינו נחשב לסטייה מהעיצוב, אלא חלק טבעי מתכונת החומר."],
    },
    {
      title: "תוספות מיוחדות ושכבות הגנה",
      paragraphs: ["תוספות כגון נצנצים, גימור מבריק/מט מיוחד או שכבות הגנה נוספות – אינן ניתנות להצגה בהדמיה ממוחשבת. האפקט שלהן בא לידי ביטוי רק על החומר המודפס במציאות. הלקוח מודע לכך שההמחשה בהדמיה לא יכולה לשקף במדויק את מראה התוצאה עם תוספות אלו."],
    },
  ],
  en: [
    {
      title: "Previews and design",
      paragraphs: ["Pictures and previews are for illustration, and the final design is approved before printing.", "Previews and sketches are for illustration only. The actual shades, colours and appearance may differ from what is shown on the screen. We make every effort to match the printed colours to the colours of the preview on screen as closely as possible, but please take into account that natural differences are possible because shades vary from screen to screen."],
    },
    {
      title: "Supply and shipping",
      paragraphs: ["Supply time for an order: 1–4 business days (not including Fridays, Saturdays and holidays). Shipping times depend on the courier company only and are not under the control of the business."],
    },
    {
      title: "Payment and deposits",
      paragraphs: ["After full payment or a deposit has been made, the order cannot be cancelled or changed. In the case of a deposit: the deposit is non-refundable. The deposit is valid for 3 months only. A balance due at installation is to be paid in full when the work on site is finished."],
    },
    {
      title: "Installation and warranty",
      paragraphs: ["A warranty is given for 12 months against colour fading and defects in the material only. The warranty does not apply to: installation carried out by an outside party; exposure to chemicals, high-pressure washing, extreme sun, unusual terrain conditions or physical damage. The warranty does not include re-application or compensation for indirect damage."],
    },
    {
      title: "Size differences and fitting",
      paragraphs: ["Slight differences in actual dimensions are possible, according to variations between one vehicle and another or between different model years. Some sets may need slight adjustments and trimming on the vehicle itself during installation, as part of the normal work process. Please take into account that because of the different angles, curves and structure of each vehicle, there may be places where the graphics do not join 100% perfectly, but this is considered a natural part of the installation process. The customer is aware that the previews are for illustration only and do not reflect a millimetre-exact fit."],
    },
    {
      title: "Parts and packages",
      paragraphs: ["We take care to make sure that all the parts shown in the preview/sample are included in the package supplied to the customer. Once the order is handed over, responsibility for checking the package passes to the customer. The business is not responsible for claims of missing items after the package has been received."],
    },
    {
      title: "Special materials and finishes",
      paragraphs: ["For sets printed on nickel (chrome) or colour-changing nickel (hologram), please take into account that everything that appears white in the preview will actually be printed on a metallic/holographic material and will look silver, chrome or holographic, according to the material chosen. This is not considered a departure from the design, but a natural part of the material’s character."],
    },
    {
      title: "Special additions and protective layers",
      paragraphs: ["Additions such as glitter, a special gloss/matte finish or extra protective layers cannot be shown in a computer preview. Their effect is visible only on the printed material in reality. The customer is aware that the preview cannot accurately reflect how the result will look with these additions."],
    },
  ],
};
