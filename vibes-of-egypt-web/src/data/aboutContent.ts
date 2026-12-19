export type AboutLocale = 'en' | 'ar';

export interface AboutTrustItem {
  id: 'license' | 'private' | 'concierge' | 'coverage';
  label: string;
}

export interface AboutEthosCard {
  id: 'mission' | 'vision' | 'promise';
  tag: string;
  title: string;
  description: string;
}

export interface AboutProcessStep {
  number: string;
  title: string;
  description: string;
}

export interface AboutPillar {
  id: 'curation' | 'guides' | 'fleet' | 'care';
  number: string;
  title: string;
  description: string;
  standard: string;
}

export interface AboutTravelerStyle {
  id: 'couples' | 'families' | 'scholars' | 'explorers';
  tag: string;
  title: string;
  description: string;
  highlights: string[];
}

export interface AboutRegion {
  id: 'nile-valley' | 'nile-cruises' | 'western-desert' | 'red-sea-sinai';
  tag: string;
  title: string;
  summary: string;
  places: string[];
  ctaLabel: string;
  ctaHref: string;
}

export interface AboutMetric {
  value: string;
  label: string;
}

export interface AboutCommitment {
  id: 'artisans' | 'hosts' | 'reefs' | 'monuments';
  title: string;
  description: string;
}

export interface AboutPageCopy {
  meta: {
    title: string;
    description: string;
  };
  hero: {
    overline: string;
    title: string;
    subtitle: string;
  };
  trustBar: AboutTrustItem[];
  story: {
    overline: string;
    heading: string;
    paragraphs: string[];
    quote: string;
    quoteAttribution: string;
    highlights: string[];
    imageAlt: string;
    imageBadge: string;
    imageCaption: string;
  };
  ethos: {
    overline: string;
    heading: string;
    items: AboutEthosCard[];
  };
  process: {
    overline: string;
    heading: string;
    subtitle: string;
    steps: AboutProcessStep[];
  };
  pillars: {
    overline: string;
    heading: string;
    subtitle: string;
    items: AboutPillar[];
  };
  travelerStyles: {
    overline: string;
    heading: string;
    subtitle: string;
    items: AboutTravelerStyle[];
  };
  regions: {
    overline: string;
    heading: string;
    subtitle: string;
    allTabLabel: string;
    items: AboutRegion[];
  };
  gallery: {
    overline: string;
    heading: string;
    subtitle: string;
    captions: string[];
  };
  metrics: {
    overline: string;
    heading: string;
    items: AboutMetric[];
  };
  responsible: {
    overline: string;
    heading: string;
    intro: string;
    imageAlt: string;
    imageCaption: string;
    commitments: AboutCommitment[];
  };
  office: {
    overline: string;
    heading: string;
    description: string;
    licenseLabel: string;
    addressLabel: string;
    addressValue: string;
    phoneLabel: string;
    emailLabel: string;
    hoursLabel: string;
    hoursValue: string;
    contactCta: string;
  };
  cta: {
    overline: string;
    heading: string;
    subtitle: string;
    packagesLabel: string;
    cruisesLabel: string;
    tailorMadeLabel: string;
  };
}

export interface AboutMediaConfig {
  storyFeature: string;
  responsibleFeature: string;
  regionImages: Record<AboutRegion['id'], string>;
  galleryStrip: string[];
}

export const ABOUT_MEDIA: AboutMediaConfig = {
  storyFeature:
    'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1600/v1797679233/vibes-of-egypt/about/story-editorial.jpg',
  responsibleFeature:
    'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1600/v1797679245/vibes-of-egypt/about/responsible-heritage.jpg',
  regionImages: {
    'nile-valley':
      'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1200/v1797151605/vibes-of-egypt/destinations/cairo-giza-pyramids-panoramic.jpg',
    'nile-cruises':
      'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1200/v1797152980/vibes-of-egypt/cruises/cruise-dahabiya-sails.jpg',
    'western-desert':
      'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1200/v1797153463/vibes-of-egypt/experiences/white-desert-stargazing.jpg',
    'red-sea-sinai':
      'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1200/v1797153033/vibes-of-egypt/destinations/hurghada-giftun-island.jpg',
  },
  galleryStrip: [
    'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1400/v1797151843/vibes-of-egypt/experiences/luxor-hot-air-balloons.jpg',
    'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1400/v1797151885/vibes-of-egypt/destinations/aswan-felucca-nile.jpg',
    'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1400/v1797151794/vibes-of-egypt/destinations/luxor-karnak-hypostyle.jpg',
    'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1400/v1797153197/vibes-of-egypt/destinations/siwa-salt-lakes.jpg',
  ],
};

