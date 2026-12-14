export interface NavLinkItem {
  label: string;
  labelKey?: string;
  href: string;
  badge?: string;
  description?: string;
  descKey?: string;
}

export interface NavMenuColumn {
  heading: string;
  headingKey?: string;
  items: NavLinkItem[];
}

export interface MegaMenuConfig {
  columns: NavMenuColumn[];
  featured?: {
    title: string;
    description: string;
    href: string;
    image?: string;
    ctaText?: string;
  };
  viewAllLink?: {
    label: string;
    labelKey?: string;
    href: string;
  };
}

export const MAIN_NAV_ITEMS: {
  id: string;
  labelKey: string;
  defaultLabel: string;
  href: string;
  hasDropdown?: boolean;
}[] = [
  { id: 'home', labelKey: 'nav_home', defaultLabel: 'Home', href: '/' },
  { id: 'destinations', labelKey: 'nav_destinations', defaultLabel: 'Destinations', href: '/destinations', hasDropdown: true },
  { id: 'tours', labelKey: 'nav_tours', defaultLabel: 'Tours', href: '/tours', hasDropdown: true },
  { id: 'nile-experiences', labelKey: 'nav_nile_experiences', defaultLabel: 'Nile & Experiences', href: '/nile-cruises', hasDropdown: true },
  { id: 'offers', labelKey: 'nav_offers', defaultLabel: 'Special Offers', href: '/special-offers' },
  { id: 'travel-tips', labelKey: 'nav_travel_tips', defaultLabel: 'Travel Tips', href: '/travel-tips' },
];

export const NILE_EXPERIENCES_ITEMS: NavLinkItem[] = [
  {
    label: 'Nile Cruises',
    labelKey: 'nav_cruises',
    href: '/nile-cruises',
    description: 'Luxury 5★ river cruisers & private sailing Dahabiyas between Luxor & Aswan',
    descKey: 'nav_nile_cruises_desc',
  },
  {
    label: 'Experiences',
    labelKey: 'nav_experiences',
    href: '/experiences',
    description: 'Sunrise hot air balloons, desert stargazing safaris & Red Sea diving',
    descKey: 'nav_experiences_desc',
  },
];

export const DESTINATIONS_MEGA_MENU: MegaMenuConfig = {
  columns: [
    {
      heading: 'Ancient Wonders',
      headingKey: 'mega_dest_col1_heading',
      items: [
        { label: 'Cairo & Pyramids of Giza', labelKey: 'mega_dest_cairo_label', href: '/destinations/cairo-giza', description: 'Great Pyramids, Sphinx & Grand Egyptian Museum', descKey: 'mega_dest_cairo_desc' },
        { label: 'Luxor Valley of the Kings', labelKey: 'mega_dest_luxor_label', href: '/destinations/luxor', description: 'Karnak, Hatshepsut & Royal Theban Tombs', descKey: 'mega_dest_luxor_desc' },
        { label: 'Aswan & Philae Island', labelKey: 'mega_dest_aswan_label', href: '/destinations/aswan', description: 'Isis Sanctuary, Old Cataract & Nubian Villages', descKey: 'mega_dest_aswan_desc' },
        { label: 'Abu Simbel Colossal Temples', labelKey: 'mega_dest_abu_simbel_label', href: '/destinations/abu-simbel', description: 'Sun Temples of Ramesses II & Nefertari', descKey: 'mega_dest_abu_simbel_desc' },
      ],
    },
    {
      heading: 'Red Sea, Desert & Oasis',
      headingKey: 'mega_dest_col2_heading',
      items: [
        { label: 'Hurghada Coral Reefs', labelKey: 'mega_dest_hurghada_label', href: '/destinations/hurghada', description: 'Private Marine Yacht Charters & Diving', descKey: 'mega_dest_hurghada_desc' },
        { label: 'Sharm El Sheikh & Sinai', labelKey: 'mega_dest_sharm_label', href: '/destinations/sharm-el-sheikh', description: 'Ras Mohammed & St. Catherine Monastery', descKey: 'mega_dest_sharm_desc' },
        { label: 'Alexandria Mediterranean', labelKey: 'mega_dest_alexandria_label', href: '/destinations/alexandria', description: 'Bibliotheca Alexandrina & Qaitbay Citadel', descKey: 'mega_dest_alexandria_desc' },
        { label: 'Siwa Oasis & Great Sand Sea', labelKey: 'mega_dest_siwa_label', href: '/destinations/siwa-oasis', description: 'Cleopatra Spring & Salt Lakes', descKey: 'mega_dest_siwa_desc' },
      ],
    },
  ],
  viewAllLink: {
    label: 'View All 19 Destinations Atlas →',
    labelKey: 'mega_dest_view_all',
    href: '/destinations',
  },
};

