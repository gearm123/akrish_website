/**
 * The search wording of the category and model pages: meta descriptions, the text under the
 * products and the questions and answers.
 *
 * Only known facts: vehicle type, three materials, five finishes, colour and logo changes, how
 * to order, two vehicle photos, 1-4 business days, delivery and installation options, and what
 * /terms says. Run `npm run seo-check` after editing: it finds lengths and repeated text.
 */
export type Faq = [question: string, answer: string];
export type CategoryContent = { title: string; description: string; heading: string; text: string[]; faq: Faq[] };

export const categoryContent: Record<string, { he: CategoryContent; en: CategoryContent }> = {
  "off-road": {
    he: {
      title: "מה כדאי לדעת על סט מדבקות לרכב שטח",
      description: "מדבקות לרכבי שטח לפי יצרן, דגם ושנה. סט מדבקות בלבן, כרום או הולוגרמה, בחמישה גימורים, עם שינוי צבעים ולוגו. אספקה תוך 1-4 ימי עסקים.",
      heading: "מדבקות לרכבי שטח",
      text: [
        "רכב שטח הוא כלי עם הרבה משטחים, קימורים וזוויות, ולכן סט מדבקות בנוי לפי הדגם ולא בגזרה אחת לכולם. מתחילים מהיצרן ומהדגם: Can-Am, Polaris, Arctic Cat, CFMOTO, ימאהה או קוואסאקי. גם דגמי 4 מושבים מופיעים בנפרד, כי המבנה שלהם שונה מזה של הדגם הקצר.",
        "אחרי הדגם בוחרים חומר. לבן הוא בסיס רגיל לגרפיקה. בכרום ובהולוגרמה, כל מה שלבן בהדמיה מודפס על חומר מתכתי ונראה כסוף או משנה גוון. את הגימור בוחרים בנפרד: מבריק, מאט, או נצנצים בצבע, בזהב או בכסף.",
        "רוצים אדום במקום כחול, או להוסיף שם, מספר ולוגו של קבוצה? כותבים את זה בעמוד הסט, בשדות שינוי הצבעים והלוגו. בשליחת ההזמנה מצרפים לפחות 2 תמונות של הכלי מזוויות שונות, כדי שנראה איך הוא נראה היום. אם מותקנים עליו אביזרים שמשנים את צורת הפלסטיקה, כדאי לציין זאת בהערות.",
        "את הסט אפשר לקבל באיסוף עצמי או במשלוח, או להגיע להתקנה בבית העסק, ויש גם אפשרות שמתקין יגיע אליכם. זמן האספקה הוא 1-4 ימי עסקים, בלי שישי, שבת וחגים, ובלי זמן המשלוח. לא מצאתם את הדגם שלכם, או שעדיין אין לו סט מוכן? שלחו לנו בוואטסאפ את שם הדגם ונעצב לפיו.",
        "לפני שמזמינים כדאי להחליט על שלושה דברים: איזה חומר, איזה גימור, ואילו פרטים אישיים יופיעו על הכלי. מי שמחזיק כמה רכבים יכול להוסיף כל דגם לסל בנפרד ולכתוב לכל אחד את הצבעים והמספר שלו, כך שכל ההזמנה נשלחת יחד.",
      ],
      faq: [
        ["האם הגרפיקה תתאים בדיוק לפלסטיקה של הרכב?", "ייתכנו סטיות קלות במידות בין כלי לכלי ובין שנות ייצור. בחלק מהסטים נדרשים חיתוכים קלים על הרכב בזמן ההתקנה, ובגלל הזוויות והקימורים ייתכנו מקומות שבהם החיבור אינו מושלם. זה חלק רגיל מהתקנת גרפיקה."],
        ["מה מכסה האחריות אחרי רכיבה בשטח?", "האחריות היא ל-12 חודשים, על דהיית צבעים ופגמים בחומר בלבד. היא אינה חלה על פגיעות פיזיות, תנאי שטח חריגים, שטיפה בלחץ גבוה, חומרים כימיים או שמש קיצונית, וגם לא על התקנה של גורם חיצוני."],
        ["אפשר לבטל או לשנות אחרי ששילמתי מקדמה?", "לא. אחרי תשלום מלא או מקדמה אי אפשר לבטל או לשנות את ההזמנה. המקדמה אינה מוחזרת והיא תקפה 3 חודשים. יתרה שנקבעה להתקנה משולמת במלואה כשהעבודה במקום מסתיימת."],
        ["זמן המשלוח כלול בימי האספקה?", "לא. 1-4 ימי העסקים הם זמן האספקה, בלי שישי, שבת וחגים, ואילו המשלוח תלוי בחברת השליחויות בלבד. אם יש לכם טיול שטח בתאריך קבוע, הזמינו עם מרווח."],
      ],
    },
    en: {
      title: "What to know about a decal set for a side-by-side",
      description: "Off-road vehicle decals by brand, model and year. White, chrome or hologram, five finishes, colour and logo changes. Supply in 1-4 business days.",
      heading: "Off-road vehicle decals",
      text: [
        "A side-by-side has many panels, curves and angles, so a decal set is laid out for one model rather than cut in a single shape for every machine. Start with the brand and the model: Can-Am, Polaris, Arctic Cat, CFMOTO, Yamaha or Kawasaki. Four-seat versions are listed separately, because their body differs from the short one.",
        "Next, pick a material. White is the plain base for the artwork. On chrome and hologram, everything shown in white is printed on a metallic surface and looks silver or shifts colour. The finish is a separate choice: gloss, matte, or glitter in colour, gold or silver.",
        "Want red where the design is blue, or a name, a number and your club's logo? Write it on the set's page, in the colour change and logo fields. When you place the order, attach at least 2 photos of your vehicle from different angles, so we can see how it looks today. If accessories on it change the shape of the plastics, mention them in the notes.",
        "You can collect the set, have it shipped, come to our shop for installation, or have an installer visit you. Supply takes 1-4 business days, not counting Fridays, Saturdays, holidays or shipping time. Cannot find your model, or there is no ready set for it yet? Send us its name on WhatsApp and we will design for it.",
      ],
      faq: [
        ["Will the graphics match the body panels exactly?", "Small differences in size are possible between vehicles and model years. Some sets need light trimming on the vehicle during installation, and because of the angles and curves there may be spots where pieces do not join perfectly. That is a normal part of fitting graphics."],
        ["What does the warranty cover after trail riding?", "The warranty lasts 12 months and covers colour fading and material defects only. It does not apply to physical damage, unusual terrain conditions, high-pressure washing, chemicals or extreme sun, nor to installation by an outside party."],
        ["Can I cancel or change after paying a deposit?", "No. After full payment or a deposit the order cannot be cancelled or changed. The deposit is not refunded and stays valid for 3 months. Any balance due at installation is paid in full once the work on site is finished."],
        ["Is shipping time part of the supply days?", "No. The 1-4 business days are the supply time, without Fridays, Saturdays and holidays, while shipping depends on the courier alone. If you have an off-road trip on a set date, order with time to spare."],
      ],
    },
  },
  atv: {
    he: {
      title: "איך מזמינים מדבקות לטרקטורון",
      description: "מדבקות לטרקטורון של ימאהה, קאן-אם, פולריס, סוזוקי ועוד. סט מדבקות לפי דגם, בלבן, כרום או הולוגרמה, עם שינוי צבעים, שם ומספר.",
      heading: "מדבקות לטרקטורון",
      text: [
        "מדבקות לטרקטורון הן הדרך לחדש פלסטיקה דהויה או שרוטה, או לתת לכלי חדש מראה משלו, בלי לצבוע. כל סט מדבקות מעוצב לדגם מסוים, לכן הצעד הראשון הוא לבחור יצרן ודגם. ברשימה נמצאים דגמי ספורט כמו Yamaha YFZ 450R ו-Raptor 700, דגמי עבודה וטיולים כמו Outlander ו-Sportsman, וגם TGB, Access, קימקו וסוזוקי.",
        "שלושה חומרים עומדים לבחירה. לבן נותן את הצבעים כמו בעיצוב. כרום והולוגרמה הופכים את האזורים הלבנים למתכתיים, כך שאותו עיצוב נראה אחרת לגמרי. מעל זה בוחרים אחד מחמישה גימורים: מבריק, מאט, נצנצים צבעוני, נצנצים זהב או נצנצים כסף. את הנצנצים לא רואים בתצוגה שעל המסך, רק על החומר עצמו.",
        "כדי להזמין, נכנסים לסט, בוחרים חומר וגימור, מוסיפים שינוי צבעים, שם או מספר, ומוסיפים לסל. בקופה ממלאים פרטים, בוחרים איך לקבל את ההזמנה ומעלים לפחות 2 תמונות של הטרקטורון. אפשר לצלם ישר מהטלפון, למשל מלפנים ומהצד.",
        "אפשרויות הקבלה: איסוף עצמי, משלוח, התקנה בבית העסק או מתקין שמגיע אליכם. האספקה אורכת 1-4 ימי עסקים, בלי זמן המשלוח. אם הדגם שלכם עוד בלי סט מוכן, כתבו לנו בוואטסאפ ונעצב אחד לפי הכלי.",
        "טיפ קטן לפני ההזמנה: שטפו ויבשו את הטרקטורון וצלמו אותו באור יום. כך רואים בתמונות את הצבע האמיתי של הפלסטיקה, ואפשר להתאים אליו את הגוונים בעיצוב. אם החלפתם כנף או כיסוי בחלק שאינו מקורי, ספרו לנו בהערות להזמנה.",
      ],
      faq: [
        ["הצבעים בתצוגה זהים למה שאקבל?", "התצוגה להמחשה בלבד. אנחנו מתאמצים להתאים בין צבעי ההדפסה לצבעים שעל המסך, אבל מסכים שונים מציגים גוונים אחרת, ולכן ייתכנו הבדלים בגוון ובמראה."],
        ["יש אחריות על מדבקות לטרקטורון?", "כן, 12 חודשים על דהייה ופגמים בחומר. שריטות מענפים או אבנים, לחץ מים גבוה, כימיקלים ושמש קיצונית אינם מכוסים. האחריות לא כוללת הדבקה מחדש, ולא חלה כשההתקנה נעשתה אצל אחרים."],
        ["תוך כמה זמן הסט מוכן?", "1-4 ימי עסקים. ימי שישי, שבת וחגים לא נספרים, וגם לא זמן המשלוח, שתלוי בחברת השליחויות בלבד."],
        ["מה קורה עם אזורים לבנים בסט כרום?", "הם מודפסים על החומר המתכתי ולכן נראים ככרום או ככסף, ולא בלבן. זו תכונה של החומר ולא סטייה מהעיצוב. אם חשוב לכם לבן רגיל, בחרו בחומר הלבן."],
      ],
    },
    en: {
      title: "How to order ATV decals",
      description: "ATV decals for Yamaha, Can-Am, Polaris, Suzuki and more. A decal set for your model in white, chrome or hologram, with colour, name and number changes.",
      heading: "ATV decals",
      text: [
        "ATV decals are a way to refresh faded or scratched plastics, or to give a new quad a look of its own, without paint. Each decal set is designed for a particular model, so the first step is choosing the brand and model. The list runs from sport quads such as the Yamaha YFZ 450R and Raptor 700, through the Outlander and Sportsman, to TGB, Access, Kymco and Suzuki.",
        "There are three materials to choose from. White shows the colours as designed. Chrome and hologram turn the white areas metallic, so the same artwork reads quite differently. On top of that you pick one of five finishes: gloss, matte, colour glitter, gold glitter or silver glitter. Glitter does not show in the on-screen preview, only on the material itself.",
        "To order, open a set, choose material and finish, add any colour change, name or number, and put it in the cart. At checkout, fill in your details, choose how to receive the order and upload at least 2 photos of the quad. Phone photos are fine, for example one from the front and one from the side.",
        "You can collect the order, have it shipped, book installation at our shop or have an installer come to you. Supply takes 1-4 business days plus shipping time. If your model has no ready set yet, message us on WhatsApp and we will design one around your quad.",
      ],
      faq: [
        ["Are the colours on screen what I will get?", "The preview is an illustration. We work to match printed colours to the ones on screen, but screens show shades differently, so tone and appearance may vary."],
        ["Is there a warranty on ATV decals?", "Yes, 12 months against fading and material defects. Scratches from branches or stones, high-pressure water, chemicals and extreme sun are not covered. The warranty does not include re-application and does not apply when someone else fitted the set."],
        ["How soon is a set ready?", "In 1-4 business days. Fridays, Saturdays and holidays are not counted, and neither is shipping time, which depends on the courier alone."],
        ["What happens to white areas on a chrome set?", "They are printed on the metallic material, so they look chrome or silver rather than white. That is how the material behaves, not a change to the design. If you need true white, choose the white material."],
      ],
    },
  },
  "electric-atvs": {
    he: {
      title: "סט מדבקות לטרקטורון חשמלי: מה בוחרים",
      description: "מדבקות לטרקטורון חשמלי של Tom Ride, Kidow ו-Tiger. סט מדבקות עם שינוי צבעים ולוגו, בלבן, כרום או הולוגרמה, ואספקה תוך 1-4 ימי עסקים.",
      heading: "מדבקות לטרקטורון חשמלי",
      text: [
        "סט מדבקות לטרקטורון חשמלי משנה את הצבעים שלו והופך אותו לכלי שקל לזהות. יש כאן דגמי Tom Ride מסדרת TR, מ-TR-240 ועד TR-500, ודגמי Kidow ו-Tiger. כל דגם מופיע בעמוד משלו, כדי שהגרפיקה תעוצב לפי הגוף שלו.",
        "אם הרוכבים בבית הם יותר מאחד, שם או מספר על כל כלי עוזרים להבדיל ביניהם. את הבקשה כותבים בשדה הלוגו, השם או המספר, ובשדה שינוי הצבעים מציינים אילו גוונים להחליף. אפשר גם לשלוח לוגו משלכם.",
        "החומרים הם לבן, כרום והולוגרמה, והגימורים מבריק, מאט ושלושה סוגי נצנצים: צבעוני, זהב וכסף. בהולוגרמה החלקים הלבנים בעיצוב מקבלים ברק מתכתי, ולמי שמעדיף משהו רגוע יש לבן עם גימור מאט.",
        "להזמנה צריך 2 תמונות לפחות של הטרקטורון, מזוויות שונות. זה חשוב במיוחד בכלים האלה, שיש להם גרסאות דומות בשם ושונות בצורה. את הסט אוספים, מקבלים במשלוח או מתקינים אצלנו, ואפשר לבקש מתקין עד הבית. זמן האספקה 1-4 ימי עסקים, ללא זמן משלוח. לפני ששולחים, כדאי לוודא ששם הדגם שבחרתם זהה לזה שרשום על הכלי או בחשבונית.",
        "אין לכם עדיין סט מוכן לדגם? עמוד הדגם מאפשר לבקש עיצוב בהודעת וואטסאפ. כתבו מה תרצו לראות על הכלי, למשל צבע אהוב, מספר או שם, וצרפו את התמונות. כשמזמינים לשני ילדים, אפשר לבקש לכל טרקטורון צבע אחר באותה הזמנה, כדי שלא יתבלבלו בחצר.",
      ],
      faq: [
        ["לא בטוחים איזה דגם יש לנו. מה עושים?", "שלחו לנו בוואטסאפ תמונות של הטרקטורון מקדימה, מהצד ומאחור. נזהה את הדגם לפני שמעצבים. ייתכנו הבדלים קטנים במידות גם בין שנות ייצור של אותו דגם."],
        ["ההתקנה אצלכם משנה את האחריות?", "כן. האחריות, 12 חודשים על דהיית צבעים ופגמים בחומר, אינה חלה על התקנה של גורם חיצוני. היא גם אינה מכסה מכות, נפילות, כימיקלים או שטיפה בלחץ גבוה."],
        ["אפשר להוסיף נצנצים ולראות איך זה ייראה?", "אפשר להזמין נצנצים, אבל ההדמיה הממוחשבת לא מציגה אותם, וכך גם גימורים מיוחדים ושכבות הגנה. את האפקט רואים רק על החומר המודפס."],
        ["מתי משלמים, ומה לגבי ביטול?", "אחרי ששולמה מקדמה או התשלום המלא, ההזמנה סופית: אין ביטול ואין שינויים, והמקדמה לא מוחזרת. לכן כדאי לסגור צבעים, שם ומספר לפני התשלום."],
      ],
    },
    en: {
      title: "A decal set for an electric ATV: the choices",
      description: "Electric ATV decals for Tom Ride, Kidow and Tiger. A decal set with colour and logo changes in white, chrome or hologram, supplied in 1-4 business days.",
      heading: "Electric ATV decals",
      text: [
        "A decal set changes the colours of an electric quad and makes yours easy to recognise. You will find the Tom Ride TR range here, from the TR-240 to the TR-500, along with Kidow and Tiger models. Each one has its own page, so the graphics are drawn for its body.",
        "If more than one rider lives at home, a name or number on each quad tells them apart. Write the request in the logo, name or number field, and use the colour change field to say which shades to swap. You can send your own logo too.",
        "The materials are white, chrome and hologram, and the finishes are gloss, matte and three kinds of glitter: colour, gold and silver. With hologram the white parts of the design get a metallic shine, and for something calmer there is white with a matte finish.",
        "We need at least 2 photos of the quad from different angles. That matters with these machines, where versions share similar names and differ in shape. Collect the set, have it shipped or fitted at our shop, or ask for an installer at your door. Supply takes 1-4 business days without shipping time. Before sending, check that the model you chose matches the name on the quad or on the invoice.",
      ],
      faq: [
        ["We are not sure which model we have. What now?", "Send us photos of the quad from the front, side and back on WhatsApp and we will identify it before designing. Sizes can differ slightly even between production years of one model."],
        ["Does installing with you matter for the warranty?", "Yes. The 12-month warranty against colour fading and material defects does not apply to fitting done by an outside party. It also leaves out knocks, falls, chemicals and high-pressure washing."],
        ["Can I add glitter and see how it looks first?", "You can order glitter, but a computer preview cannot show it, and the same goes for special finishes and protective layers. The effect appears only on the printed material."],
        ["When do I pay, and can I cancel?", "Once a deposit or full payment is made the order is final: no cancellation, no changes, and the deposit is not returned. Settle colours, name and number before you pay."],
      ],
    },
  },
  motorcycles: {
    he: {
      title: "מדבקות לאופנוע: ספורט, נייקד ושטח",
      description: "מדבקות לאופנוע לפי דגם: קוואסאקי, ימאהה, KTM, הונדה, BMW ועוד. סט מדבקות שמשנה את המראה בלי צבע, בלבן, כרום או הולוגרמה, בחמישה גימורים.",
      heading: "מדבקות לאופנוע",
      text: [
        "סט מדבקות משנה את המראה של אופנוע בלי פחחות ובלי צבע. העבודה מתחילה מהדגם, כי הפיירינג של אופנוע ספורט, המיכל של נייקד והפלסטיקה של אופנוע שטח בנויים אחרת לגמרי. אפשר לבחור בין דגמי ZX ו-Z של קוואסאקי, סדרות R ו-MT של ימאהה, KTM, הונדה, סוזוקי, BMW, TM, Talaria ו-Can-Am Ryker.",
        "בסינון הקטגוריה אפשר להפריד בין סגנונות, למשל תואם מקור, קרבון או סט חלקי. אם יש לכם צבע מפעל מסוים, אפשר לבקש להתאים אליו את העיצוב בשדה שינוי הצבעים, ולהוסיף מספר מירוץ, שם או לוגו.",
        "את החומר בוחרים מבין לבן, כרום והולוגרמה. בכרום ובהולוגרמה האזורים הלבנים נראים מתכתיים, ובאופנוע כהה זה יוצר ניגוד בולט. הגימור יכול להיות מבריק, מאט או נצנצים בצבע, בזהב או בכסף.",
        "בקופה מצרפים לפחות 2 תמונות של האופנוע, ומומלץ צד ימין וצד שמאל. אפשר לאסוף, לקבל במשלוח, להגיע להתקנה בבית העסק או להזמין מתקין אליכם. האספקה תוך 1-4 ימי עסקים, לא כולל זמן משלוח. יש לכם אופנוע של Husqvarna, GasGas, Husaberg, Sherco, Beta, YCF או Surron? כתבו לנו את הדגם ונעצב עבורו.",
        "אם האופנוע משמש אתכם ליום-יום, חשבו מתי נוח להשאיר אותו להתקנה, או בקשו מתקין אליכם. שמרו את מספר ההזמנה שמופיע באישור: בעזרתו קל לדבר איתנו על מועד, על הצבעים שביקשתם או על שאלה שעולה אחרי שהסט הגיע.",
      ],
      faq: [
        ["האם המדבקות מתאימות לכל שנת ייצור?", "לא תמיד. בין שנות ייצור של אותו אופנוע ייתכנו שינויים בפלסטיקה, ולכן ציינו את השנה בהזמנה וצרפו תמונות עדכניות. גם אז ייתכנו חיתוכים קלים בזמן ההדבקה."],
        ["אפשר להדביק לבד ולשמור על האחריות?", "אפשר להדביק לבד, אבל האחריות אינה חלה על התקנה שלא נעשתה אצלנו. כשההתקנה שלנו, היא ניתנת ל-12 חודשים על דהייה ופגמים בחומר."],
        ["איך נראים שחור וכסף בסט הולוגרמה?", "רק מה שלבן בהדמיה מודפס כמתכת הולוגרפית ומשנה גוון לפי האור. צבעים אחרים בעיצוב נשארים כצבעים. מסך לא יכול להראות את התזוזה הזו, כך שההדמיה היא קירוב."],
        ["שילמתי מקדמה והתחרטתי. אפשר להחזיר?", "המקדמה אינה ניתנת להחזר ולא ניתן לבטל את ההזמנה. היא נשארת בתוקף 3 חודשים בלבד, כך שאם ההתקנה מתעכבת, תאמו מועד בתוך התקופה הזו."],
      ],
    },
    en: {
      title: "Motorcycle decals: sport, naked and dirt bikes",
      description: "Motorcycle decals by model: Kawasaki, Yamaha, KTM, Honda, BMW and more. A decal set that changes the look without paint, in white, chrome or hologram.",
      heading: "Motorcycle decals",
      text: [
        "A decal set changes how a motorcycle looks with no bodywork and no paint. The work starts from the model, because a sport bike's fairing, a naked bike's tank and a dirt bike's plastics are shaped very differently. Choose from the Kawasaki ZX and Z bikes, the Yamaha R and MT lines, KTM, Honda, Suzuki, BMW, TM, Talaria and the Can-Am Ryker.",
        "The category filter separates styles, such as OEM style, carbon or partial set. If you want to stay close to a factory colour, ask for it in the colour change field, and add a race number, a name or a logo.",
        "Pick white, chrome or hologram as the material. On chrome and hologram the white areas look metallic, which stands out sharply on a dark bike. The finish can be gloss, matte, or glitter in colour, gold or silver.",
        "At checkout attach at least 2 photos of the bike; the right and left sides work well. Collect the set, have it shipped, bring the bike to our shop for fitting or book an installer to come to you. Supply is within 1-4 business days, not including shipping. Riding a Husqvarna, GasGas, Husaberg, Sherco, Beta, YCF or Surron? Tell us the model and we will design for it.",
      ],
      faq: [
        ["Do the decals fit every model year?", "Not always. Plastics can change between years of the same bike, so state the year in your order and attach current photos. Even then, light trimming may be needed while applying."],
        ["Can I apply them myself and keep the warranty?", "You can apply them yourself, but the warranty does not cover installation done elsewhere. When we fit the set, it runs for 12 months against fading and material defects."],
        ["How do black and silver look on a hologram set?", "Only what is white in the preview is printed as holographic metal that shifts with the light. Other colours stay colours. A screen cannot show that movement, so treat the preview as an approximation."],
        ["I paid a deposit and changed my mind. Refund?", "The deposit is non-refundable and the order cannot be cancelled. It stays valid for 3 months only, so if fitting is delayed, arrange a date within that period."],
      ],
    },
  },
  "jet-skis": {
    he: {
      title: "מדבקות לאופנוע ים שמתאימות לדגם",
      description: "מדבקות לאופנוע ים של Sea-Doo, ימאהה וקוואסאקי. סט מדבקות לפי דגם ושנה, בלבן, כרום או הולוגרמה, עם שינוי צבעים ולוגו, ואפשרות להתקנה.",
      heading: "מדבקות לאופנוע ים",
      text: [
        "מדבקות לאופנוע ים מחדשות גוף שספג שמש ומים, ומאפשרות לשנות צבע בלי לצבוע. הגוף של כל דגם שונה, ולכן בוחרים את הסט לפי יצרן, דגם ושנה: Sea-Doo Spark, RXP, RXT/GTX ו-GTI/GTR, ימאהה FX, VX, GP ו-SuperJet, וגם קוואסאקי Ultra. כשטווחי השנים ידועים, הם מופיעים בעמוד הדגם.",
        "חומרי הבסיס הם לבן, כרום והולוגרמה. על המים ההולוגרמה והכרום בולטים במיוחד, כי החלקים הלבנים בעיצוב מקבלים מראה מתכתי. מי שמעדיף משהו שקט יותר בוחר לבן בגימור מאט. אפשר גם גימור מבריק, או נצנצים בצבע, בזהב או בכסף.",
        "בעמוד הסט כותבים אילו צבעים להחליף ואיזה שם, מספר או לוגו להוסיף. בהזמנה מעלים לפחות 2 תמונות של אופנוע הים מזוויות שונות. צלמו את שני הצדדים, ואם יש על הגוף מדבקות ישנות או תיקונים, שיראו גם אותם.",
        "לקבלת ההזמנה יש ארבע אפשרויות: איסוף, משלוח, התקנה בבית העסק ומתקין שמגיע אליכם. האספקה 1-4 ימי עסקים, לא כולל זמן משלוח. מחפשים גם שטיחים לאופנוע הים? הם מופיעים בקטגוריית השטיחים.",
        "כדאי להזמין לפני תחילת העונה, כדי שיהיה זמן להדביק בנחת. התקינו על גוף נקי ויבש, ואם אתם לא בטוחים בעצמכם, בקשו התקנה. אופנוע ים שמאוחסן בחוץ סופג הרבה שמש, ולכן כיסוי בזמן החניה עוזר לשמור על המראה של הסט. מי שיש לו שני כלים יכול לבקש להם עיצוב בצבעים תואמים ולציין זאת בהערות.",
      ],
      faq: [
        ["האחריות מכסה שטיפה אחרי הים?", "האחריות, ל-12 חודשים על דהיית צבעים ופגמים בחומר, אינה חלה על נזק משטיפה בלחץ גבוה או מחומרים כימיים, וגם לא על שמש קיצונית ופגיעות. שטפו בזרם עדין והימנעו מחומרי ניקוי חזקים."],
        ["יש סטים לשנים ישנות?", "חלק מהדגמים, כמו RXT/GTX ו-GTI/GTR, מופיעים עם טווחי שנים משנות האלפיים. בין שנים ייתכנו הבדלים קטנים במידות, ולכן ציינו את השנה המדויקת כשאתם מזמינים."],
        ["אפשר להתקין אצל מי שמטפל לי בכלי?", "אפשר, אבל אז האחריות לא חלה. בנוסף, בהתקנה נדרשים לפעמים חיתוכים קלים על הגוף עצמו, וייתכנו מקומות בקימורים שבהם הגרפיקה לא נסגרת במאה אחוז."],
        ["איך ייראה סט בכרום על המים?", "כל מה שלבן בהדמיה מודפס על חומר מתכתי, ולכן ייראה כסוף ומבריק ולא לבן. זו תכונה של החומר ולא שינוי בעיצוב. נצנצים ושכבות הגנה נוספות אפשר לראות רק על ההדפסה עצמה, לא בהדמיה."],
      ],
    },
    en: {
      title: "Jet ski decals made to suit the model",
      description: "Jet ski decals for Sea-Doo, Yamaha and Kawasaki. A decal set by model and year in white, chrome or hologram, with colour and logo changes and fitting.",
      heading: "Jet ski decals",
      text: [
        "Jet ski decals renew a hull that has taken sun and water, and let you change its colour without paint. Every model has a different body, so you choose a set by brand, model and year: Sea-Doo Spark, RXP, RXT/GTX and GTI/GTR, Yamaha FX, VX, GP and SuperJet, and the Kawasaki Ultra. Where year ranges are known, the model page lists them.",
        "The base materials are white, chrome and hologram. Hologram and chrome stand out especially on the water, as the white parts of the design turn metallic. If you prefer something calmer, choose white with a matte finish. Gloss and colour, gold or silver glitter are available too.",
        "On the set's page, say which colours to swap and which name, number or logo to add. With the order, upload at least 2 photos of the jet ski from different angles. Shoot both sides, and let any old decals or repairs on the hull show.",
        "There are four ways to receive your order: pickup, shipping, installation at our shop, or an installer who comes to you. Supply takes 1-4 business days, not including shipping time. Looking for jet ski mats as well? They are listed separately, in the mats category.",
      ],
      faq: [
        ["Does the warranty cover rinsing after the sea?", "The 12-month warranty against colour fading and material defects does not cover damage from high-pressure washing or chemicals, nor extreme sun or impacts. Rinse with a gentle stream and avoid strong cleaners."],
        ["Are there sets for older years?", "Some models, such as RXT/GTX and GTI/GTR, are listed with year ranges going back to the 2000s. Sizes can differ slightly between years, so state the exact year when ordering."],
        ["Can my own mechanic fit the set?", "Yes, but the warranty then does not apply. Fitting can also call for light trimming on the hull, and some curves may not close completely."],
        ["How will a chrome set look on the water?", "Everything white in the preview is printed on a metallic material, so it looks silver and shiny rather than white. That is how the material behaves, not a change to the design. Glitter and extra protective layers can only be seen on the print itself."],
      ],
    },
  },
};

