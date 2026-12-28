/* Mass & Grass · the shop's own list of pieces.
   Product id == image file (assets/<id>.webp, thumbnail assets/t-<id>.webp for paintings).
   The server's catalog (the admin's products, prices and hidden pieces) replaces this list when the page
   is served by the Worker; opened as plain files (previews) the site sells from this list. */
window.MG_DEFAULT = {
  prices: { painting: 12, postcard: 2, sticker: 1, pack: 3, calendar: 10, calendarPrint: 30, design: 6, book: 10 },
  products: [
    /* paintings */
    ['painting', 'hero', 'Gaza Coast', 'ساحل غزة'],
    ['painting', 'sparklers', 'Sparkler Night', 'ليلة الشماريخ'],
    ['painting', 'dovegirl', 'Dove Girl', 'فتاة الحمام'],
    ['painting', 'boattop', 'The Boat', 'القارب'],
    ['painting', 'guitar', 'Guitar Girl', 'فتاة الجيتار'],
    ['painting', 'pmoon', 'Moon Swing', 'أرجوحة القمر'],
    ['painting', 'house', 'Home', 'البيت'],
    ['painting', 'alley', 'The Alley', 'الزقاق'],
    ['painting', 'blueflowers', 'White Dove', 'الحمامة البيضاء'],
    ['painting', 'seafish', 'Sea Fish', 'سمك البحر'],
    ['painting', 'pcartgirl', 'Girl with Cart', 'فتاة والعربة'],
    ['painting', 'hill', 'Hill & Boat', 'التلة والقارب'],
    ['painting', 'pelephant', 'Elephant on a Bike', 'فيل على دراجة'],
    ['painting', 'waves', 'The Waves', 'الموج'],
    ['painting', 'deirbalah', 'Deir al-Balah', 'دير البلح'],
    ['painting', 'pflower', 'Big Flower', 'الزهرة الكبيرة'],
    ['painting', 'pmoonsleep', 'Moon Sleeper', 'نائمة على القمر'],
    ['painting', 'psea', 'Sea & Clouds', 'بحر وغيوم'],
    ['painting', 'bikeride', 'Bike Ride', 'مشوار بالدراجة'],
    ['painting', 'snowglobe', 'Snow Globe', 'كرة الثلج'],
    ['painting', 'boatman', 'The Boatman', 'الصياد'],
    /* postcards */
    ['postcard', 'hero', 'Gaza Coast', 'ساحل غزة'],
    ['postcard', 'blueflowers', 'White Dove', 'الحمامة البيضاء'],
    ['postcard', 'waves', 'The Waves', 'الموج'],
    ['postcard', 'boatman', 'The Boatman', 'الصياد'],
    ['postcard', 'house', 'Home', 'البيت'],
    ['postcard', 'dovegirl', 'Dove Girl', 'فتاة الحمام'],
    ['postcard', 'pcartgirl', 'Girl with Cart', 'فتاة والعربة'],
    ['postcard', 'pflower', 'Big Flower', 'الزهرة الكبيرة'],
    ['postcard', 'hill', 'Hill & Boat', 'التلة والقارب'],
    ['postcard', 'boattop', 'The Boat', 'القارب'],
    ['postcard', 'psea', 'Sea & Clouds', 'بحر وغيوم'],
    ['postcard', 'alley', 'The Alley', 'الزقاق'],
    ['postcard', 'sparklers', 'Sparkler Night', 'ليلة الشماريخ'],
    ['postcard', 'guitar', 'Guitar Girl', 'فتاة الجيتار'],
    ['postcard', 'pmoonsleep', 'Moon Sleeper', 'نائمة على القمر'],
    /* stickers: Farah's own sheet first (die-cut), then cuts from the paintings */
    ['sticker', 's-lemons', 'Lemons', 'ليمون', 'die'],
    ['sticker', 's-pomegranate', 'Pomegranate of Palestine', 'رمّان فلسطين', 'die'],
    ['sticker', 's-kaak', 'Jerusalem Ka’ak', 'كعك القدس', 'die'],
    ['sticker', 's-olives', 'Olives', 'زيتون', 'die'],
    ['sticker', 's-jaffa', 'Jaffa Orange', 'برتقال يافا', 'die'],
    ['sticker', 's-cactus', 'Cactus & Watermelon', 'صبر وبطيخ', 'die'],
    ['sticker', 's-jug', 'Clay Jug', 'إبريق الفخار', 'die'],
    ['sticker', 's-family', 'Roots', 'جذور', 'die'],
    ['sticker', 's-fishers', 'Gaza Fishers', 'صيادو غزة', 'die'],
    ['sticker', 's-coast', 'Gaza Coast', 'ساحل غزة', 'die'],
    ['sticker', 's-whale', 'Bike Ride', 'مشوار بالدراجة', 'die'],
    ['sticker', 'girl-bike', 'Elephant on a Bike', 'فيل على دراجة', 'die'],
    ['sticker', 'sparklers', 'Sparkler Night', 'ليلة الشماريخ', 'round'],
    ['sticker', 'pmoon', 'Moon Swing', 'أرجوحة القمر', 'round'],
    ['sticker', 'dovegirl', 'Dove Girl', 'فتاة الحمام', 'round'],
    ['sticker', 'guitar', 'Guitar Girl', 'فتاة الجيتار', 'rect'],
    ['sticker', 'house', 'Home', 'البيت', 'round'],
    ['sticker', 'boattop', 'The Boat', 'القارب', 'round'],
    ['sticker', 'seafish', 'Sea Fish', 'سمك البحر', 'rect'],
    ['sticker', 'waves', 'The Waves', 'الموج', 'rect'],
    ['sticker', 'psea', 'Sea & Clouds', 'بحر وغيوم', 'round'],
    ['sticker', 'blueflowers', 'White Dove', 'الحمامة البيضاء', 'rect'],
    ['sticker', 'pflower', 'Big Flower', 'الزهرة الكبيرة', 'round'],
    ['sticker', 'pmoonsleep', 'Moon Sleeper', 'نائمة على القمر', 'round']
  ].map(function (x) { return { kind: x[0], id: x[1], title_en: x[2], title_ar: x[3], extra: x[4] ? { shape: x[4] } : {} }; }),
  /* the book (kind 'book', one PDF at prices.book). Its pages come from the admin's Book panel (the server's catalog carries them);
     without the server the reader reads assets/book/book.json, whose eight pages are TEMPORARY placeholders */
  book: {
    id: 'zero-waste', title: ['Zero Waste & Our Palestinian Ancestors', 'صفر نفايات وأجدادنا الفلسطينيون'],
    credit: ['Text: Najla Abdellatif, drawings: Farah Al-Helou', 'النص: نجلاء عبد اللطيف، الرسوم: فرح الحلو'],
    cover: 'assets/book/pg-01.webp', page: 'book.html', manifest: 'assets/book/book.json', pages: 112, year: 2026
  },
  /* the 2027 calendar, "Things kept in bottles": the cover and all twelve months (assets c27-MM*, rendered from the owner's calendar artifact) */
  calendar: {
    id: 'calendar-2027', title: ['Things kept in bottles, 2027', 'أشياء نحفظها في قوارير، 2027'], short: ['Things kept in bottles', 'أشياء نحفظها في قوارير'], cover: 'assets/t-v2-00.webp', page: 'calendar.html', mock: 'assets/olt-cal.webp', gallery: ['assets/olc-cal-a.webp', 'assets/olc-cal-b.webp'], pg: 'assets/v2-', size: ['A5 (14.8 × 21 cm), portrait', 'A5 (14.8 × 21 سم)، طولي'],
    spec: [[['Pages', 'الصفحات'], ['The cover and twelve months', 'الغلاف واثنا عشر شهرًا']], [['Weeks', 'الأسبوع'], ['Start on Saturday', 'يبدأ يوم السبت']], [['Printed on', 'الطباعة على'], ['300 gsm matte card, recycled', 'كرتون مطفأ 300 غرام، معاد تدويره']]],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    monthsAr: ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'],
    pages: [
      { k: 'c27-00', m: 0, n: ['The cover', 'الغلاف'], s: ['2027', '2027'], q: ['Things kept in bottles, watercolours by Farah Al-Helou.', 'أشياء نحفظها في قوارير، ألوان مائية لفرح الحلو.'],
        d: ['A heart kept in a bottle, flowers growing from it, and someone sitting on the cork to keep watch.', 'قلب محفوظ في قارورة تنبت منه الأزهار، وعلى الفلّينة من يجلس ليحرسه.'] },
      { k: 'c27-01', m: 1, n: ['January', 'كانون الثاني'], s: ['Winter 2027', 'شتاء 2027'], q: ['Some lights are only found by those who reach.', 'بعض الأضواء لا يجدها إلا من يمدّ يده إليها.'],
        d: ['A girl in a red coat reaches up to a single star inside a bottle full of night.', 'فتاة بمعطف أحمر تمدّ يدها إلى نجمة واحدة داخل قارورة من ليل.'] },
      { k: 'c27-02', m: 2, n: ['February', 'شباط'], s: ['Winter 2027', 'شتاء 2027'], q: ['Everything that grows begins somewhere unseen.', 'كل ما ينمو يبدأ في مكانٍ لا يُرى.'],
        d: ['A heart made of roots in a round bottle, and a small tree in blossom growing out of it.', 'قلب من جذور في قارورة مستديرة، تنبت منه شجرة صغيرة مزهرة.'] },
      { k: 'c27-03', m: 3, n: ['March', 'آذار'], s: ['Spring 2027', 'ربيع 2027'], q: ['Slowness is also a way of arriving.', 'البطء أيضًا طريقة للوصول.'],
        d: ['A snail with a spiral shell carries a single red flower up through a green bottle.', 'حلزون بصدفة لولبية يحمل زهرة حمراء واحدة في قارورة خضراء.'] },
      { k: 'c27-04', m: 4, n: ['April', 'نيسان'], s: ['Spring 2027', 'ربيع 2027'], q: ['What we tend in silence learns to bloom.', 'ما نرعاه بصمت يتعلّم أن يزهر.'],
        d: ['A small garden of spring flowers kept in a bottle, with a paper tag tied to its neck.', 'حديقة صغيرة من أزهار الربيع في قارورة، وعلى عنقها بطاقة ورقية.'] },
      { k: 'c27-05', m: 5, n: ['May', 'أيار'], s: ['Spring 2027', 'ربيع 2027'], q: ['We carry whole worlds no one else can see.', 'نحمل عوالم كاملة لا يراها أحد سوانا.'],
        d: ['A girl sits on a small green planet inside a bottle of night, with the stars only she can see.', 'فتاة تجلس على كوكب أخضر صغير داخل قارورة من ليل، ومعها نجوم لا يراها سواها.'] },
      { k: 'c27-06', m: 6, n: ['June', 'حزيران'], s: ['Summer 2027', 'صيف 2027'], q: ['Keep a little light for the days that forget.', 'احتفظوا بقليل من الضوء للأيام التي تنسى.'],
        d: ['A smiling sun kept in a yellow bottle, its light spilling over the paper.', 'شمس مبتسمة محفوظة في قارورة صفراء، ينسكب ضوؤها على الورق.'] },
      { k: 'c27-07', m: 7, n: ['July', 'تموز'], s: ['Summer 2027', 'صيف 2027'], q: ['Home is not a place, it is what we carry.', 'البيت ليس مكانًا، بل ما نحمله معنا.'],
        d: ['A whale swims inside the bottle with a small town of houses on its back.', 'حوت يسبح داخل القارورة وعلى ظهره بلدة صغيرة من البيوت.'] },
      { k: 'c27-08', m: 8, n: ['August', 'آب'], s: ['Summer 2027', 'صيف 2027'], q: ['To leave is also to believe in somewhere.', 'أن نرحل يعني أيضًا أن نؤمن بمكانٍ ما.'],
        d: ['A ship on a small sea inside the bottle, and a tree growing out of its neck toward a bird that has just left.', 'سفينة على بحر صغير داخل القارورة، وشجرة تنمو من عنقها نحو طائر غادر للتوّ.'] },
      { k: 'c27-09', m: 9, n: ['September', 'أيلول'], s: ['Autumn 2027', 'خريف 2027'], q: ['Even the sun bows; looking up is a choice.', 'حتى الشمس تنحني، والنظر إلى الأعلى اختيار.'],
        d: ['A sunflower hangs upside down from the cork; a boy with his school bag stands below and looks up at it.', 'زهرة شمس معلّقة بالمقلوب من الفلّينة، وتحتها ولد بحقيبته المدرسية ينظر إليها.'] },
      { k: 'c27-10', m: 10, n: ['October', 'تشرين الأول'], s: ['Autumn 2027', 'خريف 2027'], q: ['Some words are kept, not sent.', 'بعض الكلمات تُحفظ ولا تُرسل.'],
        d: ['A letter sealed in a bottle among autumn leaves, never posted.', 'رسالة مختومة في قارورة بين أوراق الخريف، لم تُرسل قط.'] },
      { k: 'c27-11', m: 11, n: ['November', 'تشرين الثاني'], s: ['Autumn 2027', 'خريف 2027'], q: ['Rest is not stopping, it is gathering.', 'الراحة ليست توقفًا، بل جمعٌ للقوة.'],
        d: ['A girl curled up inside a sea shell in a round green bottle, resting.', 'فتاة تستريح متكوّرة داخل صدفة بحرية في قارورة خضراء مستديرة.'] },
      { k: 'c27-12', m: 12, n: ['December', 'كانون الأول'], s: ['Winter 2027', 'شتاء 2027'], q: ['Every road we take is a way back to ourselves.', 'كل طريق نسلكه طريقُ عودةٍ إلى أنفسنا.'],
        d: ['A heart-shaped sun over a small house, and a yellow road that winds back to it through green hills.', 'شمس على شكل قلب فوق بيت صغير، وطريق أصفر يعود إليه بين التلال الخضراء.'] }
    ]
  },
  /* an earlier calendar set for 2027: Farah's 2026 calendar "Palestine, a journey through time and space" (old houses and
     their details in watercolour), its dates, holidays and year redrawn for 2027 by tools/redate_2026.py (assets ps-MM, pd-MM) */
  palestine: {
    id: 'palestine-2027', title: ['Palestine, a journey through time and space, 2027', 'فلسطين، رحلة عبر الزمان والمكان، 2027'],
    short: ['Palestine, a journey through time and space', 'فلسطين، رحلة عبر الزمان والمكان'], img: 'assets/t-ps-00.webp', cover: 'assets/t-ps-00.webp', page: 'palestine.html', first: 2026, mock: 'assets/olt-ps.webp', gallery: ['assets/olc-ps-a.webp', 'assets/olc-ps-b.webp'], pg: 'assets/ps-', pgIn: 'assets/ps-in.webp', size: ['A5 (14.8 × 21 cm), portrait', 'A5 (14.8 × 21 سم)، طولي'],
    spec: [[['Pages', 'الصفحات'], ['The cover, an opening page and twelve months', 'الغلاف وصفحة افتتاحية واثنا عشر شهرًا']], [['Weeks', 'الأسبوع'], ['Start on Monday', 'يبدأ يوم الاثنين']], [['Holidays', 'المناسبات'], ['Marked on their days', 'معلَّمة في أيامها']], [['Printed on', 'الطباعة على'], ['300 gsm matte card', 'كرتون مطفأ 300 غرام']]],
    pages: [
      { k: 'ps-00', m: 0, n: ['The cover', 'الغلاف'], q: ['Palestine, a journey through time and space.', 'فلسطين، رحلة عبر الزمان والمكان.'], d: ['A clay jug on a tiled plate, and the calendar\'s name.', 'جرّة فخار على صحن من البلاط، واسم التقويم.'] },
      { k: 'ps-01', m: 1, n: ["Taboon", "الطابون"], q: ["Taboon", "الطابون"], d: ["Hand-sculpted from golden clay and ancient grit, the taboon is a thermal masterpiece: a living monument where the earth's warmth meets the scent of belonging.", "الطابون مصنوع باليد من الطين الذهبي والحصى القديم، تحفة تحفظ الحرارة: نصب حيّ يلتقي فيه دفء الأرض برائحة الانتماء."] },
      { k: 'ps-02', m: 2, n: ["The Sabat's passage", "ممرّ الساباط"], q: ["The Sabat's passage", "ممرّ الساباط"], d: ["The sabat is the architecture of intimacy: a stone embrace that weaves private lives into the fabric of the public street.", "الساباط عمارة الألفة: عناق من حجر ينسج الحياة الخاصة في نسيج الشارع."] },
      { k: 'ps-03', m: 3, n: ["The balcony's embrace (al-Shurfa)", "الشرفة"], q: ["The balcony's embrace (al-Shurfa)", "الشرفة"], d: ["A suspended sanctuary where stories unfold under the open sky, breathing in the view, embracing the moment.", "ملاذ معلّق تتفتح فيه الحكايات تحت السماء المفتوحة، تتنفس المنظر وتحتضن اللحظة."] },
      { k: 'ps-04', m: 4, n: ["The gate", "البوابة"], q: ["The gate", "البوابة"], d: ["A timeless threshold to countless stories, standing sentinel, where every knock echoes through the past.", "عتبة خالدة لحكايات لا تُحصى، حارسة واقفة، يتردد فيها كل طرق عبر الماضي."] },
      { k: 'ps-05', m: 5, n: ["The mosaic underfoot", "البلاط تحت الأقدام"], q: ["The mosaic underfoot", "البلاط تحت الأقدام"], d: ["Each tile is a burst of colour and pattern, telling a silent story of geometry and the art of Jerusalem's traditional floor tiles.", "كل بلاطة انفجار من لون ونقش، تحكي بصمت قصة الهندسة وفنّ البلاط المقدسي التقليدي."] },
      { k: 'ps-06', m: 6, n: ["The shaded aperture", "النافذة الظليلة"], q: ["The shaded aperture", "النافذة الظليلة"], d: ["A semi-open space that dances with light beneath the vine trellis, where shade and joy are born together.", "مساحة نصف مفتوحة ترقص مع الضوء تحت عريشة العنب، حيث يولد الظل والفرح معًا."] },
      { k: 'ps-07', m: 7, n: ["The art of al-Ablaq", "فنّ الأبلق"], q: ["The art of al-Ablaq", "فنّ الأبلق"], d: ["A masterpiece of masonry where contrasting colours interlock in elegant stripes, adding dramatic beauty and historical depth.", "تحفة من البناء تتشابك فيها الألوان المتباينة في خطوط أنيقة، تمنح المكان جمالًا وعمقًا تاريخيًا."] },
      { k: 'ps-08', m: 8, n: ["The stone lattice window (al-Qamariya)", "القمرية"], q: ["The stone lattice window (al-Qamariya)", "القمرية"], d: ["A lattice window gently breaks the light, separating inside from outside without severing their connection, letting shadows tell their story.", "نافذة مشبّكة تكسر الضوء برفق، تفصل الداخل عن الخارج دون أن تقطع الصلة بينهما، وتترك الظلال تحكي حكايتها."] },
      { k: 'ps-09', m: 9, n: ["The crowned roof", "السطح المقبّب"], q: ["The crowned roof", "السطح المقبّب"], d: ["Flat roofs and domes made to keep the heat out: a stone fabric that balances mass and void in one geometry.", "أسطح وقباب صُنعت لتصدّ الحرّ: نسيج من حجر يوازن بين الكتلة والفراغ في هندسة واحدة."] },
      { k: 'ps-10', m: 10, n: ["The courtyard's sun", "شمس الحوش"], q: ["The courtyard's sun", "شمس الحوش"], d: ["A ray of sunlight slips into the courtyard, a quiet bond between light and stone, a space that gently holds family gatherings.", "شعاع شمس يتسلل إلى الحوش، صلة هادئة بين الضوء والحجر، ومكان يحتضن لمّة العائلة برفق."] },
      { k: 'ps-11', m: 11, n: ["The stone staircase", "الدرج الحجري"], q: ["The stone staircase", "الدرج الحجري"], d: ["An organic ascent connecting the levels of the earth through walls of light and shadow, celebrating the passage of time.", "صعود يصل طبقات الأرض بين جدران من ضوء وظل، احتفاءً بمرور الزمن."] },
      { k: 'ps-12', m: 12, n: ["The hanging lantern", "القنديل المعلّق"], q: ["The hanging lantern", "القنديل المعلّق"], d: ["A geometric glow breaking the stone's silence, where warm light meets ancient mass to turn the void into a living scene.", "وهج هندسي يكسر صمت الحجر، يلتقي فيه الضوء الدافئ بالكتلة القديمة فيحوّل الفراغ إلى مشهد حيّ."] }
    ]
  },
  gaza: {
    id: 'gaza-2027', title: ['Places in Gaza, 2027', 'أماكن من غزة، 2027'],
    short: ['Places in Gaza', 'أماكن من غزة'], img: 'assets/t-gz-00.webp', cover: 'assets/t-gz-00.webp', page: 'gaza.html', first: 2025, mock: 'assets/olt-gz.webp', gallery: ['assets/olc-gz-a.webp', 'assets/olc-gz-b.webp'], pg: 'assets/gz-', size: ['8 × 14 cm, portrait', '8 × 14 سم، طولي'],
    spec: [[['Pages', 'الصفحات'], ['The cover and twelve months', 'الغلاف واثنا عشر شهرًا']], [['Weeks', 'الأسبوع'], ['Start on Sunday', 'يبدأ يوم الأحد']], [['On every page', 'في كل صفحة'], ['A QR code to the place\'s story', 'رمز QR يفتح حكاية المكان']], [['Printed on', 'الطباعة على'], ['300 gsm matte card', 'كرتون مطفأ 300 غرام']]],
    pages: [
      { k: 'gz-00', m: 0, n: ["The cover", "الغلاف"], q: ["We can always choose the beginning, but the ending is never in our hands.", "نستطيع دائمًا أن نختار البداية، أما النهاية فليست في أيدينا أبدًا."], d: ['', ''] },
      { k: 'gz-01', m: 1, n: ["Road to Deir al-Balah", "الطريق إلى دير البلح"], q: ["Even the hardest paths can lead to a brighter horizon.", "أصعب الطرق قد تقود إلى أفق أكثر إشراقًا."], d: ['', ''] },
      { k: 'gz-02', m: 2, n: ["Fire House", "بيت النار"], q: ["This oven witnessed so much of our lives.", "شهد هذا الفرن الكثير من حياتنا."], d: ['', ''] },
      { k: 'gz-03', m: 3, n: ["Nakheel Street", "شارع النخيل"], q: ["Flowers are replaced by fragile structures that hold stories of loss, resilience and hope.", "حلّت مكان الأزهار بنايات هشّة تحمل حكايات الفقد والصمود والأمل."], d: ['', ''] },
      { k: 'gz-04', m: 4, n: ["Maghazi Camp", "مخيم المغازي"], q: ["The weight of nostalgia in every corner.", "ثِقل الحنين في كل زاوية."], d: ['', ''] },
      { k: 'gz-05', m: 5, n: ["Village House", "بيت القرية"], q: ["We share everything: fear, hunger, and also hope.", "نتشارك في كل شيء: الخوف والجوع، والأمل أيضًا."], d: ['', ''] },
      { k: 'gz-06', m: 6, n: ["Zawayda Entry", "مدخل الزوايدة"], q: ["The last moments before the tents appear.", "اللحظات الأخيرة قبل أن تظهر الخيام."], d: ['', ''] },
      { k: 'gz-07', m: 7, n: ["Sea Hill with displacement tents on a summer day", "تلّة البحر وخيام النزوح في يوم صيفي"], q: ["What does a displaced soul carry in their bag?", "ماذا تحمل الروح النازحة في حقيبتها؟"], d: ['', ''] },
      { k: 'gz-08', m: 8, n: ["Maghazi Camp", "مخيم المغازي"], q: ["There's nothing sweeter than moments like this.", "لا شيء أحلى من لحظات كهذه."], d: ['', ''] },
      { k: 'gz-09', m: 9, n: ["Road of the Shelter", "طريق المأوى"], q: ["The yearning for what once was remained a flame that refused to be extinguished.", "ظل الحنين إلى ما كان شعلةً أبت أن تنطفئ."], d: ['', ''] },
      { k: 'gz-10', m: 10, n: ["Purple Tree", "الشجرة البنفسجية"], q: ["The violet tree itself was a symbol of hope.", "كانت الشجرة البنفسجية نفسها رمزًا للأمل."], d: ['', ''] },
      { k: 'gz-11', m: 11, n: ["Umm al-Masakin Mosque", "مسجد أم المساكين"], q: ["A landmark that helps the displaced find their way.", "معلم يساعد النازحين على إيجاد طريقهم."], d: ['', ''] },
      { k: 'gz-12', m: 12, n: ["Old House", "البيت القديم"], q: ["The area is now a border zone and no longer safe.", "المنطقة اليوم منطقة حدودية ولم تعد آمنة."], d: ['', ''] }
    ]
  }
};
/* image fields: begin (written by tools/catalog_images.py; do not edit by hand) */
/* extra.gallery [{src, alt_en, alt_ar, role, srcset?}], extra.mock (hover scene), extra.back (postcard back), per kind and id.
   MG_IMG stays on window so pages can fill these fields into products that come from the server without them. */