export const ABOUT_CONTENT: Record<AboutLocale, AboutPageCopy> = {
  en: {
    meta: {
      title: 'About Vibes of Egypt — Our Story, Philosophy & Bespoke Travel House',
      description:
        'Discover Vibes of Egypt: a licensed Cairo bespoke travel house connecting ancient heritage, Nile voyages, Western Desert expeditions, and Red Sea escapes with modern luxury and local expertise.',
    },
    hero: {
      overline: 'OUR STORY',
      title: 'Crafting Unforgettable Journeys Across Timeless Egypt',
      subtitle:
        'Vibes of Egypt is a licensed Egyptian bespoke travel house connecting five millennia of living heritage, serene Nile voyages, Western Desert expeditions, and Red Sea escapes with contemporary luxury and authentic local expertise.',
    },
    trustBar: [
      { id: 'license', label: 'Egyptian Ministry of Tourism Lic. #2948' },
      { id: 'private', label: '100% Private Egyptologist-Led Tours' },
      { id: 'concierge', label: '24/7 Dedicated Cairo Concierge' },
      { id: 'coverage', label: 'End-to-End Across 21 Destinations' },
    ],
    story: {
      overline: 'WHY VIBES OF EGYPT',
      heading: 'Where Five Millennia of Heritage Meet Quiet, Thoughtful Luxury',
      paragraphs: [
        'Vibes of Egypt was founded in Cairo on a simple conviction: Egypt deserves to be experienced at a human, unhurried rhythm. Rather than rushing travelers through crowded tour buses and rigid schedules, we design thoughtfully paced private itineraries—from quiet sunrise walks on the Giza Plateau and scholar-led days in Luxor to intimate wooden Dahabiya sails, White Desert 4x4 camps, and serene Red Sea marine excursions.',
        'Every journey is anchored in authentic local storytelling. We work exclusively with handpicked, university-accredited Egyptologists, seasoned Nile captains, and trusted Nubian, Bedouin, and coastal hosts who bring both deep historical scholarship and genuine Egyptian warmth to every encounter.',
        'From your first inquiry to your final airport farewell, our planning is transparent and entirely tailor-made—combining five-star comfort, punctual logistics, and lasting respect for Egypt’s living communities and fragile natural ecosystems.',
      ],
      quote:
        '“True luxury in Egypt is not rushing from monument to monument—it is standing in quiet golden light with a historian who turns carved stone into living human memory.”',
      quoteAttribution: '— The Curatorial Team, Vibes of Egypt (Cairo)',
      highlights: [
        'Authentic local storytelling',
        'Handpicked guides & Nile crews',
        'Transparent tailor-made planning',
        'Respect for communities & ecosystems',
      ],
      imageAlt:
        'Accredited Egyptian Egyptologist sharing carved temple history with private travelers during golden hour overlooking the Nile Valley',
      imageBadge: 'Cairo-Based Luxury Travel House • Lic. #2948',
      imageCaption: 'Private Egyptologist-led discovery • Nile Valley',
    },
    ethos: {
      overline: 'OUR PHILOSOPHY',
      heading: 'Mission, Vision & Guest Promise',
      items: [
        {
          id: 'mission',
          tag: '01 • Mission',
          title: 'Elevating Cultural Travel in Egypt',
          description:
            'To transform every journey across Egypt into an intimate, deeply enriching dialogue with five millennia of civilization—delivered through private pacing, scholarly guidance, and effortless five-star hospitality.',
        },
        {
          id: 'vision',
          tag: '02 • Vision',
          title: 'The Benchmark for Responsible Luxury',
          description:
            'To stand as Egypt’s most trusted bespoke travel house, uniting authentic local guardianship, boutique river and desert experiences, and transparent modern service standards.',
        },
        {
          id: 'promise',
          tag: '03 • Promise',
          title: 'Clarity, Privacy & 24/7 Human Care',
          description:
            'Zero hidden fees, zero crowded group buses, and zero guesswork—every airport arrival, domestic flight, private transfer, and site visit is personally coordinated by our Cairo concierge desk.',
        },
      ],
    },
    process: {
      overline: 'HOW WE CRAFT YOUR JOURNEY',
      heading: 'From First Conversation to Effortless Arrival',
      subtitle:
        'Every Vibes of Egypt itinerary follows a clear, collaborative four-step curation process designed around your personal rhythm.',
      steps: [
        {
          number: '01',
          title: 'Personal Consultation',
          description:
            'Share your travel dates, party size, pace, and wish list—whether iconic pyramids, a quiet Dahabiya sail, or a desert and Red Sea escape.',
        },
        {
          number: '02',
          title: 'Tailor-Made Blueprint',
          description:
            'Our Cairo travel designers craft a detailed day-by-day proposal with curated hotels, vessel options, private guides, and clear pricing.',
        },
        {
          number: '03',
          title: 'White-Glove Logistics',
          description:
            'We coordinate domestic flights, overnight sleeper rail, VIP airport meet-and-assist, private vehicles, and special temple or tomb access.',
        },
        {
          number: '04',
          title: '24/7 On-Ground Care',
          description:
            'Travel with complete peace of mind backed by your licensed Egyptologist guide and our round-the-clock Zamalek concierge operations team.',
        },
      ],
    },
    pillars: {
      overline: 'WHAT SETS US APART',
      heading: 'Four Pillars of the Vibes of Egypt Standard',
      subtitle:
        'Every itinerary we design balances academic depth, effortless logistics, and genuine Egyptian hospitality.',
      items: [
        {
          id: 'curation',
          number: '01',
          title: 'Bespoke Private Curation',
          description:
            'Flexible pacing, private climate-controlled transfers, and custom itineraries crafted around solo travelers, couples, families, and small private groups.',
          standard: '100% Private Vehicles & Flexible Pacing',
        },
        {
          id: 'guides',
          number: '02',
          title: 'Licensed Egyptologists & Local Hosts',
          description:
            'University-accredited historians who illuminate every relief and temple, paired with authentic Nubian, desert, and coastal hospitality.',
          standard: 'Accredited Multilingual Scholars',
        },
        {
          id: 'fleet',
          number: '03',
          title: 'Curated Fleet & Desert Camps',
          description:
            'Hand-selected 5-star Nile cruisers and traditional boutique Dahabiyas, alongside intimate Western Desert stargazing camps and Red Sea yachts.',
          standard: 'Vetted 5★ Vessels & Boutique Camps',
        },
        {
          id: 'care',
          number: '04',
          title: 'Seamless End-to-End Care',
          description:
            'Domestic flights, overnight sleeper rail coordination, VIP airport meet-and-assist, entry logistics, and responsive 24/7 on-ground support.',
          standard: '24/7 Cairo Concierge Operations',
        },
      ],
    },
    travelerStyles: {
      overline: 'WHO TRAVELS WITH US',
      heading: 'Tailored Around Every Style of Explorer',
      subtitle:
        'No two travelers share the same curiosity or rhythm—here is how our curators shape Egypt around you.',
      items: [
        {
          id: 'couples',
          tag: 'Romance & Privacy',
          title: 'Couples & Honeymooners',
          description:
            'Private candlelit island dinners beside a moored Dahabiya, Nile-view suites, sunrise balloon flights over Luxor, and tranquil Red Sea lagoons.',
          highlights: ['Private Dahabiya cabins', 'Sunset felucca high tea', 'Suite & dining upgrades'],
        },
        {
          id: 'families',
          tag: 'Multi-Generational',
          title: 'Families & Private Groups',
          description:
            'Storyteller guides who captivate young explorers and adults alike, spacious private vehicles, relaxed daily timing, and kid-friendly Red Sea finales.',
          highlights: ['Flexible family pacing', 'Interactive storytelling', 'Seamless door-to-door transfers'],
        },
        {
          id: 'scholars',
          tag: 'Deep Heritage',
          title: 'History & Archaeology Lovers',
          description:
            'Extended time at Saqqara, Dahshur, Dendera, Abydos, the Grand Egyptian Museum, and Luxor’s royal West Bank tombs with senior Egyptologists.',
          highlights: ['Early-morning site timing', 'Off-the-beaten-path temples', 'In-depth epigraphic context'],
        },
        {
          id: 'explorers',
          tag: 'Adventure & Comfort',
          title: 'Luxury Explorers & Solo Travelers',
          description:
            'Confident, seamless solo and small-group travel with VIP tarmac meet-and-assist, private 4x4 White Desert camps, Siwa salt lakes, and Sinai trails.',
          highlights: ['VIP airport assistance', 'Trusted local companions', 'Desert & marine expeditions'],
        },
      ],
    },
    regions: {
      overline: 'SIGNATURE JOURNEY REGIONS',
      heading: 'Four Iconic Corridors Across Egypt',
      subtitle:
        'From monumental antiquity along the Nile to wind-sculpted desert horizons and coral-fringed seas, we operate directly across Egypt’s most remarkable landscapes.',
      allTabLabel: 'All Corridors',
      items: [
        {
          id: 'nile-valley',
          tag: 'Antiquity & Heritage',
          title: 'Nile Valley & Upper Egypt',
          summary:
            'Walk through the architectural heart of ancient civilization with private Egyptologist guidance, timed for quiet light and contemplative access.',
          places: ['Cairo', 'Giza', 'Saqqara', 'Luxor', 'Aswan', 'Abu Simbel'],
          ctaLabel: 'Explore Destinations',
          ctaHref: '/destinations',
        },
        {
          id: 'nile-cruises',
          tag: 'River Voyages',
          title: 'Nile Cruises & Dahabiyas',
          summary:
            'Drift between Luxor, Aswan, and Lake Nasser aboard 5-star river cruisers or slow-sail boutique Dahabiyas mooring beside secluded riverbank temples.',
          places: ['3-, 4- & 7-Night Cruises', 'Lake Nasser', 'Boutique Dahabiyas', 'Esna to Aswan'],
          ctaLabel: 'Explore Nile Cruises',
          ctaHref: '/nile-cruises',
        },
        {
          id: 'western-desert',
          tag: 'Wilderness & Oases',
          title: 'Western Desert & Oases',
          summary:
            'Venture by private 4x4 into surreal chalk sculptures, volcanic black peaks, emerald salt lakes, and Bedouin stargazing camps far from the city.',
          places: ['Bahariya Oasis', 'White & Black Desert', 'Siwa Oasis', 'Fayoum'],
          ctaLabel: 'Explore Desert Tours',
          ctaHref: '/tours',
        },
        {
          id: 'red-sea-sinai',
          tag: 'Coast & Mountains',
          title: 'Red Sea & Sinai',
          summary:
            'Unwind beside vibrant coral gardens, turquoise lagoons, and sacred mountain trails—ideal as a serene finale after Upper Egypt.',
          places: ['Hurghada', 'Marsa Alam', 'Sharm El Sheikh', 'Dahab', 'Saint Catherine'],
          ctaLabel: 'Explore Experiences',
          ctaHref: '/experiences',
        },
      ],
    },
    metrics: {
      overline: 'BY THE NUMBERS',
      heading: 'Our Curated Egyptian Portfolio',
      items: [
        { value: '21', label: 'Curated Egyptian Destinations' },
        { value: '22', label: 'Private & Heritage Day Tours' },
        { value: '13', label: 'Multi-Day Curated Packages' },
        { value: '10', label: 'Nile Cruises & Dahabiya Voyages' },
        { value: '16', label: 'Signature Experiences' },
      ],
    },
    gallery: {
      overline: 'MOMENTS ACROSS EGYPT',
      heading: 'A Visual Prelude to Your Journey',
      subtitle:
        'From sunrise balloons drifting over Luxor and golden felucca sails in Aswan to ancient Karnak colonnades and the emerald salt lakes of Siwa.',
      captions: [
        'Sunrise Hot Air Balloons Over Luxor West Bank',
        'Golden-Hour Felucca Sailing on the Nile in Aswan',
        'The Great Hypostyle Hall of Karnak Temple',
        'Turquoise Mineral Salt Lakes of Siwa Oasis',
      ],
    },
    responsible: {
      overline: 'RESPONSIBLE TRAVEL & CULTURAL RESPECT',
      heading: 'Traveling With Care for People, Craft & Place',
      intro:
        'True luxury leaves the places it visits stronger than it found them. Across every route, Vibes of Egypt partners directly with local communities and follows strict environmental and heritage-preservation standards.',
      imageAlt:
        'Traditional Nubian artisan workshop terrace overlooking the tranquil Nile and granite boulders near Aswan',
      imageCaption: 'Supporting living Nubian & Bedouin craftsmanship • Aswan',
      commitments: [
        {
          id: 'artisans',
          title: 'Supporting Local Artisans',
          description:
            'We prioritize family-run workshops, traditional weavers, and authentic Egyptian craft studios so traveler spending directly benefits local livelihoods.',
        },
        {
          id: 'hosts',
          title: 'Nubian & Bedouin Partnerships',
          description:
            'Our Upper Egypt village visits and Western Desert camps are hosted in fair, respectful partnership with Nubian families and Bedouin desert guides.',
        },
        {
          id: 'reefs',
          title: 'Red Sea Marine Etiquette',
          description:
            'Every snorkeling, diving, and yacht charter enforces reef-safe practices—no touching coral, no feeding marine life, and zero single-use plastics at sea.',
        },
        {
          id: 'monuments',
          title: 'Preserving Historic Sites',
          description:
            'Our Egyptologists champion low-impact monument visits, respecting conservation guidelines inside royal tombs, temples, and protected desert reserves.',
        },
      ],
    },
    office: {
      overline: 'CAIRO HEADQUARTERS & CREDENTIALS',
      heading: 'Licensed, Local & Always Within Reach',
      description:
        'Our Zamalek, Cairo operations desk coordinates every flight, river sailing, private driver, and Egyptologist guide directly on the ground—giving you immediate human support before and throughout your stay in Egypt.',
      licenseLabel: 'Egyptian Ministry of Tourism License #2948',
      addressLabel: 'Cairo Office',
      addressValue: '26th of July Corridor, Zamalek, Cairo, Egypt',
      phoneLabel: 'Direct Concierge & WhatsApp',
      emailLabel: 'Reservations & Curators',
      hoursLabel: 'Support Hours',
      hoursValue: '24/7 On-Ground Concierge • Office Sun–Thu, 9:00 AM – 7:00 PM EET',
      contactCta: 'Speak With Our Cairo Desk',
    },
    cta: {
      overline: 'BEGIN YOUR JOURNEY',
      heading: 'Ready to Design Your Private Egyptian Story?',
      subtitle:
        'Browse our signature multi-day itineraries and Nile voyages, or collaborate directly with our Cairo curators on a completely bespoke journey.',
      packagesLabel: 'Explore Packages',
      cruisesLabel: 'Nile Cruises',
      tailorMadeLabel: 'Tailor-Made Inquiry',
    },
  },
  ar: {
    meta: {
      title: 'من نحن — فايبز أوف إيجيبت | حكايتنا وفلسفة السفر الفاخر في مصر',
      description:
        'تعرّف على فايبز أوف إيجيبت: دار سفر مصرية مرخّصة متخصصة في الرحلات الخاصة الفاخرة، تجمع بين التراث العريق، ورحلات النيل والدهبيات، ومغامرات الصحراء الغربية والبحر الأحمر.',
    },
    hero: {
      overline: 'حكايتنا',
      title: 'نصنع رحلات لا تُنسى عبر مصر الخالدة',
      subtitle:
        '«فايبز أوف إيجيبت» دار سفر مصرية مرخّصة متخصصة في تصميم الرحلات الفاخرة، نجمع فيها بين عراقة خمسة آلاف عام من التاريخ، وهدوء الإبحار في النيل، ومغامرات الصحراء الغربية، وجمال البحر الأحمر، برفاهية عصرية وخبرة محلية أصيلة.',
    },
    trustBar: [
      { id: 'license', label: 'ترخيص وزارة السياحة المصرية رقم 2948' },
      { id: 'private', label: 'جولات خاصة 100% برفقة خبراء المصريات' },
      { id: 'concierge', label: 'فريق كونسيرج بالقاهرة على مدار الساعة 24/7' },
      { id: 'coverage', label: 'تغطية متكاملة عبر 21 وجهة مصرية' },
    ],
    story: {
      overline: 'لماذا فايبز أوف إيجيبت',
      heading: 'حيث يلتقي عبق خمسة آلاف عام بفخامة هادئة ومُتقنة',
      paragraphs: [
        'انطلقت «فايبز أوف إيجيبت» من القاهرة بقناعة راسخة بأن مصر تستحق أن تُعاش بإيقاع إنساني هادئ ومُتأنٍّ. بدلاً من الجداول المزدحمة والرحلات الجماعية السريعة، نصمّم برامج خاصة مدروسة بعناية—من جولات شروق الشمس عند أهرامات الجيزة والأيام الأثرية في الأقصر، إلى الإبحار الهادئ على متن الدهبيات الخشبية، ومخيمات الدفع الرباعي في الصحراء البيضاء، والرحلات البحرية في البحر الأحمر.',
        'ترتكز كل رحلة نُصمّمها على السرد المحلي الأصيل. نعمل حصرياً مع نخبة من المرشدين المتخصصين في علم المصريات، وقباطنة النيل ذوي الخبرة، ومضيافين موثوقين في النوبة والصحراء والسواحل، ليجمعوا بين العمق المعرفي وكرم الضيافة المصرية الأصيلة.',
        'منذ لحظة تواصلك الأولى وحتى وداعك في المطار، نلتزم بتخطيط شفاف ومفصّل بالكامل على مقاس اهتماماتك—نجمع فيه بين الراحة الفاخرة ودقة التنظيم واحترام المجتمعات المحلية والبيئة الطبيعية الفريدة في مصر.',
      ],
      quote:
        '«الفخامة الحقيقية في مصر ليست في السباق بين المعالم، بل في الوقوف وسط الضوء الذهبي الهادئ برفقة مؤرخ يُعيد للنقوش الحجرية نبضها الإنساني الحي.»',
      quoteAttribution: '— فريق تصميم الرحلات، فايبز أوف إيجيبت (القاهرة)',
      highlights: [
        'سرد محلي أصيل ومعرفة تاريخية عميقة',
        'مرشدون وطواقم نيلية مختارة بعناية',
        'تخطيط شفاف ومفصّل حسب رغبتك',
        'احترام المجتمعات المحلية والبيئة',
      ],
      imageAlt:
        'مرشد مصري متخصص في علم المصريات يشرح النقوش الهيروغليفية لضيوف في رحلة خاصة داخل معبد أثري مطل على وادي النيل وقت الغروب',
      imageBadge: 'دار سفر فاخرة مقرّها القاهرة • ترخيص 2948',
      imageCaption: 'استكشاف خاص برفقة خبراء المصريات • وادي النيل',
    },
    ethos: {
      overline: 'فلسفتنا',
      heading: 'رسالتنا، رؤيتنا، ووعدنا لكل ضيف',
      items: [
        {
          id: 'mission',
          tag: '01 • الرسالة',
          title: 'الارتقاء بتجربة السفر الثقافي في مصر',
          description:
            'تحويل كل رحلة عبر مصر إلى حوار إنساني عميق مع حضارة تمتد لخمسة آلاف عام—عبر إيقاع خاص مريح، وإرشاد علمي رفيع، وضيافة خمس نجوم سلسة.',
        },
        {
          id: 'vision',
          tag: '02 • الرؤية',
          title: 'المعيار الأول للفخامة المسؤولة',
          description:
            'أن نكون دار السفر الأكثر ثقة في مصر، نجمع بين رعاية التراث والمجتمعات المحلية، وتجارب النيل والصحراء المنتقاة، ومعايير الخدمة العصرية الشفافة.',
        },
        {
          id: 'promise',
          tag: '03 • الوعد',
          title: 'وضوح، خصوصية، ورعاية إنسانية 24/7',
          description:
            'لا رسوم خفية ولا حافلات جماعية مزدحمة—كل استقبال في المطار، ورحلة طيران داخلي، وانتقال خاص، وزيارة أثرية يُشرف عليها فريقنا في القاهرة مباشرة.',
        },
      ],
    },
    process: {
      overline: 'كيف نصمّم رحلتك',
      heading: 'من أول محادثة حتى وصول سلس بلا عناء',
      subtitle:
        'تمر كل رحلة مع «فايبز أوف إيجيبت» بأربع خطوات واضحة وتشاركية تُصمّم حول إيقاعك واهتماماتك الخاصة.',
      steps: [
        {
          number: '01',
          title: 'استشارة شخصية',
          description:
            'شاركنا مواعيد سفرك، وعدد المسافرين، وإيقاعك المفضّل—سواء كانت الأهرامات والمعابد، أو دهبية هادئة، أو مغامرة صحراوية وبحرية.',
        },
        {
          number: '02',
          title: 'تصميم برنامج مخصص',
          description:
            'يُعدّ خبراؤنا في القاهرة مقترحاً تفصيلياً يوماً بيوم يشمل الفنادق المختارة، وخيارات البواخر أو الدهبيات، والمرشدين الخاصين، بتسعير شفاف.',
        },
        {
          number: '03',
          title: 'تنظيم لوجستي متكامل',
          description:
            'نتولى حجز الطيران الداخلي وقطارات النوم، واستقبال ومرافقة VIP في المطارات، والسيارات الخاصة، وتصاريح دخول المواقع الأثرية.',
        },
        {
          number: '04',
          title: 'رعاية ميدانية 24/7',
          description:
            'سافر براحة بال تامة برفقة مرشدك المتخصص في علم المصريات ودعم متواصل على مدار الساعة من مكتب عملياتنا في الزمالك.',
        },
      ],
    },
    pillars: {
      overline: 'ما يميّزنا',
      heading: 'أربع ركائز لمعيار فايبز أوف إيجيبت',
      subtitle:
        'تجمع كل رحلة نبتكرها بين العمق الثقافي، وسلاسة التنظيم، وكرم الضيافة المصرية الراقية.',
      items: [
        {
          id: 'curation',
          number: '01',
          title: 'تخطيط خاص ومصمم بدقة',
          description:
            'إيقاع مرن وتنقلات خاصة مكيفة وبرامج مفصّلة تناسب المسافرين بمفردهم، والأزواج، والعائلات، والمجموعات الصغيرة الخاصة.',
          standard: 'سيارات خاصة 100% وإيقاع مرن',
        },
        {
          id: 'guides',
          number: '02',
          title: 'مرشدون متخصصون ومضيافون محليون',
          description:
            'مرشدون معتمدون في علم المصريات يُحيون تفاصيل المعابد والمقابر، إلى جانب ضيافة نوبية وبدوية وساحلية دافئة وأصيلة.',
          standard: 'خبراء معتمدون بعدة لغات',
        },
        {
          id: 'fleet',
          number: '03',
          title: 'أسطول مختار ومخيمات صحراوية أصيلة',
          description:
            'بواخر نيلية فاخرة من فئة 5 نجوم ودهبيات بوتيك تقليدية، إضافة إلى مخيمات مراقبة النجوم في الصحراء الغربية ويخوت البحر الأحمر.',
          standard: 'بواخر 5 نجوم ومخيمات منتقاة',
        },
        {
          id: 'care',
          number: '04',
          title: 'رعاية متكاملة من الوصول للمغادرة',
          description:
            'تنظيم الطيران الداخلي وقطارات النوم، واستقبال ومرافقة VIP في المطارات، وترتيب تصاريح الدخول، ودعم ميداني متواصل على مدار الساعة.',
          standard: 'عمليات كونسيرج القاهرة 24/7',
        },
      ],
    },
    travelerStyles: {
      overline: 'لمن نصمّم رحلاتنا',
      heading: 'تجارب مفصّلة لكل أسلوب سفر',
      subtitle:
        'لكل مسافر شغفه وإيقاعه الخاص—إليك كيف نُشكّل مصر على مقاس تطلّعاتك.',
      items: [
        {
          id: 'couples',
          tag: 'رومانسية وخصوصية',
          title: 'الأزواج وشهر العسل',
          description:
            'عشاء خاص على ضوء الشموع بجوار دهبية راسية على جزيرة نيلية، وأجنحة مطلة على النيل، ورحلات منطاد عند الشروق، وخلجان البحر الأحمر الهادئة.',
          highlights: ['كبائن دهبية خاصة', 'شاي الغروب على فلوكة', 'ترقيات أجنحة وعشاء رومانسي'],
        },
        {
          id: 'families',
          tag: 'لكل الأجيال',
          title: 'العائلات والمجموعات الخاصة',
          description:
            'مرشدون يجيدون السرد الشيّق للأطفال والكبار معاً، وسيارات عائلية خاصة واسعة، وتوقيتات يومية مريحة، وختام شاطئي ممتع على البحر الأحمر.',
          highlights: ['إيقاع عائلي مرن', 'سرد تفاعلي شيّق', 'انتقالات خاصة من الباب للباب'],
        },
        {
          id: 'scholars',
          tag: 'شغف بالتاريخ',
          title: 'عشّاق الآثار والتاريخ',
          description:
            'وقت وافٍ في سقارة ودهشور ودندرة وأبيدوس والمتحف المصري الكبير ومقابر البر الغربي بالأقصر برفقة كبار خبراء علم المصريات.',
          highlights: ['توقيتات مبكرة هادئة', 'معابد نادرة بعيداً عن الزحام', 'شرح علمي معمّق للنقوش'],
        },
        {
          id: 'explorers',
          tag: 'مغامرة وراحة',
          title: 'المستكشفون والمسافرون بمفردهم',
          description:
            'سفر آمن وسلس مع استقبال VIP في المطار، ومخيمات دفع رباعي خاصة في الصحراء البيضاء، وبحيرات سيوة الملحية، ومسارات سيناء الجبلية.',
          highlights: ['مرافقة VIP في المطارات', 'مضيفون محليون موثوقون', 'رحلات صحراوية وبحرية'],
        },
      ],
    },
    regions: {
      overline: 'أقاليم رحلاتنا المميزة',
      heading: 'أربعة مسارات أيقونية عبر أرجاء مصر',
      subtitle:
        'من صروح الحضارة العريقة على ضفاف النيل إلى آفاق الصحراء الساحرة وشواطئ المرجان، نُدير رحلاتنا مباشرة في أبرز أقاليم مصر.',
      allTabLabel: 'جميع المسارات',
      items: [
        {
          id: 'nile-valley',
          tag: 'الآثار والتراث',
          title: 'وادي النيل وصعيد مصر',
          summary:
            'تجوّل في القلب المعماري للحضارة المصرية القديمة برفقة خبراء المصريات في توقيتات مختارة للاستمتاع بهدوء المعابد وجمال الضوء.',
          places: ['القاهرة', 'الجيزة', 'سقارة', 'الأقصر', 'أسوان', 'أبو سمبل'],
          ctaLabel: 'استكشف الوجهات',
          ctaHref: '/destinations',
        },
        {
          id: 'nile-cruises',
          tag: 'رحلات النيل',
          title: 'كروز النيل والدهبيات',
          summary:
            'أبحر بين الأقصر وأسوان وبحيرة ناصر على متن بواخر نيلية 5 نجوم أو دهبيات بوتيك هادئة ترسو بجوار المعابد النيلية الساحرة.',
          places: ['كروز 3 و4 و7 ليالي', 'بحيرة ناصر', 'دهبيات بوتيك', 'من إسنا إلى أسوان'],
          ctaLabel: 'استكشف كروز النيل',
          ctaHref: '/nile-cruises',
        },
        {
          id: 'western-desert',
          tag: 'الصحراء والواحات',
          title: 'الصحراء الغربية والواحات',
          summary:
            'انطلق بسيارات الدفع الرباعي نحو التشكيلات الطباشيرية البيضاء، والقمم البركانية السوداء، وبحيرات سيوة الملحية، ومخيمات النجوم البدوية.',
          places: ['الواحات البحرية', 'الصحراء البيضاء والسوداء', 'واحة سيوة', 'الفيوم'],
          ctaLabel: 'استكشف الجولات',
          ctaHref: '/tours',
        },
        {
          id: 'red-sea-sinai',
          tag: 'الساحل والجبال',
          title: 'البحر الأحمر وسيناء',
          summary:
            'استرخِ بين الشعاب المرجانية النابضة بالحياة والخلجان الفيروزية ومسارات جبال سيناء المقدسة—ختام مثالي بعد رحلة صعيد مصر.',
          places: ['الغردقة', 'مرسى علم', 'شرم الشيخ', 'دهب', 'سانت كاترين'],
          ctaLabel: 'استكشف التجارب',
          ctaHref: '/experiences',
        },
      ],
    },
    metrics: {
      overline: 'أرقام حقيقية من برامجنا',
      heading: 'نطاق رحلاتنا المختارة في مصر',
      items: [
        { value: '21', label: 'وجهة مصرية مختارة' },
        { value: '22', label: 'جولة يومية وتراثية' },
        { value: '13', label: 'باقة سفر متكاملة' },
        { value: '10', label: 'رحلات كروز ودهبية' },
        { value: '16', label: 'تجربة وأنشطة مميزة' },
      ],
    },
    gallery: {
      overline: 'لقطات من أرجاء مصر',
      heading: 'مقدمة بصرية لرحلتك القادمة',
      subtitle:
        'من شروق المناطيد فوق البر الغربي بالأقصر والفلوكة الذهبية في أسوان إلى أعمدة الكرنك الشامخة وبحيرات سيوة الفيروزية.',
      captions: [
        'شروق المناطيد فوق البر الغربي بالأقصر',
        'إبحار الفلوكة الذهبية على النيل في أسوان',
        'قاعة الأعمدة الكبرى في معبد الكرنك',
        'بحيرات الملح الفيروزية في واحة سيوة',
      ],
    },
    responsible: {
      overline: 'السفر المسؤول واحترام الثقافة',
      heading: 'نحترم المجتمعات المحلية ونصون البيئة والتراث',
      intro:
        'الفخامة الحقيقية تترك أثراً إيجابياً في الأماكن التي نزورها. في كل مسار، تتعاون «فايبز أوف إيجيبت» مباشرة مع المجتمعات المحلية وتلتزم بمعايير صارمة للحفاظ على البيئة والآثار.',
      imageAlt:
        'شرفة ورشة حرفية نوبية تقليدية مطلة على النيل الهادئ وصخور الجرانيت في أسوان وقت الغروب',
      imageCaption: 'دعم الحرف النوبية والبدوية الأصيلة • أسوان',
      commitments: [
        {
          id: 'artisans',
          title: 'دعم الحرفيين والورش المحلية',
          description:
            'نمنح الأولوية للورش العائلية والحرفيين المصريين الأصليين ليصل عائد السياحة مباشرة إلى أصحاب الحرف ومجتمعاتهم.',
        },
        {
          id: 'hosts',
          title: 'شراكات عادلة مع النوبيين والبدو',
          description:
            'تُقام زيارات القرى النوبية ومخيمات الصحراء الغربية بشراكة عادلة ومحترمة مع العائلات النوبية والمرشدين البدو المحليين.',
        },
        {
          id: 'reefs',
          title: 'حماية الشعاب المرجانية بالبحر الأحمر',
          description:
            'نلتزم في كل رحلة غوص وسنوركلنج ويخت بحري بقواعد حماية المرجان: عدم لمس الشعاب أو إطعام الأسماك، والحد من البلاستيك أحادي الاستخدام.',
        },
        {
          id: 'monuments',
          title: 'صون المواقع الأثرية والمحميات',
          description:
            'يحرص مرشدونا على تطبيق إرشادات الحفاظ داخل المقابر الملكية والمعابد والمحميات الصحراوية لضمان بقائها للأجيال القادمة.',
        },
      ],
    },
    office: {
      overline: 'مقرّنا في القاهرة والاعتمادات',
      heading: 'مرخّصون، محليون، ودائماً بالقرب منك',
      description:
        'يُدير مكتب عملياتنا في الزمالك بالقاهرة كل رحلة طيران، وإبحار نيلي، وسائق خاص، ومرشد متخصص بشكل مباشر على الأرض—ليمنحك دعماً إنسانياً فورياً قبل وأثناء إقامتك في مصر.',
      licenseLabel: 'ترخيص وزارة السياحة المصرية رقم 2948',
      addressLabel: 'مكتب القاهرة',
      addressValue: 'محور 26 يوليو، الزمالك، القاهرة، مصر',
      phoneLabel: 'الكونسيرج المباشر وواتساب',
      emailLabel: 'الحجوزات وتصميم الرحلات',
      hoursLabel: 'ساعات الدعم',
      hoursValue: 'كونسيرج ميداني 24/7 • المكتب: الأحد – الخميس، 9:00 ص – 7:00 م بتوقيت القاهرة',
      contactCta: 'تواصل مع مكتب القاهرة',
    },
    cta: {
      overline: 'ابدأ رحلتك معنا',
      heading: 'هل أنت مستعد لتصميم رحلتك الخاصة في مصر؟',
      subtitle:
        'تصفّح باقاتنا المتكاملة ورحلات كروز النيل، أو تواصل مباشرة مع خبراء التصميم لدينا في القاهرة لإعداد برنامج مخصص بالكامل لك.',
      packagesLabel: 'استكشف الباقات',
      cruisesLabel: 'كروز النيل',
      tailorMadeLabel: 'صمّم رحلتك الخاصة',
    },
  },
};