/** 80-150 words under the kits of each model that has some. */
export const modelContent: Record<string, { he: string; en: string }> = {
  "maverick-x3": {
    he: "סט מדבקות ל-Maverick X3 מתחיל בבחירת עיצוב, וממשיך בהתאמה אישית: החלפת גוון, שם הנהג על הדלתות או לוגו של חבורת הרכיבה. מי שיש לו את הגרסה הארוכה ימצא עמוד נפרד לדגם 4 מושבים, כי אורך הגוף שונה. כל אחד משלושת החומרים, לבן, כרום והולוגרמה, זמין בחמישה גימורים. אחרי ההוספה לסל מעלים 2 תמונות של רכב השטח, למשל מלפנים ומהצד, ובוחרים בין איסוף, משלוח או התקנה. הסט מסופק תוך 1-4 ימי עסקים, וזמן המשלוח נוסף על כך. יש לכם כבר גג או אביזר אחר על הכלי? ציינו זאת בהערות להזמנה.",
    en: "A decal set for the Maverick X3 starts with picking a design and goes on to make it yours: a different shade, the driver's name on the doors or your riding group's logo. Owners of the long version will find a separate page for the 4-seat model, since the body length differs. White, chrome and hologram each come in all five finishes. After adding to the cart, upload 2 photos of the side-by-side, say from the front and from the side, and choose pickup, shipping or installation. The set is supplied within 1-4 business days, with shipping time on top. Already have a roof or another accessory on it? Mention that in the order notes.",
  },
  "rzr-pro": {
    he: "לרכב שטח מסוג Polaris RZR PRO אפשר לבחור סט מדבקות בסגנון רגיל או מיוחד, ולשנות בו את הצבעים לפי הטעם. לוחות הצד הגדולים נותנים מקום למספר, שם או לוגו, ואת הבקשה כותבים ישירות בעמוד הסט. בחומר הולוגרמה החלקים הלבנים בעיצוב משנים מראה לפי האור, ובלבן רגיל הצבעים נשארים כמו בהדמיה. אפשר להוסיף גימור מבריק, מאט או נצנצים. כדי שנתאים את העבודה לרכב שלכם, מצרפים להזמנה 2 תמונות לפחות. ההתקנה יכולה להיות בבית העסק או אצלכם, ומי שמעדיף יקבל את הסט במשלוח.",
    en: "For the Polaris RZR PRO you can choose a regular or a special-style decal set and change its colours to taste. The large side panels leave room for a number, a name or a logo, and you write the request straight on the set's page. With hologram, the white parts of the design change appearance with the light, while plain white keeps the colours as previewed. Add a gloss, matte or glitter finish. So that we can match the work to your vehicle, attach at least 2 photos to the order. Fitting can be at our shop or at your place, and if you prefer, the set can be shipped to you.",
  },
  "wildcat-xx": {
    he: "Arctic Cat Wildcat XX הוא רכב שטח עם קווים חדים, וסט מדבקות שנבנה לפיו עוקב אחרי הקווים האלה. אפשר לקחת את העיצוב כמו שהוא או לבקש גוונים אחרים, למשל להתאים לצבע השלדה. הוסיפו שם או מספר אם הכלי משתתף בטיולים בקבוצה. החומרים הם לבן, כרום או הולוגרמה, והגימור נבחר בנפרד מתוך חמישה. בגלל הזוויות ברכב, ייתכנו חיתוכים קלים בזמן ההדבקה. להזמנה מעלים 2 תמונות של ה-Wildcat מזוויות שונות, והאספקה אורכת 1-4 ימי עסקים בלי המשלוח. מלאו גם עיר וטלפון נכונים, כדי שנוכל לתאם אתכם.",
    en: "The Arctic Cat Wildcat XX is a side-by-side with sharp lines, and a decal set built for it follows them. Take the design as it is or ask for other shades, for instance to match the frame colour. Add a name or number if the machine joins group trips. Materials are white, chrome or hologram, and the finish is chosen separately from five. Because of the angles on this vehicle, light trimming may be needed during application. Upload 2 photos of your Wildcat from different angles with the order; supply takes 1-4 business days before shipping.",
  },
  "krx-1000": {
    he: "מחפשים מראה חדש ל-Kawasaki KRX 1000? בוחרים סט מדבקות, מציינים אילו צבעים להחליף, ומוסיפים לוגו או שם. הדלתות והמכסה נראים אחרת לגמרי בין גימור מאט לגימור מבריק, ולכן כדאי לחשוב על זה לפני ההזמנה. מי שרוצה ברק יכול לבחור נצנצים בזהב, בכסף או בצבע, ולזכור שהם לא מוצגים בתצוגה. אחרי שמעלים 2 תמונות של הרכב, בוחרים איסוף, משלוח, התקנה בבית העסק או מתקין עד אליכם. האספקה תוך 1-4 ימי עסקים, לא כולל זמן משלוח, והאחריות היא ל-12 חודשים על דהייה ופגמים בחומר.",
    en: "After a new look for your Kawasaki KRX 1000? Pick a decal set, say which colours you want swapped, and add a logo or a name. Doors and hood look quite different in matte than in gloss, so decide that before ordering. For sparkle, choose gold, silver or colour glitter, remembering that the preview does not show it. Once you have uploaded 2 photos of the vehicle, select pickup, shipping, installation at our shop or an installer at your door.",
  },
  "yfz-450r": {
    he: "ה-Yamaha YFZ 450R הוא טרקטורון ספורט, ויש לו כמה כיוונים אפשריים: סט מדבקות בסגנון מקורי, עיצוב רגיל וצבעוני, או סט חלקי שמוסיף צבע רק בכמה מקומות. כדי להתאים את הסט אליכם, כתבו איזה צבע להחליף ואיזה מספר להדפיס. בכרום ובהולוגרמה, השטחים הלבנים של העיצוב יוצאים מתכתיים. מצרפים להזמנה 2 תמונות של הטרקטורון, ועדיף שאחת מהן תראה את הכנפיים מלמעלה. האספקה 1-4 ימי עסקים, ואפשר לקבוע התקנה אצלנו או אצלכם. כשיש שנת ייצור ידועה לכלי שלכם, ציינו אותה בהערות. אפשר גם לאסוף אותו בעצמכם.",
    en: "The Yamaha YFZ 450R is a sport quad, and there are several ways to dress it: a decal set in factory style, a bright regular design, or a partial set that adds colour in just a few places. To make it yours, tell us which colour to change and which number to print. On chrome and hologram, the white surfaces of the design come out metallic. Attach 2 photos of the quad to the order, ideally one showing the fenders from above. Supply takes 1-4 business days, and fitting can be at our shop or at your home. If you know the model year of your machine, put it in the notes.",
  },
  "raptor-700": {
    he: "בעלי Yamaha Raptor 700 שרוצים להחליף את המראה יכולים להזמין סט מדבקות במקום לצבוע את הפלסטיקה. אפשר לבחור עיצוב רגיל או מיוחד, לבקש צבעים אחרים, ולשים שם או מספר בחזית. לגימור יש חמש אפשרויות, ממאט שקט ועד נצנצים כסף, והחומר לבן, כרום או הולוגרמה. ההזמנה נשלחת מהאתר עם 2 תמונות של הכלי מזוויות שונות. שריטות ופגיעות שיגיעו אחר כך בשטח אינן מכוסות באחריות, שניתנת על דהייה ופגמי חומר. זמן האספקה הוא 1-4 ימי עסקים, בתוספת משלוח אם בחרתם בו. אפשר גם לתאם התקנה.",
    en: "Yamaha Raptor 700 owners who want a change can order a decal set instead of painting the plastics. Choose a regular or special design, ask for different colours and put a name or number on the front. There are five finishes, from a quiet matte to silver glitter, on white, chrome or hologram. The order goes in through the site with 2 photos of your quad from different angles. Scratches and knocks picked up on the trail afterwards are outside the warranty, which covers fading and material defects. Supply time is 1-4 business days, plus shipping if you chose it.",
  },
  tr300: {
    he: "ה-Tom Ride TR-300 הוא טרקטורון חשמלי, וסט מדבקות הופך אותו לכלי שהילדים מזהים כשלהם. בקשו את הצבע האהוב, הוסיפו שם פרטי או מספר, ובחרו אם להדפיס על לבן, כרום או הולוגרמה. את הגימור בוחרים בין מבריק, מאט ונצנצים. לפני שמעצבים אנחנו רוצים לראות את הכלי, לכן ההזמנה כוללת 2 תמונות שלו לפחות. אפשר לאסוף את הסט, לקבל אותו בדואר שליחים או להזמין התקנה. האספקה תוך 1-4 ימי עסקים, לא כולל זמן המשלוח. שם הדגם מופיע בדרך כלל על הכלי או בחשבונית, וכדאי לבדוק אותו לפני הבחירה.",
    en: "The Tom Ride TR-300 is an electric quad, and a decal set turns it into one a child recognises as their own. Ask for a favourite colour, add a first name or number, and decide between printing on white, chrome or hologram. The finish can be gloss, matte or glitter. We want to see the quad before designing, so the order includes at least 2 photos of it. Collect the set, receive it by courier or book installation. Supply is within 1-4 business days, not including shipping time. The model name is usually on the quad or the invoice; check it before choosing.",
  },
  "zx-10": {
    he: "Kawasaki ZX-10 הוא אופנוע ספורט עם פיירינג גדול, כך שסט מדבקות משנה אותו מאוד. אפשר לבקש להחליף גוון בעיצוב שבחרתם ולהוסיף מספר מירוץ. מאט מקטין השתקפויות, מבריק מדגיש את הצבע, ונצנצים מוסיפים ברק שלא רואים בתצוגה. חומר כרום או הולוגרמה הופך את האזורים הלבנים למתכתיים. להזמנה מצרפים 2 תמונות של האופנוע, רצוי משני הצדדים. ציינו את שנת הייצור, כי הפלסטיקה יכולה להשתנות בין שנים. האספקה 1-4 ימי עסקים בלי משלוח. את הסט המוכן אפשר לאסוף, לקבל במשלוח או להתקין אצלנו.",
    en: "The Kawasaki ZX-10 is a sport bike with a large fairing, so a decal set changes it a great deal. Ask to swap a shade in the design you chose, and add a race number. Matte cuts reflections, gloss pushes the colour, and glitter adds a shine the preview cannot show. Chrome or hologram material turns the white areas metallic. Attach 2 photos of the bike to the order, preferably both sides. State the production year, as plastics can change from one year to another. Supply takes 1-4 business days before shipping.",
  },
  "mt-07": {
    he: "ב-Yamaha MT-07 רוב הגוף חשוף, ולכן סט מדבקות מתרכז במיכל, בכנף ובכיסויי הצד, וגם תוספת קטנה נראית היטב. בחרו עיצוב רגיל או מיוחד, החליפו צבעים כך שיתאימו לקסדה או לחישוקים, והוסיפו אות, שם או לוגו. החומרים הם לבן, כרום והולוגרמה, בחמישה גימורים. 2 תמונות של האופנוע מזוויות שונות עוזרות לנו לראות את הצבע הקיים. אפשר להתקין בבית העסק, להזמין מתקין אליכם, לאסוף או לקבל משלוח. האחריות, 12 חודשים על דהייה ופגמים בחומר, לא חלה על התקנה חיצונית. האספקה אורכת 1-4 ימי עסקים.",
    en: "Much of the Yamaha MT-07 is left bare, so a decal set concentrates on the tank, fender and side covers, and even a small addition shows well. Choose a regular or special design, change the colours to match your helmet or wheels, and add a letter, name or logo. Materials are white, chrome and hologram, in five finishes. Two photos of the bike from different angles help us see its current colour. Have it fitted at our shop, book an installer, collect it or get it shipped. The 12-month warranty on fading and material defects does not apply to outside installation.",
  },
  tmax: {
    he: "סט מדבקות ל-Yamaha TMAX מתאים למי שרוצה לשדרג קטנוע עירוני בלי להחליף פלסטיקה. אפשר לבקש קו עדין בגוון אחד, או שינוי בולט יותר, ולהוסיף את ראשי התיבות שלכם. על משטחי הצד הרחבים, ההבדל בין מאט למבריק מורגש מאוד. מי שאוהב מראה מתכתי יכול להדפיס על כרום או הולוגרמה. בקופה מעלים 2 תמונות של הקטנוע, ואם יש עליו שריטות, שיהיו בתמונה. זמן האספקה 1-4 ימי עסקים, לא כולל משלוח. אם אתם רוכבים כל יום, קבעו את ההתקנה למועד שנוח לכם להשאיר את הכלי.",
    en: "A decal set for the Yamaha TMAX suits anyone who wants to upgrade a city scooter without replacing plastics. Ask for a subtle line in one shade or a bolder change, and add your initials. On the wide side surfaces the difference between matte and gloss is very noticeable. If you like a metallic look, print on chrome or hologram. At checkout upload 2 photos of the scooter, and if it has scratches, let them show. Supply time is 1-4 business days, not including shipping. If you ride daily, arrange fitting for a time when you can leave the scooter with us.",
  },
  xmax: {
    he: "סט מדבקות ל-Yamaha XMAX יכול לרענן את הקטנוע אחרי כמה שנות שימוש, בלי לצבוע את הפלסטיקה. אפשר לשנות את הגוון, להוסיף לוגו של עסק אם הקטנוע משמש לעבודה, או מספר. החומר יכול להיות לבן, כרום או הולוגרמה, והגימור מבריק, מאט או נצנצים. לאחר ההוספה לסל מצרפים 2 תמונות ובוחרים דרך קבלה. ההדמיה להמחשה, וגוון ההדפסה עשוי להיראות מעט שונה מהמסך שלכם. האספקה אורכת 1-4 ימי עסקים. ניתן לבחור באיסוף עצמי, במשלוח, בהתקנה בבית העסק או במתקין שמגיע עד אליכם הביתה.",
    en: "A decal set can freshen up a Yamaha XMAX after some years of use, without painting the plastics. Change the shade, add a business logo if the scooter is used for work, or a number. The material can be white, chrome or hologram, and the finish gloss, matte or glitter. After adding it to the cart, attach 2 photos and choose how to receive it. The preview is an illustration, and the printed shade may look slightly different from your screen. Supply takes 1-4 business days.",
  },
  spark: {
    he: "סט מדבקות נותן לאופנוע ים Sea-Doo Spark אופי משלו. בחרו עיצוב רגיל או מיוחד, בקשו צבעים שיתאימו לחליפת הים או לסירה, והוסיפו שם לכלי. הולוגרמה בולטת במיוחד בשמש, כי היא משנה מראה לפי הזווית, ומאט נותן מראה רגוע יותר. כדי להזמין צריך 2 תמונות של ה-Spark משני צדדים. אפשר לקבל את הסט תוך 1-4 ימי עסקים, לא כולל משלוח, או לקבוע התקנה. לאחר הדבקה, הימנעו משטיפה בלחץ גבוה, שאינה מכוסה באחריות. אם יש לכם שני כלים, אפשר לבקש להם עיצוב תואם.",
    en: "A decal set gives the Sea-Doo Spark a character of its own. Choose a regular or special design, ask for colours that go with your wetsuit or boat, and give the craft a name. Hologram stands out especially in sunlight, shifting with the angle, while matte gives a calmer look. Ordering needs 2 photos of the Spark from two sides. Receive the set within 1-4 business days, shipping not included, or book fitting. Once it is applied, avoid high-pressure washing, which the warranty does not cover.",
  },
  vx: {
    he: "לאופנוע ים Yamaha VX משנים 2021 עד 2024 אפשר להזמין סט מדבקות, ולשנות את צבעיו לפי הטעם. בחרו את שנת הכלי בעמוד הסט לפני ההוספה לסל, כדי שנדע לאיזה גוף של אופנוע הים לעצב. שם, מספר או לוגו של מועדון נכתבים בשדה הייעודי. שלושה חומרים וחמישה גימורים זמינים, ובכרום ובהולוגרמה הלבן יוצא מתכתי. מעלים 2 תמונות של הכלי מזוויות שונות, ובוחרים איסוף, משלוח או התקנה. אספקה תוך 1-4 ימי עסקים, בלי זמן המשלוח. זמני המשלוח עצמם תלויים בחברת השליחויות בלבד ולא בנו.",
    en: "For the Yamaha VX from 2021 to 2024 you can order a decal set and change its colours to taste. Pick the year on the set's page before adding it to the cart, so we know which hull to design for. A name, a number or a club logo goes in the dedicated field. Three materials and five finishes are available, and on chrome and hologram white comes out metallic. Upload 2 photos of the craft from different angles, then choose pickup, shipping or installation. Supply in 1-4 business days, without shipping time.",
  },
};
