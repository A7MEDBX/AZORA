import type { CuratedJournalArticle, CuratedOffer } from '../types';

export const SPECIAL_OFFERS_DATA: CuratedOffer[] = [
  {
    slug: 'winter-classic-egypt-early-booking-15',
    title: 'Winter Nile Season: 15% Off 8-Day Classic Egypt & Cruise',
    discount: '15% OFF',
    description:
      'Reserve our signature 8-day Cairo & 4-night 5★ Nile Cruise journey at least 45 days ahead to unlock 15% savings plus complimentary Cairo Airport VIP arrival assistance.',
    originalPrice: 1990,
    discountedPrice: 1690,
    validity: 'Valid for departures through September 2027',
    coverPhotoKey: 'pkg-classic-egypt-cover',
    category: 'Tour Packages',
    badge: 'Early Bird',
    targetType: 'package',
    targetSlug: 'eight-day-classic-egypt-pyramids-nile-cruise',
    startsAt: '2026-12-01T00:00:00.000Z',
    endsAt: '2027-09-30T23:59:59.000Z',
    translations: {
      ar: {
        title: 'موسم الشتاء النيلي: خصم ١٥٪ على رحلة مصر الكلاسيكية ٨ أيام',
        discount: 'خصم ١٥٪',
        description:
          'احجز برنامج مصر الكلاسيكية (القاهرة ونايل كروز ٤ ليالٍ) مبكرًا قبل ٤٥ يومًا للاستفادة بخصم ١٥٪ مع استقبال خاص مجاني في مطار القاهرة.',
        validity: 'ساري للحجوزات حتى سبتمبر ٢٠٢٧',
      },
    },
    isActive: true,
    displayOrder: 1,
  },
  {
    slug: 'boutique-dahabiya-sailing-privilege-15',
    title: 'Boutique Dahabiya Privilege: 15% Off 3-Night Esna–Aswan Sail',
    discount: '15% OFF',
    description:
      'Discover slow-travel Nile sailing aboard an intimate wooden Dahabiya with 15% seasonal savings on twin-share suites, including El Kab and Gebel el-Silsila.',
    originalPrice: 1380,
    discountedPrice: 1175,
    validity: 'Limited seasonal cabin allocation',
    coverPhotoKey: 'cruise-dahabiya-sails',
    category: 'Dahabiya Cruises',
    badge: 'Boutique Deal',
    targetType: 'cruise',
    targetSlug: 'three-night-boutique-dahabiya-sail-esna-to-aswan',
    startsAt: '2026-12-01T00:00:00.000Z',
    endsAt: '2027-08-31T23:59:59.000Z',
    translations: {
      ar: {
        title: 'عرض الذهبية النيلية: خصم ١٥٪ على إبحار ٣ ليالٍ من إسنا لأسوان',
        discount: 'خصم ١٥٪',
        description:
          'عش رفاهية الإبحار الشراعي الهادئ على متن ذهبية خشبية فاخرة بخصم موسمي ١٥٪ شامل محطات الكاب وجبل السلسلة.',
        validity: 'لعدد محدود من الأجنحة الموسمية',
      },
    },
    isActive: true,
    displayOrder: 2,
  },
  {
    slug: 'grand-egypt-odyssey-couple-saving-12',
    title: 'Grand 12-Day Egypt Odyssey: 12% Luxury Escape Saving',
    discount: '12% OFF',
    description:
      'Save $390 per traveler on our flagship 12-day Cairo, 5★ Nile Cruise, Abu Simbel, and Red Sea All-Inclusive escape, including all domestic flights.',
    originalPrice: 3190,
    discountedPrice: 2800,
    validity: 'Valid for bookings confirmed before June 2027',
    coverPhotoKey: 'pkg-grand-odyssey-cover',
    category: 'Luxury Packages',
    badge: 'Flagship Offer',
    targetType: 'package',
    targetSlug: 'twelve-day-grand-egypt-odyssey-nile-red-sea',
    startsAt: '2026-12-01T00:00:00.000Z',
    endsAt: '2027-06-30T23:59:59.000Z',
    translations: {
      ar: {
        title: 'رحلة مصر الكبرى ١٢ يومًا: خصم ١٢٪ شامل الطيران الداخلي',
        discount: 'خصم ١٢٪',
        description:
          'وفر ٣٩٠ دولارًا للفرد على برنامجنا الرئيسي لمدة ١٢ يومًا بين القاهرة والنايل كروز وأبو سمبل والبحر الأحمر.',
        validity: 'ساري للحجوزات حتى يونيو ٢٠٢٧',
      },
    },
    isActive: true,
    displayOrder: 3,
  },
  {
    slug: 'giza-grand-museum-private-day-15',
    title: 'Grand Museum Opening Season: 15% Off Giza & GEM Private Day',
    discount: '15% OFF',
    description:
      'Enjoy 15% savings on our private Egyptologist-led full-day Giza Pyramids, Sphinx, and Grand Egyptian Museum tour for parties of two or more.',
    originalPrice: 165,
    discountedPrice: 140,
    validity: 'Available daily for private bookings',
    coverPhotoKey: 'cairo-grand-egyptian-museum',
    category: 'Private Day Tours',
    badge: 'Cairo Highlight',
    targetType: 'tour',
    targetSlug: 'giza-pyramids-sphinx-grand-museum-day',
    startsAt: '2026-12-01T00:00:00.000Z',
    endsAt: '2027-09-30T23:59:59.000Z',
    translations: {
      ar: {
        title: 'موسم المتحف المصري الكبير: خصم ١٥٪ على جولة الجيزة والمتحف الخاصة',
        discount: 'خصم ١٥٪',
        description:
          'احصل على خصم ١٥٪ عند حجز جولتنا الخاصة لأهرامات الجيزة وأبو الهول والمتحف المصري الكبير مع مرشد مصريات.',
        validity: 'متاح يوميًا للحجوزات الخاصة',
      },
    },
    isActive: true,
    displayOrder: 4,
  },
  {
    slug: 'classic-nile-cruise-4-night-20-off',
    title: 'Nile River Spring Privilege: 20% Off 4-Night 5★ Luxor–Aswan Cruise',
    discount: '20% OFF',
    description:
      'Sail from Luxor to Aswan on full-board 5★ luxury accommodation with 20% seasonal savings and a complimentary sunset felucca sail in Aswan.',
    originalPrice: 1080,
    discountedPrice: 865,
    validity: 'Select sailings through August 2027',
    coverPhotoKey: 'cruise-classic-nile-ship',
    category: 'Nile Cruises',
    badge: '20% Seasonal',
    targetType: 'cruise',
    targetSlug: 'four-night-luxury-nile-cruise-luxor-to-aswan',
    startsAt: '2026-12-01T00:00:00.000Z',
    endsAt: '2027-08-31T23:59:59.000Z',
    translations: {
      ar: {
        title: 'عرض الربيع النيلي: خصم ٢٠٪ على نايل كروز ٤ ليالٍ (الأقصر – أسوان)',
        discount: 'خصم ٢٠٪',
        description:
          'أبحر على متن باخرة ٥ نجوم إقامة كاملة من الأقصر إلى أسوان بخصم ٢٠٪ مع جولة فلوكة مجانية عند الغروب في أسوان.',
        validity: 'على رحلات مختارة حتى أغسطس ٢٠٢٧',
      },
    },
    isActive: true,
    displayOrder: 5,
  },
  {
    slug: 'white-desert-stargazing-camp-15',
    title: 'Sahara Stargazing Season: 15% Off White Desert Overnight Camp',
    discount: '15% OFF',
    description:
      'Experience the Black Desert, Crystal Mountain, and private Bedouin campfire stargazing in White Desert National Park with 15% off seasonal rates.',
    originalPrice: 295,
    discountedPrice: 250,
    validity: 'Valid for October–April desert season departures',
    coverPhotoKey: 'white-desert-stargazing',
    category: 'Desert Experiences',
    badge: 'Desert Season',
    targetType: 'experience',
    targetSlug: 'white-desert-crystal-mountain-stargazing-camp',
    startsAt: '2026-12-01T00:00:00.000Z',
    endsAt: '2027-05-31T23:59:59.000Z',
    translations: {
      ar: {
        title: 'موسم نجوم الصحراء: خصم ١٥٪ على تخييم الصحراء البيضاء وجبل الكريستال',
        discount: 'خصم ١٥٪',
        description:
          'عش ليلة لا تُنسى بين الصخور الطباشيرية وتحت سماء النجوم في الصحراء البيضاء بخصم ١٥٪ شامل الدفع الرباعي والعشاء البدوي.',
        validity: 'ساري لموسم الصحراء حتى مايو ٢٠٢٧',
      },
    },
    isActive: true,
    displayOrder: 6,
  },
];