export const TOURS_MEGA_MENU: MegaMenuConfig = {
  columns: [
    {
      heading: 'Private Day Excursions',
      headingKey: 'mega_tours_col1_heading',
      items: [
        { label: 'VIP Cairo & Giza Plateau', labelKey: 'mega_tours_cairo_label', href: '/tours/cairo-pyramids-gem', description: 'Private Egyptologist & VIP Access', descKey: 'mega_tours_cairo_desc' },
        { label: 'Exclusive Luxor West & East Bank', labelKey: 'mega_tours_luxor_label', href: '/tours/luxor-east-west-bank', description: 'Valley of Kings & Karnak', descKey: 'mega_tours_luxor_desc' },
        { label: 'Abu Simbel Sun Temples', labelKey: 'mega_tours_abu_simbel_label', href: '/tours/abu-simbel-temples-private-excursion-from-aswan', description: 'Colossal Temples of Ramesses II', descKey: 'mega_tours_abu_simbel_desc' },
        { label: 'Alexandria Day Expedition', labelKey: 'mega_tours_alexandria_label', href: '/tours/alexandria-greco-roman-day-tour', description: 'Catacombs & Coastal Citadel', descKey: 'mega_tours_alexandria_desc' },
      ],
    },
    {
      heading: 'Multi-Day Bespoke Packages',
      headingKey: 'mega_tours_col2_heading',
      items: [
        { label: 'View All Signature Packages', labelKey: 'mega_tours_all_pkg_label', href: '/packages', description: 'Complete multi-day Cairo, Nile & Red Sea itineraries', descKey: 'mega_tours_all_pkg_desc' },
        { label: 'Classic Egypt Wonders (8 Days)', labelKey: 'mega_tours_classic_label', href: '/packages/classic-egypt-wonders-8-days', description: 'Cairo, Luxor, Aswan & 5-Star Nile Cruise', descKey: 'mega_tours_classic_desc' },
        { label: 'Luxury Pharaohs Dahabiya (10 Days)', labelKey: 'mega_tours_dahabiya_label', href: '/packages/luxury-pharaohs-dahabiya-10-days', description: 'Cairo & Private Dahabiya River Voyage', descKey: 'mega_tours_dahabiya_desc' },
        { label: 'Nile & Red Sea Escape (11 Days)', labelKey: 'mega_tours_red_sea_label', href: '/packages/nile-and-red-sea-escape-11-days', description: 'Cairo, Nile Cruise & Hurghada Coral Retreat', descKey: 'mega_tours_red_sea_desc' },
      ],
    },
  ],
  viewAllLink: {
    label: 'Explore All Handcrafted Tours & Packages →',
    labelKey: 'mega_tours_view_all',
    href: '/tours',
  },
};

export const FOOTER_SECTIONS = [
  {
    titleKey: 'footer_destinations',
    titleDefault: 'Destinations',
    links: [
      { label: 'Cairo & Pyramids of Giza', href: '/destinations/cairo-giza' },
      { label: 'Luxor Valley of the Kings', href: '/destinations/luxor' },
      { label: 'Aswan & Philae Temple', href: '/destinations/aswan' },
      { label: 'Abu Simbel Colossal Temples', href: '/destinations/abu-simbel' },
      { label: 'Alexandria Mediterranean', href: '/destinations/alexandria' },
      { label: 'Hurghada Red Sea Riviera', href: '/destinations/hurghada' },
      { label: 'Sharm El Sheikh & Sinai', href: '/destinations/sharm-el-sheikh' },
    ],
  },
  {
    titleKey: 'footer_tours_packages',
    titleDefault: 'Tours & Journeys',
    links: [
      { label: 'Curated Private Day Tours', href: '/tours' },
      { label: 'Multi-Day Signature Packages', href: '/packages' },
      { label: 'Luxury Nile Cruises', href: '/nile-cruises' },
      { label: 'Historic Sailing Dahabiyas', href: '/nile-cruises' },
      { label: 'Sunrise Luxor Hot Air Balloon', href: '/experiences' },
      { label: 'Bedouin Desert Safari & Stargazing', href: '/experiences' },
      { label: 'Seasonal Promotional Offers', href: '/special-offers' },
    ],
  },
  {
    titleKey: 'footer_legal',
    titleDefault: 'Concierge & Trust',
    links: [
      { label: 'About Us & Heritage', href: '/about' },
      { label: 'Travel & Tips Guide', href: '/travel-tips' },
      { label: 'Travel Journal & Stories', href: '/journal' },
      { label: 'Frequently Asked Questions', href: '/faq' },
      { label: 'Contact Private Concierge', href: '/contact' },
      { label: 'Custom Trip Atelier', href: '/plan-your-trip' },
      { label: 'Privacy Policy', href: '/privacy-policy' },
      { label: 'Terms & Conditions', href: '/terms-and-conditions' },
      { label: 'Cancellation Policy', href: '/cancellation-policy' },
    ],
  },
];
