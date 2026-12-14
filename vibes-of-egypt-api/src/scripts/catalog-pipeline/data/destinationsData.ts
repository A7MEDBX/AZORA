import type { CuratedDestination } from '../types';

export const DESTINATIONS_DATA: CuratedDestination[] = [
  {
    slug: 'cairo-giza',
    name: 'Cairo & Giza',
    arabicName: 'القاهرة والجيزة',
    tagline: 'Where Old Kingdom pyramids rise above a living metropolis of domes, souks, and museums',
    category: 'Ancient Wonders',
    coverPhotoKey: 'cairo-giza-pyramids-panoramic',
    heroPhotoKey: 'cairo-giza-pyramids-panoramic',
    galleryPhotoKeys: [
      'cairo-giza-pyramids-panoramic',
      'cairo-sphinx-plateau',
      'cairo-grand-egyptian-museum',
      'cairo-saqqara-step-pyramid',
      'cairo-citadel-muhammad-ali',
      'cairo-khan-el-khalili',
    ],
    startingPrice: 115,
    shortDescription:
      'Stand before the Great Pyramids, explore the Grand Egyptian Museum, and wander medieval alleys lined with brass lanterns.',
    description:
      'Greater Cairo bridges five millennia in a single afternoon. On the limestone plateau of Giza, the pyramids of Khufu, Khafre, and Menkaure anchor the desert horizon beside the Great Sphinx and the vast galleries of the Grand Egyptian Museum. Cross the Nile into Historic Cairo and the rhythm shifts to Mamluk stonework, Coptic sanctuaries, spice-scented passageways in Khan El Khalili, and tranquil evenings along the river.',
    highlights: [
      'Giza Plateau Pyramids & Great Sphinx at early morning light',
      'Grand Egyptian Museum monumental atrium & royal galleries',
      'Saqqara Step Pyramid & Dahshur Red and Bent Pyramids',
      'Citadel of Saladin, Mosque of Muhammad Ali & Coptic Cairo',
      'Khan El Khalili artisan lanes & Nile twilight strolls',
    ],
    bestTimeToVisit: 'October to April',
    practicalInfo: {
      bestSeason: 'October – April (18°C – 26°C daytime)',
      currency: 'Egyptian Pound (EGP); cards widely accepted in hotels & museums',
      climate: 'Dry desert climate with mild winters and warm summer evenings',
      airport: 'Cairo International Airport (CAI) & Sphinx International Airport (SPX)',
      recommendedStay: '3 to 4 nights',
      localTips: [
        'Start Giza Plateau visits by 8:00 AM for cooler temperatures and clear views.',
        'Carry modest shoulder and knee coverage for historic mosques and churches.',
      ],
    },
    translations: {
      ar: {
        name: 'القاهرة والجيزة',
        tagline: 'حيث تعانق أهرامات الدولة القديمة نبض مدينة عامرة بالقباب والأسواق والمتاحف',
        shortDescription:
          'قف أمام الأهرامات الكبرى، واستكشف المتحف المصري الكبير، وتجوّل بين أزقة القاهرة التاريخية المضاءة بالفوانيس النحاسية.',
        description:
          'تجمع القاهرة الكبرى خمسة آلاف عام من التاريخ في مشهد واحد استثنائي. على هضبة الجيزة، تتربع أهرامات خوفو وخفرع ومنكاورع بجوار أبو الهول وقاعات المتحف المصري الكبير، بينما تنقلك ضفاف النيل الشرقية إلى روائع العمارة المملوكية ومجمع الأديان وخان الخليلي.',
        highlights: [
          'أهرامات الجيزة وأبو الهول في ضوء الصباح الباكر',
          'المتحف المصري الكبير وقاعات الآثار الملكية',
          'هرم سقارة المدرج وأهرامات دهشور المائل والأحمر',
          'قلعة صلاح الدين ومسجد محمد علي والقاهرة القبطية',
        ],
      },
    },
    featured: true,
    displayOrder: 1,
  },
  {
    slug: 'luxor',
    name: 'Luxor',
    arabicName: 'الأقصر',
    tagline: 'Ancient Thebes: twin riverbanks of royal tombs, colossal colonnades, and dawn balloons',
    category: 'Ancient Wonders',
    coverPhotoKey: 'luxor-karnak-hypostyle',
    heroPhotoKey: 'luxor-karnak-hypostyle',
    galleryPhotoKeys: [
      'luxor-karnak-hypostyle',
      'luxor-temple-dusk',
      'luxor-valley-of-kings',
      'luxor-hatshepsut-temple',
      'luxor-colossi-memnon',
      'luxor-hot-air-balloons',
    ],
    startingPrice: 145,
    shortDescription:
      'Walk beneath Karnak’s soaring sandstone columns, descend into painted New Kingdom tombs, and drift over green fields at sunrise.',
    description:
      'Once the ceremonial capital of New Kingdom pharaohs, Luxor divides naturally along the Nile into two distinct worlds. On the East Bank, the Avenue of Sphinxes links the sprawling sanctuaries of Karnak with the dusk-lit colonnades of Luxor Temple. Across the river, the Theban hills shelter the Valley of the Kings, Queen Hatshepsut’s terraced cliff temple, and quiet sugarcane villages that awaken each morning beneath floating hot air balloons.',
    highlights: [
      'Great Hypostyle Hall of Karnak & dusk-illuminated Luxor Temple',
      'Painted royal chambers inside the Valley of the Kings',
      'Terraced Mortuary Temple of Hatshepsut at Deir el-Bahari',
      'Sunrise hot air balloon flight across the West Bank',
      'Day excursions north to Dendera and Abydos temples',
    ],
    bestTimeToVisit: 'October to April',
    practicalInfo: {
      bestSeason: 'October – April (sunny skies, crisp mornings)',
      currency: 'Egyptian Pound (EGP); ticket offices require bank cards',
      climate: 'Warm arid Upper Egypt valley; very dry year-round',
      airport: 'Luxor International Airport (LXR) — 1-hour flight from Cairo',
      recommendedStay: '2 to 4 nights (or embarkation for Nile Cruises)',
      localTips: [
        'Visit West Bank tombs at opening hour before midday warmth builds in the canyon.',
        'Reserve an extra ticket for Seti I or Nefertari tombs when open.',
      ],
    },
    translations: {
      ar: {
        name: 'الأقصر',
        tagline: 'طيبة القديمة: ضفتان من المقابر الملكية والأعمدة الشاهقة ومناطيد الفجر',
        shortDescription:
          'سر تحت أعمدة الكرنك العملاقة، واكتشف المقابر الملكية الملونة في وادي الملوك، وحلّق بالمنطاد عند الشروق.',
        description:
          'تُعد الأقصر، عاصمة الدولة الحديثة قديمًا، أكبر متحف مفتوح في العالم. يضم البر الشرقي معبدي الكرنك والأقصر المتصلين بطريق الكباش، بينما يحتضن البر الغربي وادي الملوك ومعبد الملكة حتشبسوت وتمثالي ممنون وسط مشهد ريفي ساحر على ضفاف النيل.',
        highlights: [
          'قاعة الأعمدة الكبرى في الكرنك ومعبد الأقصر ليلاً',
          'المقابر الملكية المزخرفة في وادي الملوك',
          'معبد حتشبسوت المدرج في الدير البحري',
          'رحلة المنطاد الهوائي عند شروق الشمس',
        ],
      },
    },
    featured: true,
    displayOrder: 2,
  },
  {
    slug: 'aswan',
    name: 'Aswan',
    arabicName: 'أسوان',
    tagline: 'Granite river islands, Nubian hospitality, and unhurried sails across Egypt’s golden south',
    category: 'Nile & Nubia',
    coverPhotoKey: 'aswan-philae-temple',
    heroPhotoKey: 'aswan-philae-temple',
    galleryPhotoKeys: [
      'aswan-philae-temple',
      'aswan-felucca-nile',
      'aswan-nubian-village',
      'aswan-elephantine-island',
      'aswan-unfinished-obelisk',
    ],
    startingPrice: 120,
    shortDescription:
      'Glide by wooden felucca past sculpted granite boulders, reach island-bound Philae Temple, and share spiced tea in Nubian villages.',
    description:
      'Where the Nile narrows around smooth black granite outcrops and golden West Bank dunes spill directly toward the water, Aswan moves at its own unhurried tempo. Motorboats cross calm waters to Agilkia Island’s Temple of Isis at Philae, while white-sailed feluccas weave past Elephantine Island and Kitchener’s Botanical Garden. Vibrant Nubian communities add warm color, handcrafted textiles, and memorable hospitality to every stay.',
    highlights: [
      'Island Temple of Isis at Philae reached by private boat',
      'Sunset felucca sailing around Elephantine Island & granite cataracts',
      'Cultural afternoon in the painted Nubian village of Gharb Soheil',
      'Ancient pink-granite quarries & the colossal Unfinished Obelisk',
      'Gateway for overland or flight excursions to Abu Simbel',
    ],
    bestTimeToVisit: 'November to March',
    practicalInfo: {
      bestSeason: 'November – March (warm dry winter sunshine)',
      currency: 'Egyptian Pound (EGP)',
      climate: 'Egypt’s sunniest, driest winter retreat',
      airport: 'Aswan International Airport (ASW) — 1 hr 20 min flight from Cairo',
      recommendedStay: '2 to 3 nights',
      localTips: [
        'Late afternoon brings the calmest wind and best golden light for felucca sails.',
        'Pair Aswan with an early-morning Abu Simbel excursion before flying north.',
      ],
    },
    translations: {
      ar: {
        name: 'أسوان',
        tagline: 'جزر الجرانيت وكرم الضيافة النوبية وإبحار هادئ في جنوب مصر الذهبي',
        shortDescription:
          'أبحر بالفلوكة الشراعية بين صخور الجرانيت، وزر معبد فيلة الساحر، وتذوق الشاي النوبي في قرية غرب سهيل.',
        description:
          'في أقصى جنوب وادي النيل، تنفرد أسوان بمشهد طبيعي أخاذ حيث تعانق الكثبان الذهبية صخور الجرانيت ومياه النيل الصافية. استمتع برحلة قارب إلى معبد إيزيس في جزيرة فيلة، وجولة ثقافية دافئة في القرى النوبية الملونة.',
        highlights: [
          'معبد إيزيس في جزيرة فيلة برحلة قارب خاصة',
          'الإبحار بالفلوكة عند الغروب حول جزيرة الفنتين',
          'زيارة القرية النوبية الملونة في غرب سهيل',
          'المسلة الناقصة ومحاجر الجرانيت الوردي القديمة',
        ],
      },
    },
    featured: true,
    displayOrder: 3,
  },
  {
    slug: 'abu-simbel',
    name: 'Abu Simbel',
    arabicName: 'أبو سمبل',
    tagline: 'Colossal rock-carved temples of Ramesses II and Queen Nefertari beside Lake Nasser',
    category: 'Ancient Wonders',
    coverPhotoKey: 'abu-simbel-great-temple',
    heroPhotoKey: 'abu-simbel-great-temple',
    galleryPhotoKeys: [
      'abu-simbel-great-temple',
      'abu-simbel-nefertari',
      'abu-simbel-lake-nasser',
      'abu-simbel-colossi-detail',
      'abu-simbel-sunrise',
    ],
    startingPrice: 175,
    shortDescription:
      'Witness four towering seated statues of Ramesses II carved straight into Nubian sandstone along the quiet shores of Lake Nasser.',
    description:
      'Perched in Egypt’s deep Nubian south, Abu Simbel delivers one of antiquity’s most awe-inspiring architectural statements. Four twenty-meter statues of Ramesses II guard the cliff-cut entrance to the Great Temple, flanked nearby by an equally refined sanctuary dedicated to Queen Nefertari and the goddess Hathor. Relocated block by block in the 1960s above Lake Nasser, both sanctuaries remain feats of both ancient devotion and modern engineering.',
    highlights: [
      'Twenty-meter seated colossi of Ramesses II fronting the Great Temple',
      'Inner hypostyle reliefs chronicling the Battle of Kadesh',
      'Temple of Hathor & Queen Nefertari carved into adjacent cliffs',
      'Sweeping turquoise vistas across Lake Nasser’s desert shore',
    ],
    bestTimeToVisit: 'October to April',
    practicalInfo: {
      bestSeason: 'October – April (Sun Festival dates: Feb 22 & Oct 22)',
      currency: 'Egyptian Pound (EGP); card payment at temple gates',
      climate: 'Hot, dry desert air; cool early mornings in winter',
      airport: 'Abu Simbel Airport (ABS) — 45 min flight or 3.5-hour road drive from Aswan',
      recommendedStay: 'Full-day private excursion or 1 tranquil overnight',
      localTips: [
        'Overnight guests enjoy serene morning entry before day convoys arrive from Aswan.',
      ],
    },
    translations: {
      ar: {
        name: 'أبو سمبل',
        tagline: 'معابد رمسيس الثاني والملكة نفرتاري المنحوتة في الصخر على ضفاف بحيرة ناصر',
        shortDescription:
          'شاهد التماثيل الأربعة العملاقة لرمسيس الثاني المنحوتة في الجبل الصخري المطل على مياه بحيرة ناصر الهادئة.',
        description:
          'يمثل معبدا أبو سمبل في أقصى جنوب مصر ذروة العمارة الصخرية المصرية القديمة، حيث يحرس أربعة تماثيل ضخمة للملك رمسيس الثاني مدخل المعبد الكبير، وإلى جواره معبد الملكة نفرتاري، بعد أن أُنقذا ونُقلا بدقة هندسية مذهلة فوق بحيرة ناصر.',
        highlights: [
          'التماثيل الجالسة العملاقة لرمسيس الثاني بارتفاع عشرين مترًا',
          'معبد الملكة نفرتاري وحتحور المنحوت في الصخر',
          'إطلالات بانورامية على شواطئ بحيرة ناصر',
        ],
      },
    },
    featured: true,
    displayOrder: 4,
  },
  {
    slug: 'alexandria',
    name: 'Alexandria',
    arabicName: 'الإسكندرية',
    tagline: 'Mediterranean sea breezes, Greco-Roman antiquities, and cosmopolitan coastal heritage',
    category: 'Mediterranean Coast',
    coverPhotoKey: 'alexandria-qaitbay-citadel',
    heroPhotoKey: 'alexandria-qaitbay-citadel',
    galleryPhotoKeys: [
      'alexandria-qaitbay-citadel',
      'alexandria-bibliotheca',
      'alexandria-stanley-bridge',
      'alexandria-roman-theatre',
      'alexandria-montaza-palace',
    ],
    startingPrice: 135,
    shortDescription:
      'Trace Hellenistic history from Qaitbay Citadel and subterranean Roman tombs to the sweeping reading hall of Bibliotheca Alexandrina.',
    description:
      'Curving along twenty kilometers of Mediterranean coastline, Alexandria carries a breezy maritime character distinct from the Nile Valley. Founded by Alexander the Great in 331 BCE, the city layers subterranean Greco-Roman catacombs and the Kom El Dikka amphitheatre alongside the fifteenth-century Citadel of Qaitbay—built atop the ancient Lighthouse foundations—and the striking sunlit granite disc of the modern Bibliotheca Alexandrina.',
    highlights: [
      'Citadel of Qaitbay on the site of the ancient Pharos Lighthouse',
      'Bibliotheca Alexandrina reading hall & rare manuscript museums',
      'Catacombs of Kom El Shoqafa & Roman Amphitheatre of Kom El Dikka',
      'Fresh Mediterranean seafood overlooking the Eastern Harbour',
      'Montaza Royal Gardens & scenic Stanley Bridge Corniche',
    ],
    bestTimeToVisit: 'March to June & September to November',
    practicalInfo: {
      bestSeason: 'Spring & Autumn (mild coastal breezes)',
      currency: 'Egyptian Pound (EGP)',
      climate: 'Mediterranean climate with breezy summers and occasional winter rain',
      airport: 'Borg El Arab Airport (HBE) or 2.5–3 hr private highway drive from Cairo',
      recommendedStay: '1 full day from Cairo or 2 coastal nights',
      localTips: [
        'Note that Bibliotheca Alexandrina closes on Fridays and public holidays.',
      ],
    },
    translations: {
      ar: {
        name: 'الإسكندرية',
        tagline: 'نسيم البحر المتوسط وآثار العصر اليوناني الروماني وسحر الكورنيش العريق',
        shortDescription:
          'اكتشف قلعة قايتباي ومكتبة الإسكندرية العصرية والمسرح الروماني وسط أجواء ساحلية متوسطية خلابة.',
        description:
          'تمتد الإسكندرية على شاطئ البحر المتوسط بروح بحرية فريدة تمزج بين التراث اليوناني والروماني والعمارة الكلاسيكية. تضم المدينة قلعة قايتباي المشيّدة على أنقاض الفنار القديم، ومكتبة الإسكندرية الحديثة، وكوم الشقافة، والمطاعم البحرية المطلة على الميناء الشرقي.',
        highlights: [
          'قلعة قايتباي على موقع منارة الإسكندرية القديمة',
          'مكتبة الإسكندرية ومتاحف المخطوطات',
          'المسرح الروماني وكاتاكومب كوم الشقافة',
          'حدائق قصر المنتزه وكورنيش كوبري ستانلي',
        ],
      },
    },
    featured: true,
    displayOrder: 5,
  },
  {
    slug: 'hurghada',
    name: 'Hurghada',
    arabicName: 'الغردقة',
    tagline: 'Turquoise Red Sea island reefs, private day yachts, and easy access to Luxor’s temples',
    category: 'Red Sea Coast',
    coverPhotoKey: 'hurghada-giftun-island',
    heroPhotoKey: 'hurghada-giftun-island',
    galleryPhotoKeys: [
      'hurghada-giftun-island',
      'hurghada-coral-reef',
      'hurghada-marina-yacht',
      'hurghada-desert-quads',
    ],
    startingPrice: 85,
    shortDescription:
      'Sail out to Giftun Island’s white sandbars, snorkel thriving coral gardens, and unwind along Egypt’s sun-drenched Red Sea riviera.',
    description:
      'Hurghada pairs effortless Red Sea relaxation with vibrant offshore marine parks. Within forty minutes by yacht from Hurghada Marina, sheltered turquoise lagoons around Giftun and Mahmya islands reveal warm, crystal-clear waters teeming with coral gardens and reef fish. Beyond the shoreline, golden Eastern Desert mountain valleys host exhilarating sunset quad drives, while Luxor lies just four hours inland across the desert highway.',
    highlights: [
      'Giftun & Mahmya Island white sandbars and shallow turquoise lagoons',
      'Coral reef snorkeling & PADI diving from private day yachts',
      'Sunset quad biking and Bedouin tea in the Eastern Desert hills',
      'Convenient four-hour private road link to Luxor temples',
    ],
    bestTimeToVisit: 'Year-round (peak: March–May & September–November)',
    practicalInfo: {
      bestSeason: 'Year-round sunshine; sea stays 22°C–28°C',
      currency: 'Egyptian Pound (EGP); cards accepted at resorts & marinas',
      climate: 'Dry coastal sunshine with refreshing Red Sea breezes',
      airport: 'Hurghada International Airport (HRG) — 1-hour flight from Cairo',
      recommendedStay: '3 to 5 nights',
      localTips: [
        'Use reef-safe mineral sunscreen to help protect Red Sea coral ecosystems.',
      ],
    },
    translations: {
      ar: {
        name: 'الغردقة',
        tagline: 'جزر البحر الأحمر الفيروزية واليخوت الخاصة وسهولة الوصول إلى آثار الأقصر',
        shortDescription:
          'أبحر نحو جزيرة الجفتون وشواطئ محمية، واستمتع بالسنوركلينج بين الشعاب المرجانية الخلابة طوال العام.',
        description:
          'تجمع الغردقة بين الاستجمام الشاطئي الراقي والرحلات البحرية الممتعة إلى جزر الجفتون ومحمية ذات المياه الفيروزية الصافية. كما تتيح موقعًا مثاليًا لرحلات السفاري الصحراوية عند الغروب أو الرحلات النهارية الخاصة إلى الأقصر.',
        highlights: [
          'شواطئ جزيرة الجفتون ومحمية ذات الرمال البيضاء',
          'السنوركلينج والغوص بين الشعاب المرجانية النابضة بالحياة',
          'رحلات السفاري الصحراوية بالبيتش باجي عند الغروب',
        ],
      },
    },
    featured: true,
    displayOrder: 6,
  },
  {
    slug: 'sharm-el-sheikh',
    name: 'Sharm El Sheikh',
    arabicName: 'شرم الشيخ',
    tagline: 'Dramatic Sinai coastal reefs, Ras Mohammed marine reserve, and mountain-backed bays',
    category: 'Red Sea Coast',
    coverPhotoKey: 'sharm-ras-mohammed',
    heroPhotoKey: 'sharm-ras-mohammed',
    galleryPhotoKeys: [
      'sharm-ras-mohammed',
      'sharm-soho-coastline',
      'sharm-coral-diving',
      'sharm-white-island',
    ],
    startingPrice: 95,
    shortDescription:
      'Dive steep coral drop-offs at Ras Mohammed National Park, cruise to White Island, and pair reef days with Sinai’s sacred peaks.',
    description:
      'Set at the southern tip of the Sinai Peninsula where rugged desert peaks drop straight into deep cobalt water, Sharm El Sheikh is home to some of the planet’s richest coral reefs. Protected bays inside Ras Mohammed National Park and the Strait of Tiran offer extraordinary underwater visibility for both snorkelers and seasoned divers, complemented by refined beachfront resorts and easy access to Saint Catherine and Mount Sinai.',
    highlights: [
      'Ras Mohammed National Park coral walls & White Island sandbar',
      'Strait of Tiran reefs & luxury beachfront resorts',
      'Night-time Mount Sinai & Saint Catherine Monastery excursions',
      'Year-round warm waters with world-class underwater visibility',
    ],
    bestTimeToVisit: 'Year-round (best: March–June & September–December)',
    practicalInfo: {
      bestSeason: 'Spring, Autumn & mild Winter sunshine',
      currency: 'Egyptian Pound (EGP)',
      climate: 'Warm arid coastal Sinai climate',
      airport: 'Sharm El Sheikh International Airport (SSH) — 1-hour flight from Cairo',
      recommendedStay: '3 to 5 nights',
      localTips: [
        'Ras Mohammed boat cruises include stops at both coral reefs and White Island.',
      ],
    },
    translations: {
      ar: {
        name: 'شرم الشيخ',
        tagline: 'شعاب سيناء البحرية الخلابة ومحمية رأس محمد والخلجان المطلة على الجبال',
        shortDescription:
          'اغص في أعماق محمية رأس محمد وأبحر إلى الجزيرة البيضاء في قلب خليج العقبة والبحر الأحمر.',
        description:
          'تتألق شرم الشيخ في أقصى جنوب سيناء بمحمية رأس محمد البحرية ومضيق تيران حيث تتمتع المياه برؤية واضحة وشعاب مرجانية عالمية، إلى جانب منتجعات فاخرة ورحلات استثنائية نحو سانت كاترين وجبل موسى.',
        highlights: [
          'محمية رأس محمد البحرية والجزيرة البيضاء',
          'شعاب مضيق تيران والغوص والسنوركلينج',
          'رحلات جبل موسى ودير سانت كاترين',
        ],
      },
    },
    featured: false,
    displayOrder: 7,
  },
  {
    slug: 'marsa-alam',
    name: 'Marsa Alam',
    arabicName: 'مرسى علم',
    tagline: 'Untouched southern Red Sea lagoons, sea turtles, and wild dolphin sanctuaries',
    category: 'Red Sea Coast',
    coverPhotoKey: 'marsa-alam-beach-lagoon',
    heroPhotoKey: 'marsa-alam-beach-lagoon',
    galleryPhotoKeys: [
      'marsa-alam-beach-lagoon',
      'marsa-alam-sea-turtle',
      'marsa-alam-dolphins',
      'hurghada-coral-reef',
    ],
    startingPrice: 110,
    shortDescription:
      'Swim gently alongside green sea turtles at Abu Dabbab, snorkel Sataya Dolphin House, and enjoy serene untouched beaches.',
    description:
      'Farther south along Egypt’s Red Sea coast, Marsa Alam rewards travelers seeking quiet beaches and pristine marine life away from crowded boardwalks. Seagrass meadows in Abu Dabbab Bay host resident green sea turtles and the occasional shy dugong, while offshore excursions reach the crescent reef of Sataya—known as Dolphin House—and the powdery turquoise shallows of Sharm El Luli inside Wadi El Gemal National Park.',
    highlights: [
      'Green sea turtles & seagrass meadows in Abu Dabbab Bay',
      'Sataya Reef (Dolphin House) wild spinner dolphin lagoon',
      'Sharm El Luli pristine white-sand lagoon in Wadi El Gemal',
      'Uncrowded eco-luxury coastal retreats and house reefs',
    ],
    bestTimeToVisit: 'March to November (pleasant even in winter)',
    practicalInfo: {
      bestSeason: 'March – June & September – November',
      currency: 'Egyptian Pound (EGP)',
      climate: 'Warm southern Red Sea climate year-round',
      airport: 'Marsa Alam International Airport (RMF)',
      recommendedStay: '3 to 5 nights',
      localTips: [
        'Always maintain a respectful distance from wild sea turtles and dolphins.',
      ],
    },
    translations: {
      ar: {
        name: 'مرسى علم',
        tagline: 'بحيرات البحر الأحمر الجنوبية البكر وملاذ السلاحف البحرية والدلافين البرية',
        shortDescription:
          'اسبح بسلام بالقرب من السلاحف الخضراء في أبو دباب وشاهد الدلافين في بيت الدلافين بشعاب صمداي وسطايا.',
        description:
          'تُعد مرسى علم جنة عشاق الطبيعة البحرية الهادئة على ساحل البحر الأحمر الجنوبي، حيث تشتهر بخليج أبو دباب ومحمية وادي الجمال وشاطئ شرم اللولي وشعاب سطايا الطبيعية.',
        highlights: [
          'السلاحف البحرية الخضراء في خليج أبو دباب',
          'شعاب سطايا (بيت الدلافين) في المياه الفيروزية',
          'شاطئ شرم اللولي البكر في محمية وادي الجمال',
        ],
      },
    },
    featured: false,
    displayOrder: 8,
  },
  {
    slug: 'siwa-oasis',
    name: 'Siwa Oasis',
    arabicName: 'واحة سيوة',
    tagline: 'Emerald salt lakes, mud-brick Shali Fortress, and endless dunes of the Great Sand Sea',
    category: 'Desert & Oases',
    coverPhotoKey: 'siwa-salt-lakes',
    heroPhotoKey: 'siwa-salt-lakes',
    galleryPhotoKeys: [
      'siwa-salt-lakes',
      'siwa-shali-fortress',
      'siwa-great-sand-sea',
      'siwa-palm-groves',
    ],
    startingPrice: 165,
    shortDescription:
      'Float weightlessly in crystal-blue salt pools, climb historic kershef fortress ruins, and watch sunset across the Great Sand Sea.',
    description:
      'Deep in Egypt’s northwestern desert near the Libyan border, Siwa Oasis feels like a serene world apart. Hundreds of thousands of date palms and olive groves flourish beside natural mineral springs, emerald hyper-saline lakes, and the honeycombed salt-mud ruins of thirteenth-century Shali Fortress. Visit the Oracle Temple where Alexander the Great once sought prophecy, then ride 4x4 cruisers into the towering golden waves of the Great Sand Sea.',
    highlights: [
      'Effortless floating in vivid turquoise Siwa salt lakes',
      'Historic kershef mud-brick labyrinth of Shali Fortress',
      'Temple of the Oracle of Amun & Cleopatra’s Spring',
      '4x4 dune adventure and sunset tea in the Great Sand Sea',
    ],
    bestTimeToVisit: 'October to April',
    practicalInfo: {
      bestSeason: 'October – April (avoid peak July–August desert heat)',
      currency: 'Egyptian Pound (EGP); bring cash as ATMs are limited',
      climate: 'Crisp winter nights and warm, dry sunlit days',
      airport: 'Private road journey from Alexandria (~6 hrs) or Cairo (~8 hrs via Marsa Matrouh)',
      recommendedStay: '3 nights',
      localTips: [
        'Pack light layers for cool desert nights and sandals for salty lake edges.',
      ],
    },
    translations: {
      ar: {
        name: 'واحة سيوة',
        tagline: 'بحيرات الملح الزمردية وقلعة شالي الأثرية وكثبان بحر الرمال الأعظم',
        shortDescription:
          'اطفُ بسهولة في بحيرات الملح الفيروزية، وتأمل غروب الشمس من قلعة شالي وكثبان بحر الرمال الأعظم.',
        description:
          'تقع واحة سيوة في عمق الصحراء الغربية بتراث أمازيغي مصري فريد، وتجمع بين بحيرات الملح الصافية وعيون المياه الطبيعية الدافئة ومعبد وحي آمون وأطلال قلعة شالي المبنية بالكرشيف.',
        highlights: [
          'الطفو في بحيرات الملح الفيروزية الصافية',
          'أطلال قلعة شالي القديمة ومعبد وحي آمون',
          'سفاري الدفع الرباعي في بحر الرمال الأعظم',
        ],
      },
    },
    featured: true,
    displayOrder: 9,
  },
  {
    slug: 'bahariya-white-desert',
    name: 'Bahariya & White Desert',
    arabicName: 'الواحات البحرية والصحراء البيضاء',
    tagline: 'Surreal wind-carved chalk sculptures, volcanic Black Desert hills, and starry Bedouin camps',
    category: 'Desert & Oases',
    coverPhotoKey: 'white-desert-chalk-rocks',
    heroPhotoKey: 'white-desert-chalk-rocks',
    galleryPhotoKeys: [
      'white-desert-chalk-rocks',
      'white-desert-sunset',
      'black-desert-volcanic',
      'white-desert-crystal-mountain',
      'white-desert-stargazing',
    ],
    startingPrice: 195,
    shortDescription:
      'Journey 4–5 hours southwest of Cairo from volcanic Black Desert cones and Crystal Mountain to surreal chalk monoliths under Milky Way skies.',
    description:
      'Few landscapes on earth shift as dramatically in a single afternoon as the route from Bahariya Oasis to White Desert National Park. Begin amid the dark iron-dusted volcanic mounds of the Black Desert, stop at shimmering quartz veins along Crystal Mountain, and descend into valleys of gleaming white limestone sculpted by wind into mushrooms, spires, and monoliths. As dusk turns the chalk rose-gold, Bedouin guides prepare dinner over glowing coals beneath unpolluted desert stars.',
    highlights: [
      'Wind-sculpted chalk mushroom & chicken formations of White Desert',
      'Dark volcanic hills of the Black Desert & El Haiz Oasis',
      'Quartz crystal ridge of Crystal Mountain & Agabat Valley dunes',
      'Private Bedouin campfire dinner & stargazing overnight camp',
    ],
    bestTimeToVisit: 'October to April',
    practicalInfo: {
      bestSeason: 'October – April (crisp starlit nights)',
      currency: 'Egyptian Pound (EGP)',
      climate: 'Dry desert air; winter night temperatures drop to 6°C–10°C',
      airport: '4 to 5-hour private transfer from Cairo to Bahariya Oasis, then 4x4 into the park',
      recommendedStay: '1 to 2 nights camping + Bahariya lodge',
      localTips: [
        'Bring a warm fleece jacket for night stargazing even after a sunny 24°C afternoon.',
      ],
    },
    translations: {
      ar: {
        name: 'الواحات البحرية والصحراء البيضاء',
        tagline: 'تشكيلات الطباشير المنحوتة بالرياح وتلال الصحراء السوداء ومخيمات النجوم',
        shortDescription:
          'انطلق من القاهرة في رحلة ٤–٥ ساعات إلى الصحراء السوداء وجبل الكريستال والتخييم تحت سماء الصحراء البيضاء المرصعة بالنجوم.',
        description:
          'تقدم محمية الصحراء البيضاء والواحات البحرية تجربة صحراوية لا مثيل لها عالميًا؛ بدءًا من التلال البركانية الداكنة في الصحراء السوداء وجبل الكريستال، وصولاً إلى الصخور الطباشيرية البيضاء المضيئة تحت ضوء القمر والنجوم.',
        highlights: [
          'صخور الفطر والتشكيلات الطباشيرية في الصحراء البيضاء',
          'تلال الصحراء السوداء وجبل الكريستال ووادي العقبات',
          'عشاء بدوي حول النار ومراقبة النجوم في المخيم الصحراوي',
        ],
      },
    },
    featured: true,
    displayOrder: 10,
  },
  {
    slug: 'sinai-dahab',
    name: 'Sinai & Dahab',
    arabicName: 'سيناء ودهب',
    tagline: 'Bohemian Gulf of Aqaba lagoons, granite desert canyons, and sunrise atop Mount Sinai',
    category: 'Sinai & Adventure',
    coverPhotoKey: 'dahab-blue-hole-lagoon',
    heroPhotoKey: 'dahab-blue-hole-lagoon',
    galleryPhotoKeys: [
      'dahab-blue-hole-lagoon',
      'sinai-mount-sinai-sunrise',
      'sinai-st-catherine-monastery',
      'sinai-colored-canyon',
      'dahab-seafront-promenade',
    ],
    startingPrice: 125,
    shortDescription:
      'Snorkel Dahab’s sheltered reefs, trek granite canyons with Bedouin hosts, and greet dawn from the summit of Mount Sinai above Saint Catherine.',
    description:
      'Where South Sinai’s rugged granite massif meets the calm Gulf of Aqaba, Dahab and the high interior around Saint Catherine deliver Egypt’s finest blend of laid-back coastal living and mountain adventure. Spend mornings floating over vibrant shore reefs at the Lagoon and Three Pools, explore striped sandstone corridors in the desert canyons, and ascend Mount Sinai before daybreak before visiting the sixth-century Saint Catherine Monastery below.',
    highlights: [
      'Dahab Lagoon, Blue Hole coastal reef & Three Pools snorkeling',
      'Pre-dawn Mount Sinai summit climb & panoramic granite sunrise',
      'UNESCO-listed Saint Catherine Monastery & historic manuscript library',
      '4x4 canyon walks and Bedouin hospitality in South Sinai',
    ],
    bestTimeToVisit: 'March to May & September to November',
    practicalInfo: {
      bestSeason: 'Spring & Autumn (pleasant for both hiking & reef swimming)',
      currency: 'Egyptian Pound (EGP)',
      climate: 'Warm coastal Dahab; cool mountain air at Saint Catherine (1,580m elevation)',
      airport: 'Sharm El Sheikh Airport (SSH) — 1 hr 15 min scenic drive to Dahab',
      recommendedStay: '3 to 4 nights',
      localTips: [
        'Pack sturdy trail shoes and a warm jacket for the pre-dawn Mount Sinai ascent.',
      ],
    },
    translations: {
      ar: {
        name: 'سيناء ودهب',
        tagline: 'بحيرات خليج العقبة الساحرة والأودية الصخرية وشروق الشمس فوق جبل موسى',
        shortDescription:
          'استمتع بالسنوركلينج في دهب، واستكشف أودية سيناء الملونة، وشاهد شروق الشمس من قمة جبل موسى ودير سانت كاترين.',
        description:
          'تمزج دهب وجنوب سيناء بين بساطة البحر الهادئ ومغامرة الجبال الشاهقة، بدءًا من الشعاب المرجانية القريبة من الشاطئ في اللاجونا والبلو هول، وصولاً إلى دير سانت كاترين التاريخي وصعود جبل موسى عند الفجر.',
        highlights: [
          'السنوركلينج في لاجونا دهب والبلو هول',
          'صعود جبل موسى لمشاهدة شروق الشمس البانورامي',
          'دير سانت كاترين المدرج على قائمة اليونسكو',
        ],
      },
    },
    featured: false,
    displayOrder: 11,
  },
];