export const JOURNAL_ARTICLES_DATA: CuratedJournalArticle[] = [
  {
    slug: 'classic-nile-cruise-vs-boutique-dahabiya-guide',
    title: 'Classic Nile Cruise vs. Boutique Dahabiya: How to Choose Your Sailing Style',
    excerpt:
      'Compare 5-star motor Nile ships and traditional twin-masted wooden Dahabiyas across cabin space, exclusive temple stops, dining rhythm, and budget.',
    coverPhotoKey: 'cruise-dahabiya-sails',
    category: 'Nile Sailing Guides',
    readTime: '6 min read',
    publishedAt: '2026-11-18',
    author: 'Nadia El-Mansoury',
    authorRole: 'Senior Nile Journey Designer',
    content: [
      'Sailing between Luxor and Aswan remains the most evocative way to witness Upper Egypt, yet choosing the right vessel transforms the entire feel of your journey. Both 5-star classic motor cruisers and traditional wooden Dahabiyas follow the fertile Nile Valley, but their pace, atmosphere, and docking access differ markedly.',
      'A classic 5-star Nile cruiser hosts roughly 48 to 65 spacious cabins across five decks, offering a sun-deck swimming pool, gym, lively evening folklore nights, and reliable fixed departure schedules (typically 4 nights from Luxor or 3 nights from Aswan). They are ideal for travelers who enjoy resort amenities and predictable daily sailing times.',
      'A boutique Dahabiya, by contrast, is an intimate twin-masted wooden sailing yacht carrying just 6 to 10 suites. With shallow drafts and zero engine drone under wind, Dahabiyas moor at quiet riverside sites larger ships cannot reach—including the cliff tombs of El Kab, the pharaonic sandstone quarries of Gebel el-Silsila, and palm-shaded Nile islands where chefs serve candlelit dinners beside the water.',
      'If you value pools, larger social lounges, and great value, choose a 5-star classic cruise. If you crave silence, bespoke farm-to-table dining, and uncrowded temple timing, a boutique Dahabiya is worth every moment.',
    ],
    tags: ['Nile Cruise', 'Dahabiya', 'Luxor', 'Aswan', 'Planning'],
    translations: {
      ar: {
        title: 'النايل كروز الكلاسيكي أم الذهبية الشراعية: كيف تختار أسلوب إبحارك في النيل؟',
        excerpt:
          'مقارنة عملية بين البواخر النيلية ٥ نجوم والذهبيات الخشبية التقليدية من حيث الهدوء والمسارات والميزانية.',
        content: [
          'يظل الإبحار بين الأقصر وأسوان أجمل طريقة لاكتشاف صعيد مصر، لكن اختيار نوع المركب يصنع فارقًا كبيرًا في إيقاع رحلتك.',
          'تقدم البواخر النيلية ٥ نجوم مساحات رحبة ومسابح علوية ومواعيد إبحار منتظمة تناسب العائلات ومحبي الخدمات الفندقية الكاملة.',
          'أما الذهبية الشراعية الخشبية فتضم ٦ إلى ١٠ أجنحة فقط، وتتيح الرسو في محطات ساحرة لا تصلها السفن الكبيرة مثل مقابر الكاب وجبل السلسلة مع أجواء هادئة ومطبخ طازج.',
        ],
      },
    },
    featured: true,
  },
  {
    slug: 'best-months-to-visit-egypt-weather-red-sea-guide',
    title: 'Best Months to Visit Egypt: Weather, Crowds & Red Sea Water Guide',
    excerpt:
      'A month-by-month breakdown of Nile Valley temperatures, Red Sea snorkeling visibility, desert stargazing seasons, and shoulder-month sweet spots.',
    coverPhotoKey: 'journal-egypt-seasons',
    category: 'Trip Planning',
    readTime: '7 min read',
    publishedAt: '2026-11-24',
    author: 'Karim Abdelrahman',
    authorRole: 'Lead Egyptologist & Route Architect',
    content: [
      'Egypt enjoys sunshine virtually every week of the year, yet regional climates vary sharply between the Mediterranean coast, the Upper Egypt temples, the Western Desert, and the Red Sea reefs.',
      'Peak cultural season runs from October through April. Daytime highs hover between 20°C and 27°C across Cairo, Luxor, and Aswan, making multi-hour temple walks and White Desert or Siwa camping thoroughly comfortable. December and January bring crisp evenings—pack a warm sweater for open-air Nile decks after sunset.',
      'Shoulder months—late September, October, March, and April—often offer the best overall balance: warm enough for effortless Red Sea swimming in Hurghada, Sharm El Sheikh, and Marsa Alam (24°C–27°C water) while monument crowds remain lighter than Christmas and Easter weeks.',
      'Between June and August, Luxor and Aswan afternoons climb above 40°C, so summer travelers thrive by pairing early-morning Cairo visits with breezy Mediterranean Alexandria or long Red Sea reef stays where coastal winds keep resorts refreshing.',
    ],
    tags: ['Best Time to Visit', 'Weather', 'Red Sea', 'Cairo', 'Luxor'],
    translations: {
      ar: {
        title: 'أفضل شهور زيارة مصر: دليل الطقس والزحام وموسم البحر الأحمر',
        excerpt:
          'دليل شامل لدرجات الحرارة في وادي النيل وصفاء مياه البحر الأحمر ومواسم الصحراء الغربية طوال العام.',
        content: [
          'تتمتع مصر بشمس مشرقة على مدار العام، وتُعد الفترة من أكتوبر إلى أبريل الذروة المثالية لزيارة القاهرة والأقصر وأسوان والواحات الصحراوية.',
          'تمثل أشهر الربيع والخريف (مارس وأبريل وأكتوبر) التوازن الأمثل بين دفء مياه البحر الأحمر للسنوركلينج والغوص وبين اعتدال الطقس عند المعابد الأثرية.',
          'أما في الصيف، فيُفضل التخطيط لزيارات مبكرة صباحًا في القاهرة والانطلاق نحو نسيم الإسكندرية ومنتجعات البحر الأحمر.',
        ],
      },
    },
    featured: true,
  },
  {
    slug: 'first-timers-guide-cairo-grand-egyptian-museum',
    title: 'First-Timer’s Guide to Cairo & the Grand Egyptian Museum',
    excerpt:
      'Smart timing, ticket tips, and how to structure your days across Giza Plateau, the Grand Egyptian Museum, Saqqara, and Historic Cairo without burnout.',
    coverPhotoKey: 'cairo-grand-egyptian-museum',
    category: 'Cairo Insider',
    readTime: '6 min read',
    publishedAt: '2026-12-01',
    author: 'Salma El-Sherif',
    authorRole: 'Cairo Heritage Specialist',
    content: [
      'Cairo’s sheer scale can feel exhilarating—and occasionally overwhelming—without thoughtful pacing. The secret to loving Egypt’s capital is grouping neighborhoods geographically so you spend your hours inside monuments rather than in cross-town traffic.',
      'Dedicate one full day to the west side: start at the Giza Plateau right at 8:00 AM while desert shadows sharpen the pyramids’ limestone faces, pause for lunch nearby, and spend the afternoon inside the Grand Egyptian Museum just two kilometers away. Its soaring glass atrium and monumental Grand Staircase allow you to absorb millennia of royal sculpture in climate-controlled comfort.',
      'Give your second day to Saqqara and Dahshur in the morning—where Djoser’s Step Pyramid and the Red Pyramid offer peaceful desert horizons—before exploring Saladin’s Citadel, Coptic Cairo, and the lively artisan workshops of Khan El Khalili in the late afternoon.',
      'Finally, note that Egypt’s major archaeological gates and museums now operate strictly cashless for entry tickets, so carrying a Visa or Mastercard alongside small EGP notes for cafés and tips makes every stop effortless.',
    ],
    tags: ['Cairo', 'Grand Egyptian Museum', 'Giza Pyramids', 'Travel Tips'],
    translations: {
      ar: {
        title: 'دليل الزائر الأول إلى القاهرة والمتحف المصري الكبير',
        excerpt:
          'كيف تنظم أيامك بذكاء بين هضبة الجيزة والمتحف المصري الكبير وسقارة والقاهرة التاريخية دون إرهاق.',
        content: [
          'يكمن سر الاستمتاع بالقاهرة في تقسيم الجولات جغرافيًا لتوفير الوقت والاستمتاع بكل معلم بهدوء.',
          'خصص يومًا كاملاً للضفة الغربية: ابدأ بأهرامات الجيزة في الثامنة صباحًا ثم انتقل بعد الغداء إلى المتحف المصري الكبير المجاور لها.',
          'اجعل اليوم الثاني لاستكشاف سقارة ودهشور الهادئتين صباحًا ثم قلعة صلاح الدين ومجمع الأديان وخان الخليلي عصرًا.',
        ],
      },
    },
    featured: true,
  },
  {
    slug: 'what-to-pack-white-desert-oasis-expedition',
    title: 'What to Pack for an Overnight White Desert & Oasis Expedition',
    excerpt:
      'Essential layering, footwear, camera gear, and comfort tips for 4x4 journeys from Cairo to Bahariya Oasis, the White Desert, and Siwa.',
    coverPhotoKey: 'journal-packing-desert',
    category: 'Desert & Adventure',
    readTime: '5 min read',
    publishedAt: '2026-12-04',
    author: 'Tarek Hassan',
    authorRole: 'Western Desert Expedition Lead',
    content: [
      'Egypt’s Western Desert delivers surreal beauty—volcanic Black Desert cones, shimmering quartz ridges at Crystal Mountain, emerald salt pools in Siwa, and wind-sculpted chalk sculptures glowing white under starlight. Packing smart turns a great overland safari into an effortless one.',
      'Dress in breathable daytime layers (linen or lightweight cotton shirts, UV sunglasses, and a wide-brim hat or cotton scarf) paired with a genuine warm fleece or light down jacket for nightfall. Even when afternoon sunshine hits 25°C, winter desert temperatures drop briskly to 6°C–10°C once the sun disappears.',
      'Bring closed-toe walking shoes for rocky quartz paths, slip-on sandals for camp and salty Siwa lake edges, a compact headlamp with a red-light mode for stargazing, biodegradable wet wipes, and a fully charged power bank for night-sky photography.',
      'Leave hard-shell oversized suitcases at your Cairo hotel—our concierge securely stores your main luggage while you carry a light soft duffel for your 1 to 3-night desert adventure.',
    ],
    tags: ['White Desert', 'Siwa Oasis', 'Packing List', 'Desert Safari'],
    translations: {
      ar: {
        title: 'ماذا تحزم في حقيبتك لرحلة التخييم في الصحراء البيضاء والواحات؟',
        excerpt:
          'قائمة عملية للملابس والأحذية ومستلزمات التصوير لرحلات الدفع الرباعي في الواحات البحرية وسيوة.',
        content: [
          'تتغير درجات الحرارة في الصحراء الغربية بشكل واضح بين النهار الدافئ والليل البارد شتاءً، لذلك يُعد ارتداء طبقات قابلة للتعديل هو الحل الأمثل.',
          'احرص على حمل سترة دافئة لليل، وحذاء مريح للمشي على الصخور، وصندل لعيون المياه وبحيرات الملح في سيوة، وكشاف رأس صغير وشاحن محمول لتصوير النجوم.',
        ],
      },
    },
    featured: false,
  },
  {
    slug: 'navigating-tipping-dress-code-etiquette-in-egypt',
    title: 'Navigating Tipping, Dress Code & Local Etiquette in Egypt with Confidence',
    excerpt:
      'Clear, practical advice on baksheesh norms, respectful attire for mosques and villages, photography courtesy, and Egyptian hospitality customs.',
    coverPhotoKey: 'journal-cairo-etiquette',
    category: 'Culture & Etiquette',
    readTime: '6 min read',
    publishedAt: '2026-12-09',
    author: 'Nadia El-Mansoury',
    authorRole: 'Senior Nile Journey Designer',
    content: [
      'Egyptian hospitality is famously warm—expect genuine smiles, invitations to share mint tea, and proud curiosity about where you travel from. Understanding a few everyday customs helps you navigate every interaction with relaxed confidence.',
      'For clothing, breathable natural fabrics like linen and cotton are ideal. Resort beaches and cruise sun decks are casual, while visiting Historic Cairo mosques, Coptic churches, or rural Upper Egypt villages calls for shoulders and knees comfortably covered; women appreciate keeping a light scarf handy in their daypack.',
      'Tipping (baksheesh) is an ingrained part of Egyptian service culture. Keeping small Egyptian Pound denominations (20, 50, and 100 EGP notes) makes thanking luggage porters, boatmen, and restroom attendants effortless, while private drivers, Egyptologists, and Nile cruise crews are typically tipped at the end of their service according to your satisfaction.',
      'Always ask politely before photographing local artisans or families—most respond warmly when asked first—and accept a polite "La, shukran" (No, thank you) with a smile as your friendly superpower in bustling bazaars.',
    ],
    tags: ['Travel Tips', 'Etiquette', 'Tipping', 'Culture', 'Egypt Guide'],
    translations: {
      ar: {
        title: 'دليل الإتيكيت والملابس وإكراميات السفر في مصر بثقة وراحة',
        excerpt:
          'نصائح عملية واضحة حول آداب الضيافة المصرية والملابس المناسبة للمواقع التراثية والتعامل الودود في الأسواق.',
        content: [
          'تشتهر الضيافة المصرية بالدفء والترحاب الصادق، ومعرفة بعض العادات اليومية البسيطة تجعل تنقلك بين المدن والقرى أكثر سلاسة.',
          'تُعد الأقمشة القطنية والكتانية المريحة مثالية للطقس المشمس، مع مراعاة الملابس المحتشمة عند دخول المساجد والكنائس التاريخية.',
          'يساعد الاحتفاظ بفئات صغيرة من الجنيه المصري على تقديم الإكراميات بسهولة للخدمات اليومية، بينما تُقدَّم مكافآت السائقين والمرشدين وطاقم النايل كروز في ختام الرحلة.',
        ],
      },
    },
    featured: false,
  },
];