window.MG_IMG = {
  "painting": {
    "hero": {"gallery":[{"src":"assets/hero.webp","alt_en":"Gaza Coast, watercolour by Farah Al-Helou","alt_ar":"ساحل غزة، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-hero.webp 640w, assets/hero.webp 1300w"},{"src":"assets/pf-hero-wall.webp","alt_en":"Gaza Coast, framed on a wall","alt_ar":"ساحل غزة، في إطار على الحائط","role":"mock"},{"src":"assets/pf-hero-shelf.webp","alt_en":"Gaza Coast, framed standing on a shelf","alt_ar":"ساحل غزة، في إطار على الرف","role":"mock"}],"mock":"assets/pf-hero-wall.webp"},
    "sparklers": {"gallery":[{"src":"assets/sparklers.webp","alt_en":"Sparkler Night, watercolour by Farah Al-Helou","alt_ar":"ليلة الشماريخ، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-sparklers.webp 463w, assets/sparklers.webp 593w"},{"src":"assets/pf-sparklers-wall.webp","alt_en":"Sparkler Night, framed on a wall","alt_ar":"ليلة الشماريخ، في إطار على الحائط","role":"mock"},{"src":"assets/pf-sparklers-shelf.webp","alt_en":"Sparkler Night, framed standing on a shelf","alt_ar":"ليلة الشماريخ، في إطار على الرف","role":"mock"}],"mock":"assets/pf-sparklers-wall.webp"},
    "dovegirl": {"gallery":[{"src":"assets/dovegirl.webp","alt_en":"Dove Girl, watercolour by Farah Al-Helou","alt_ar":"فتاة الحمام، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-dovegirl.webp 640w, assets/dovegirl.webp 1800w"},{"src":"assets/pf-dovegirl-wall.webp","alt_en":"Dove Girl, framed on a wall","alt_ar":"فتاة الحمام، في إطار على الحائط","role":"mock"},{"src":"assets/pf-dovegirl-shelf.webp","alt_en":"Dove Girl, framed standing on a shelf","alt_ar":"فتاة الحمام، في إطار على الرف","role":"mock"}],"mock":"assets/pf-dovegirl-wall.webp"},
    "boattop": {"gallery":[{"src":"assets/boattop.webp","alt_en":"The Boat, watercolour by Farah Al-Helou","alt_ar":"القارب، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-boattop.webp 640w, assets/boattop.webp 1800w"},{"src":"assets/pf-boattop-wall.webp","alt_en":"The Boat, framed on a wall","alt_ar":"القارب، في إطار على الحائط","role":"mock"},{"src":"assets/pf-boattop-shelf.webp","alt_en":"The Boat, framed standing on a shelf","alt_ar":"القارب، في إطار على الرف","role":"mock"}],"mock":"assets/pf-boattop-wall.webp"},
    "guitar": {"gallery":[{"src":"assets/guitar.webp","alt_en":"Guitar Girl, watercolour by Farah Al-Helou","alt_ar":"فتاة الجيتار، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-guitar.webp 500w, assets/guitar.webp 641w"},{"src":"assets/pf-guitar-wall.webp","alt_en":"Guitar Girl, framed on a wall","alt_ar":"فتاة الجيتار، في إطار على الحائط","role":"mock"},{"src":"assets/pf-guitar-shelf.webp","alt_en":"Guitar Girl, framed standing on a shelf","alt_ar":"فتاة الجيتار، في إطار على الرف","role":"mock"}],"mock":"assets/pf-guitar-wall.webp"},
    "pmoon": {"gallery":[{"src":"assets/pmoon.webp","alt_en":"Moon Swing, watercolour by Farah Al-Helou","alt_ar":"أرجوحة القمر، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-pmoon.webp 535w, assets/pmoon.webp 1505w"},{"src":"assets/pf-pmoon-wall.webp","alt_en":"Moon Swing, framed on a wall","alt_ar":"أرجوحة القمر، في إطار على الحائط","role":"mock"},{"src":"assets/pf-pmoon-shelf.webp","alt_en":"Moon Swing, framed standing on a shelf","alt_ar":"أرجوحة القمر، في إطار على الرف","role":"mock"}],"mock":"assets/pf-pmoon-wall.webp"},
    "house": {"gallery":[{"src":"assets/house.webp","alt_en":"Home, watercolour by Farah Al-Helou","alt_ar":"البيت، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-house.webp 640w, assets/house.webp 820w"},{"src":"assets/pf-house-wall.webp","alt_en":"Home, framed on a wall","alt_ar":"البيت، في إطار على الحائط","role":"mock"},{"src":"assets/pf-house-shelf.webp","alt_en":"Home, framed standing on a shelf","alt_ar":"البيت، في إطار على الرف","role":"mock"}],"mock":"assets/pf-house-wall.webp"},
    "alley": {"gallery":[{"src":"assets/alley.webp","alt_en":"The Alley, watercolour by Farah Al-Helou","alt_ar":"الزقاق، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-alley.webp 521w, assets/alley.webp 521w"},{"src":"assets/pf-alley-wall.webp","alt_en":"The Alley, framed on a wall","alt_ar":"الزقاق، في إطار على الحائط","role":"mock"},{"src":"assets/pf-alley-shelf.webp","alt_en":"The Alley, framed standing on a shelf","alt_ar":"الزقاق، في إطار على الرف","role":"mock"}],"mock":"assets/pf-alley-wall.webp"},
    "blueflowers": {"gallery":[{"src":"assets/blueflowers.webp","alt_en":"White Dove, watercolour by Farah Al-Helou","alt_ar":"الحمامة البيضاء، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-blueflowers.webp 640w, assets/blueflowers.webp 1800w"},{"src":"assets/pf-blueflowers-wall.webp","alt_en":"White Dove, framed on a wall","alt_ar":"الحمامة البيضاء، في إطار على الحائط","role":"mock"},{"src":"assets/pf-blueflowers-shelf.webp","alt_en":"White Dove, framed standing on a shelf","alt_ar":"الحمامة البيضاء، في إطار على الرف","role":"mock"}],"mock":"assets/pf-blueflowers-wall.webp"},
    "seafish": {"gallery":[{"src":"assets/seafish.webp","alt_en":"Sea Fish, watercolour by Farah Al-Helou","alt_ar":"سمك البحر، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-seafish.webp 432w, assets/seafish.webp 553w"},{"src":"assets/pf-seafish-wall.webp","alt_en":"Sea Fish, framed on a wall","alt_ar":"سمك البحر، في إطار على الحائط","role":"mock"},{"src":"assets/pf-seafish-shelf.webp","alt_en":"Sea Fish, framed standing on a shelf","alt_ar":"سمك البحر، في إطار على الرف","role":"mock"}],"mock":"assets/pf-seafish-wall.webp"},
    "pcartgirl": {"gallery":[{"src":"assets/pcartgirl.webp","alt_en":"Girl with Cart, watercolour by Farah Al-Helou","alt_ar":"فتاة والعربة، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-pcartgirl.webp 640w, assets/pcartgirl.webp 1800w"},{"src":"assets/pf-pcartgirl-wall.webp","alt_en":"Girl with Cart, framed on a wall","alt_ar":"فتاة والعربة، في إطار على الحائط","role":"mock"},{"src":"assets/pf-pcartgirl-shelf.webp","alt_en":"Girl with Cart, framed standing on a shelf","alt_ar":"فتاة والعربة، في إطار على الرف","role":"mock"}],"mock":"assets/pf-pcartgirl-wall.webp"},
    "hill": {"gallery":[{"src":"assets/hill.webp","alt_en":"Hill & Boat, watercolour by Farah Al-Helou","alt_ar":"التلة والقارب، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-hill.webp 640w, assets/hill.webp 820w"},{"src":"assets/pf-hill-wall.webp","alt_en":"Hill & Boat, framed on a wall","alt_ar":"التلة والقارب، في إطار على الحائط","role":"mock"},{"src":"assets/pf-hill-shelf.webp","alt_en":"Hill & Boat, framed standing on a shelf","alt_ar":"التلة والقارب، في إطار على الرف","role":"mock"}],"mock":"assets/pf-hill-wall.webp"},
    "pelephant": {"gallery":[{"src":"assets/pelephant.webp","alt_en":"Elephant on a Bike, watercolour by Farah Al-Helou","alt_ar":"فيل على دراجة، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-pelephant.webp 460w, assets/pelephant.webp 1295w"},{"src":"assets/pf-pelephant-wall.webp","alt_en":"Elephant on a Bike, framed on a wall","alt_ar":"فيل على دراجة، في إطار على الحائط","role":"mock"},{"src":"assets/pf-pelephant-shelf.webp","alt_en":"Elephant on a Bike, framed standing on a shelf","alt_ar":"فيل على دراجة، في إطار على الرف","role":"mock"}],"mock":"assets/pf-pelephant-wall.webp"},
    "waves": {"gallery":[{"src":"assets/waves.webp","alt_en":"The Waves, watercolour by Farah Al-Helou","alt_ar":"الموج، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-waves.webp 640w, assets/waves.webp 1800w"},{"src":"assets/pf-waves-wall.webp","alt_en":"The Waves, framed on a wall","alt_ar":"الموج، في إطار على الحائط","role":"mock"},{"src":"assets/pf-waves-shelf.webp","alt_en":"The Waves, framed standing on a shelf","alt_ar":"الموج، في إطار على الرف","role":"mock"}],"mock":"assets/pf-waves-wall.webp"},
    "deirbalah": {"gallery":[{"src":"assets/deirbalah.webp","alt_en":"Deir al-Balah, watercolour by Farah Al-Helou","alt_ar":"دير البلح، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-deirbalah.webp 521w, assets/deirbalah.webp 668w"},{"src":"assets/pf-deirbalah-wall.webp","alt_en":"Deir al-Balah, framed on a wall","alt_ar":"دير البلح، في إطار على الحائط","role":"mock"},{"src":"assets/pf-deirbalah-shelf.webp","alt_en":"Deir al-Balah, framed standing on a shelf","alt_ar":"دير البلح، في إطار على الرف","role":"mock"}],"mock":"assets/pf-deirbalah-wall.webp"},
    "pflower": {"gallery":[{"src":"assets/pflower.webp","alt_en":"Big Flower, watercolour by Farah Al-Helou","alt_ar":"الزهرة الكبيرة، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-pflower.webp 640w, assets/pflower.webp 1800w"},{"src":"assets/pf-pflower-wall.webp","alt_en":"Big Flower, framed on a wall","alt_ar":"الزهرة الكبيرة، في إطار على الحائط","role":"mock"},{"src":"assets/pf-pflower-shelf.webp","alt_en":"Big Flower, framed standing on a shelf","alt_ar":"الزهرة الكبيرة، في إطار على الرف","role":"mock"}],"mock":"assets/pf-pflower-wall.webp"},
    "pmoonsleep": {"gallery":[{"src":"assets/pmoonsleep.webp","alt_en":"Moon Sleeper, watercolour by Farah Al-Helou","alt_ar":"نائمة على القمر، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-pmoonsleep.webp 519w, assets/pmoonsleep.webp 1461w"},{"src":"assets/pf-pmoonsleep-wall.webp","alt_en":"Moon Sleeper, framed on a wall","alt_ar":"نائمة على القمر، في إطار على الحائط","role":"mock"},{"src":"assets/pf-pmoonsleep-shelf.webp","alt_en":"Moon Sleeper, framed standing on a shelf","alt_ar":"نائمة على القمر، في إطار على الرف","role":"mock"}],"mock":"assets/pf-pmoonsleep-wall.webp"},
    "psea": {"gallery":[{"src":"assets/psea.webp","alt_en":"Sea & Clouds, watercolour by Farah Al-Helou","alt_ar":"بحر وغيوم، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-psea.webp 591w, assets/psea.webp 1661w"},{"src":"assets/pf-psea-wall.webp","alt_en":"Sea & Clouds, framed on a wall","alt_ar":"بحر وغيوم، في إطار على الحائط","role":"mock"},{"src":"assets/pf-psea-shelf.webp","alt_en":"Sea & Clouds, framed standing on a shelf","alt_ar":"بحر وغيوم، في إطار على الرف","role":"mock"}],"mock":"assets/pf-psea-wall.webp"},
    "bikeride": {"gallery":[{"src":"assets/bikeride.webp","alt_en":"Bike Ride, watercolour by Farah Al-Helou","alt_ar":"مشوار بالدراجة، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-bikeride.webp 640w, assets/bikeride.webp 1800w"},{"src":"assets/pf-bikeride-wall.webp","alt_en":"Bike Ride, framed on a wall","alt_ar":"مشوار بالدراجة، في إطار على الحائط","role":"mock"},{"src":"assets/pf-bikeride-shelf.webp","alt_en":"Bike Ride, framed standing on a shelf","alt_ar":"مشوار بالدراجة، في إطار على الرف","role":"mock"}],"mock":"assets/pf-bikeride-wall.webp"},
    "snowglobe": {"gallery":[{"src":"assets/snowglobe.webp","alt_en":"Snow Globe, watercolour by Farah Al-Helou","alt_ar":"كرة الثلج، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-snowglobe.webp 571w, assets/snowglobe.webp 1607w"},{"src":"assets/pf-snowglobe-wall.webp","alt_en":"Snow Globe, framed on a wall","alt_ar":"كرة الثلج، في إطار على الحائط","role":"mock"},{"src":"assets/pf-snowglobe-shelf.webp","alt_en":"Snow Globe, framed standing on a shelf","alt_ar":"كرة الثلج، في إطار على الرف","role":"mock"}],"mock":"assets/pf-snowglobe-wall.webp"},
    "boatman": {"gallery":[{"src":"assets/boatman.webp","alt_en":"The Boatman, watercolour by Farah Al-Helou","alt_ar":"الصياد، لوحة مائية لفرح الحلو","role":"art","srcset":"assets/t-boatman.webp 620w, assets/boatman.webp 620w"},{"src":"assets/pf-boatman-wall.webp","alt_en":"The Boatman, framed on a wall","alt_ar":"الصياد، في إطار على الحائط","role":"mock"},{"src":"assets/pf-boatman-shelf.webp","alt_en":"The Boatman, framed standing on a shelf","alt_ar":"الصياد، في إطار على الرف","role":"mock"}],"mock":"assets/pf-boatman-wall.webp"}
  },
  "postcard": {
    "hero": {"gallery":[{"src":"assets/hero.webp","alt_en":"Gaza Coast, the front of the postcard","alt_ar":"ساحل غزة، وجه البطاقة","role":"front"},{"src":"assets/pcb-hero-1200.webp","alt_en":"Gaza Coast, the back of the postcard","alt_ar":"ساحل غزة، ظهر البطاقة","role":"back"},{"src":"assets/pcd-hero-1200.webp","alt_en":"Gaza Coast, the postcard on a desk over its back","alt_ar":"ساحل غزة، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-hero-600.webp 600w, assets/pcd-hero-1200.webp 1200w"}],"mock":"assets/pcd-hero-1200.webp","back":"assets/pcb-hero-1200.webp"},
    "blueflowers": {"gallery":[{"src":"assets/blueflowers.webp","alt_en":"White Dove, the front of the postcard","alt_ar":"الحمامة البيضاء، وجه البطاقة","role":"front"},{"src":"assets/pcb-blueflowers-1200.webp","alt_en":"White Dove, the back of the postcard","alt_ar":"الحمامة البيضاء، ظهر البطاقة","role":"back"},{"src":"assets/pcd-blueflowers-1200.webp","alt_en":"White Dove, the postcard on a desk over its back","alt_ar":"الحمامة البيضاء، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-blueflowers-600.webp 600w, assets/pcd-blueflowers-1200.webp 1200w"}],"mock":"assets/pcd-blueflowers-1200.webp","back":"assets/pcb-blueflowers-1200.webp"},
    "waves": {"gallery":[{"src":"assets/waves.webp","alt_en":"The Waves, the front of the postcard","alt_ar":"الموج، وجه البطاقة","role":"front"},{"src":"assets/pcb-waves-1200.webp","alt_en":"The Waves, the back of the postcard","alt_ar":"الموج، ظهر البطاقة","role":"back"},{"src":"assets/pcd-waves-1200.webp","alt_en":"The Waves, the postcard on a desk over its back","alt_ar":"الموج، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-waves-600.webp 600w, assets/pcd-waves-1200.webp 1200w"}],"mock":"assets/pcd-waves-1200.webp","back":"assets/pcb-waves-1200.webp"},
    "boatman": {"gallery":[{"src":"assets/boatman.webp","alt_en":"The Boatman, the front of the postcard","alt_ar":"الصياد، وجه البطاقة","role":"front"},{"src":"assets/pcb-boatman-1200.webp","alt_en":"The Boatman, the back of the postcard","alt_ar":"الصياد، ظهر البطاقة","role":"back"},{"src":"assets/pcd-boatman-1200.webp","alt_en":"The Boatman, the postcard on a desk over its back","alt_ar":"الصياد، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-boatman-600.webp 600w, assets/pcd-boatman-1200.webp 1200w"}],"mock":"assets/pcd-boatman-1200.webp","back":"assets/pcb-boatman-1200.webp"},
    "house": {"gallery":[{"src":"assets/house.webp","alt_en":"Home, the front of the postcard","alt_ar":"البيت، وجه البطاقة","role":"front"},{"src":"assets/pcb-house-1200.webp","alt_en":"Home, the back of the postcard","alt_ar":"البيت، ظهر البطاقة","role":"back"},{"src":"assets/pcd-house-1200.webp","alt_en":"Home, the postcard on a desk over its back","alt_ar":"البيت، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-house-600.webp 600w, assets/pcd-house-1200.webp 1200w"}],"mock":"assets/pcd-house-1200.webp","back":"assets/pcb-house-1200.webp"},
    "dovegirl": {"gallery":[{"src":"assets/dovegirl.webp","alt_en":"Dove Girl, the front of the postcard","alt_ar":"فتاة الحمام، وجه البطاقة","role":"front"},{"src":"assets/pcb-dovegirl-1200.webp","alt_en":"Dove Girl, the back of the postcard","alt_ar":"فتاة الحمام، ظهر البطاقة","role":"back"},{"src":"assets/pcd-dovegirl-1200.webp","alt_en":"Dove Girl, the postcard on a desk over its back","alt_ar":"فتاة الحمام، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-dovegirl-600.webp 600w, assets/pcd-dovegirl-1200.webp 1200w"}],"mock":"assets/pcd-dovegirl-1200.webp","back":"assets/pcb-dovegirl-1200.webp"},
    "pcartgirl": {"gallery":[{"src":"assets/pcartgirl.webp","alt_en":"Girl with Cart, the front of the postcard","alt_ar":"فتاة والعربة، وجه البطاقة","role":"front"},{"src":"assets/pcb-pcartgirl-1200.webp","alt_en":"Girl with Cart, the back of the postcard","alt_ar":"فتاة والعربة، ظهر البطاقة","role":"back"},{"src":"assets/pcd-pcartgirl-1200.webp","alt_en":"Girl with Cart, the postcard on a desk over its back","alt_ar":"فتاة والعربة، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-pcartgirl-600.webp 600w, assets/pcd-pcartgirl-1200.webp 1200w"}],"mock":"assets/pcd-pcartgirl-1200.webp","back":"assets/pcb-pcartgirl-1200.webp"},
    "pflower": {"gallery":[{"src":"assets/pflower.webp","alt_en":"Big Flower, the front of the postcard","alt_ar":"الزهرة الكبيرة، وجه البطاقة","role":"front"},{"src":"assets/pcb-pflower-1200.webp","alt_en":"Big Flower, the back of the postcard","alt_ar":"الزهرة الكبيرة، ظهر البطاقة","role":"back"},{"src":"assets/pcd-pflower-1200.webp","alt_en":"Big Flower, the postcard on a desk over its back","alt_ar":"الزهرة الكبيرة، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-pflower-600.webp 600w, assets/pcd-pflower-1200.webp 1200w"}],"mock":"assets/pcd-pflower-1200.webp","back":"assets/pcb-pflower-1200.webp"},
    "hill": {"gallery":[{"src":"assets/hill.webp","alt_en":"Hill & Boat, the front of the postcard","alt_ar":"التلة والقارب، وجه البطاقة","role":"front"},{"src":"assets/pcb-hill-1200.webp","alt_en":"Hill & Boat, the back of the postcard","alt_ar":"التلة والقارب، ظهر البطاقة","role":"back"},{"src":"assets/pcd-hill-1200.webp","alt_en":"Hill & Boat, the postcard on a desk over its back","alt_ar":"التلة والقارب، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-hill-600.webp 600w, assets/pcd-hill-1200.webp 1200w"}],"mock":"assets/pcd-hill-1200.webp","back":"assets/pcb-hill-1200.webp"},
    "boattop": {"gallery":[{"src":"assets/boattop.webp","alt_en":"The Boat, the front of the postcard","alt_ar":"القارب، وجه البطاقة","role":"front"},{"src":"assets/pcb-boattop-1200.webp","alt_en":"The Boat, the back of the postcard","alt_ar":"القارب، ظهر البطاقة","role":"back"},{"src":"assets/pcd-boattop-1200.webp","alt_en":"The Boat, the postcard on a desk over its back","alt_ar":"القارب، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-boattop-600.webp 600w, assets/pcd-boattop-1200.webp 1200w"}],"mock":"assets/pcd-boattop-1200.webp","back":"assets/pcb-boattop-1200.webp"},
    "psea": {"gallery":[{"src":"assets/psea.webp","alt_en":"Sea & Clouds, the front of the postcard","alt_ar":"بحر وغيوم، وجه البطاقة","role":"front"},{"src":"assets/pcb-psea-1200.webp","alt_en":"Sea & Clouds, the back of the postcard","alt_ar":"بحر وغيوم، ظهر البطاقة","role":"back"},{"src":"assets/pcd-psea-1200.webp","alt_en":"Sea & Clouds, the postcard on a desk over its back","alt_ar":"بحر وغيوم، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-psea-600.webp 600w, assets/pcd-psea-1200.webp 1200w"}],"mock":"assets/pcd-psea-1200.webp","back":"assets/pcb-psea-1200.webp"},
    "alley": {"gallery":[{"src":"assets/alley.webp","alt_en":"The Alley, the front of the postcard","alt_ar":"الزقاق، وجه البطاقة","role":"front"},{"src":"assets/pcb-alley-1200.webp","alt_en":"The Alley, the back of the postcard","alt_ar":"الزقاق، ظهر البطاقة","role":"back"},{"src":"assets/pcd-alley-1200.webp","alt_en":"The Alley, the postcard on a desk over its back","alt_ar":"الزقاق، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-alley-600.webp 600w, assets/pcd-alley-1200.webp 1200w"}],"mock":"assets/pcd-alley-1200.webp","back":"assets/pcb-alley-1200.webp"},
    "sparklers": {"gallery":[{"src":"assets/sparklers.webp","alt_en":"Sparkler Night, the front of the postcard","alt_ar":"ليلة الشماريخ، وجه البطاقة","role":"front"},{"src":"assets/pcb-sparklers-1200.webp","alt_en":"Sparkler Night, the back of the postcard","alt_ar":"ليلة الشماريخ، ظهر البطاقة","role":"back"},{"src":"assets/pcd-sparklers-1200.webp","alt_en":"Sparkler Night, the postcard on a desk over its back","alt_ar":"ليلة الشماريخ، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-sparklers-600.webp 600w, assets/pcd-sparklers-1200.webp 1200w"}],"mock":"assets/pcd-sparklers-1200.webp","back":"assets/pcb-sparklers-1200.webp"},
    "guitar": {"gallery":[{"src":"assets/guitar.webp","alt_en":"Guitar Girl, the front of the postcard","alt_ar":"فتاة الجيتار، وجه البطاقة","role":"front"},{"src":"assets/pcb-guitar-1200.webp","alt_en":"Guitar Girl, the back of the postcard","alt_ar":"فتاة الجيتار، ظهر البطاقة","role":"back"},{"src":"assets/pcd-guitar-1200.webp","alt_en":"Guitar Girl, the postcard on a desk over its back","alt_ar":"فتاة الجيتار، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-guitar-600.webp 600w, assets/pcd-guitar-1200.webp 1200w"}],"mock":"assets/pcd-guitar-1200.webp","back":"assets/pcb-guitar-1200.webp"},
    "pmoonsleep": {"gallery":[{"src":"assets/pmoonsleep.webp","alt_en":"Moon Sleeper, the front of the postcard","alt_ar":"نائمة على القمر، وجه البطاقة","role":"front"},{"src":"assets/pcb-pmoonsleep-1200.webp","alt_en":"Moon Sleeper, the back of the postcard","alt_ar":"نائمة على القمر، ظهر البطاقة","role":"back"},{"src":"assets/pcd-pmoonsleep-1200.webp","alt_en":"Moon Sleeper, the postcard on a desk over its back","alt_ar":"نائمة على القمر، البطاقة على مكتب فوق ظهرها","role":"mock","srcset":"assets/pcd-pmoonsleep-600.webp 600w, assets/pcd-pmoonsleep-1200.webp 1200w"}],"mock":"assets/pcd-pmoonsleep-1200.webp","back":"assets/pcb-pmoonsleep-1200.webp"}
  },
  "sticker": {
    "s-lemons": {"gallery":[{"src":"assets/s-lemons.webp","alt_en":"Lemons, sticker","alt_ar":"ليمون، ملصق","role":"art"},{"src":"assets/sh-sk.webp","alt_en":"Farah's stickers printed on one sheet","alt_ar":"ملصقات فرح مطبوعة على ورقة واحدة","role":"mock"}]},
    "s-pomegranate": {"gallery":[{"src":"assets/s-pomegranate.webp","alt_en":"Pomegranate of Palestine, sticker","alt_ar":"رمّان فلسطين، ملصق","role":"art"},{"src":"assets/sh-sk.webp","alt_en":"Farah's stickers printed on one sheet","alt_ar":"ملصقات فرح مطبوعة على ورقة واحدة","role":"mock"}]},
    "s-kaak": {"gallery":[{"src":"assets/s-kaak.webp","alt_en":"Jerusalem Ka’ak, sticker","alt_ar":"كعك القدس، ملصق","role":"art"},{"src":"assets/sh-sk.webp","alt_en":"Farah's stickers printed on one sheet","alt_ar":"ملصقات فرح مطبوعة على ورقة واحدة","role":"mock"}]},
    "s-olives": {"gallery":[{"src":"assets/s-olives.webp","alt_en":"Olives, sticker","alt_ar":"زيتون، ملصق","role":"art"},{"src":"assets/sh-sk.webp","alt_en":"Farah's stickers printed on one sheet","alt_ar":"ملصقات فرح مطبوعة على ورقة واحدة","role":"mock"}]},
    "s-jaffa": {"gallery":[{"src":"assets/s-jaffa.webp","alt_en":"Jaffa Orange, sticker","alt_ar":"برتقال يافا، ملصق","role":"art"},{"src":"assets/sh-sk.webp","alt_en":"Farah's stickers printed on one sheet","alt_ar":"ملصقات فرح مطبوعة على ورقة واحدة","role":"mock"}]},
    "s-cactus": {"gallery":[{"src":"assets/s-cactus.webp","alt_en":"Cactus & Watermelon, sticker","alt_ar":"صبر وبطيخ، ملصق","role":"art"}]},
    "s-jug": {"gallery":[{"src":"assets/s-jug.webp","alt_en":"Clay Jug, sticker","alt_ar":"إبريق الفخار، ملصق","role":"art"}]},
    "s-family": {"gallery":[{"src":"assets/s-family.webp","alt_en":"Roots, sticker","alt_ar":"جذور، ملصق","role":"art"}]},
    "s-fishers": {"gallery":[{"src":"assets/s-fishers.webp","alt_en":"Gaza Fishers, sticker","alt_ar":"صيادو غزة، ملصق","role":"art"}]},
    "s-coast": {"gallery":[{"src":"assets/s-coast.webp","alt_en":"Gaza Coast, sticker","alt_ar":"ساحل غزة، ملصق","role":"art"}]},
    "s-whale": {"gallery":[{"src":"assets/s-whale.webp","alt_en":"Bike Ride, sticker","alt_ar":"مشوار بالدراجة، ملصق","role":"art"},{"src":"assets/sh-sk.webp","alt_en":"Farah's stickers printed on one sheet","alt_ar":"ملصقات فرح مطبوعة على ورقة واحدة","role":"mock"}]},
    "girl-bike": {"gallery":[{"src":"assets/girl-bike.webp","alt_en":"Elephant on a Bike, sticker","alt_ar":"فيل على دراجة، ملصق","role":"art"}]},
    "sparklers": {"gallery":[{"src":"assets/sparklers.webp","alt_en":"Sparkler Night, sticker","alt_ar":"ليلة الشماريخ، ملصق","role":"art"}]},
    "pmoon": {"gallery":[{"src":"assets/pmoon.webp","alt_en":"Moon Swing, sticker","alt_ar":"أرجوحة القمر، ملصق","role":"art"}]},
    "dovegirl": {"gallery":[{"src":"assets/dovegirl.webp","alt_en":"Dove Girl, sticker","alt_ar":"فتاة الحمام، ملصق","role":"art"}]},
    "guitar": {"gallery":[{"src":"assets/guitar.webp","alt_en":"Guitar Girl, sticker","alt_ar":"فتاة الجيتار، ملصق","role":"art"}]},
    "house": {"gallery":[{"src":"assets/house.webp","alt_en":"Home, sticker","alt_ar":"البيت، ملصق","role":"art"}]},
    "boattop": {"gallery":[{"src":"assets/boattop.webp","alt_en":"The Boat, sticker","alt_ar":"القارب، ملصق","role":"art"}]},
    "seafish": {"gallery":[{"src":"assets/seafish.webp","alt_en":"Sea Fish, sticker","alt_ar":"سمك البحر، ملصق","role":"art"}]},
    "waves": {"gallery":[{"src":"assets/waves.webp","alt_en":"The Waves, sticker","alt_ar":"الموج، ملصق","role":"art"}]},
    "psea": {"gallery":[{"src":"assets/psea.webp","alt_en":"Sea & Clouds, sticker","alt_ar":"بحر وغيوم، ملصق","role":"art"}]},
    "blueflowers": {"gallery":[{"src":"assets/blueflowers.webp","alt_en":"White Dove, sticker","alt_ar":"الحمامة البيضاء، ملصق","role":"art"}]},
    "pflower": {"gallery":[{"src":"assets/pflower.webp","alt_en":"Big Flower, sticker","alt_ar":"الزهرة الكبيرة، ملصق","role":"art"}]},
    "pmoonsleep": {"gallery":[{"src":"assets/pmoonsleep.webp","alt_en":"Moon Sleeper, sticker","alt_ar":"نائمة على القمر، ملصق","role":"art"}]}
  },
  "stamp": {
    "stamp-gaza": {"gallery":[{"src":"assets/stamp-gaza-front.webp","alt_en":"Gaza stamp, decorative","alt_ar":"طابع غزة، للزينة","role":"front"},{"src":"assets/stamp-gaza-detail.webp","alt_en":"Gaza stamp, the perforated edge up close","alt_ar":"طابع غزة، الحافة المثقبة عن قرب","role":"detail"}]}
  }
};
(function () {
  var I = window.MG_IMG;
  (window.MG_DEFAULT.products || []).forEach(function (p) {
    var f = I[p.kind] && I[p.kind][p.id]; if (!f) return; p.extra = p.extra || {};
    if (f.gallery && !p.extra.gallery) p.extra.gallery = f.gallery; if (f.mock && !p.extra.mock) p.extra.mock = f.mock; if (f.back && !p.extra.back) p.extra.back = f.back;
  });
})();
/* image fields: end */
