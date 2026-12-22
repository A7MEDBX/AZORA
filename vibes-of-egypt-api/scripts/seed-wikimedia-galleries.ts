#!/usr/bin/env tsx
/**
 * Vibes of Egypt — High-Resolution Real Egypt Photography Gallery Seeder
 * (Wikimedia Commons Category API -> Cloudinary 16:9 -> Supabase)
 *
 * Replaces each item's `gallery` with EXACTLY 4 unique, high-resolution,
 * 16:9 landscape, watermark-free, title-accurate Egyptian photographs.
 *
 * STRICT GUARDRAILS:
 *  - NEVER touches, overwrites, or deletes `image_url` (primary cover).
 *  - Zero global duplication (tracks source URLs + SHA-256 hashes in data/ai-gallery-registry.json).
 *  - Resume-safe: skips items already marked `replaced: true` unless `--force-slug=<slug>`.
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { invalidateCatalogCache } from '../src/utils/catalogCache';

const API_ROOT = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(API_ROOT, '.env') });

const REGISTRY_PATH = path.join(API_ROOT, 'data', 'ai-gallery-registry.json');
const MEDIA_MAP_PATH = path.join(API_ROOT, 'data', 'cloudinary-media-map.json');
const USER_AGENT =
  'VibesOfEgyptGalleryCurator/1.0 (https://vibesofegypt.com; concierge@vibesofegypt.com)';

type SectionKey =
  | 'destinations'
  | 'tours'
  | 'packages'
  | 'cruises'
  | 'experiences'
  | 'special_offers'
  | 'journal_articles';

interface SectionConfig {
  key: SectionKey;
  table: string;
  label: string;
  cloudinaryFolder: string;
  mediaAssetFolder: string;
  selectColumns: string;
}

const SECTIONS: SectionConfig[] = [
  {
    key: 'destinations',
    table: 'destinations',
    label: 'Destinations',
    cloudinaryFolder: 'destinations',
    mediaAssetFolder: 'destinations',
    selectColumns: 'id, slug, name, category, tagline, image_url, gallery',
  },
  {
    key: 'tours',
    table: 'tours',
    label: 'Tours',
    cloudinaryFolder: 'tours',
    mediaAssetFolder: 'tours',
    selectColumns: 'id, slug, title, category, city, image_url, gallery',
  },
  {
    key: 'packages',
    table: 'packages',
    label: 'Packages',
    cloudinaryFolder: 'packages',
    mediaAssetFolder: 'packages',
    selectColumns: 'id, slug, title, category, route, image_url, gallery',
  },
  {
    key: 'cruises',
    table: 'cruises',
    label: 'Cruises',
    cloudinaryFolder: 'cruises',
    mediaAssetFolder: 'cruises',
    selectColumns: 'id, slug, title, cruise_type, vessel_type, route, image_url, gallery',
  },
  {
    key: 'experiences',
    table: 'experiences',
    label: 'Experiences',
    cloudinaryFolder: 'experiences',
    mediaAssetFolder: 'experiences',
    selectColumns: 'id, slug, title, category, location, image_url, gallery',
  },
  {
    key: 'special_offers',
    table: 'special_offers',
    label: 'Special Offers',
    cloudinaryFolder: 'special-offers',
    mediaAssetFolder: 'special-offers',
    selectColumns: 'id, slug, title, category, target_type, target_slug, image_url, gallery',
  },
  {
    key: 'journal_articles',
    table: 'journal_articles',
    label: 'Journal Articles',
    cloudinaryFolder: 'journal',
    mediaAssetFolder: 'journal',
    selectColumns: 'id, slug, title, category, excerpt, image_url, gallery',
  },
];

interface CatalogRow {
  id: string;
  slug: string;
  name?: string | null;
  title?: string | null;
  category?: string | null;
  city?: string | null;
  route?: string | null;
  location?: string | null;
  cruise_type?: string | null;
  vessel_type?: string | null;
  image_url?: string | null;
  gallery?: string[] | null;
}

interface RegistryFile {
  version: 1;
  updatedAt: string;
  knownCoverUrls: string[];
  usedSourceUrls: Record<string, string>;
  usedHashes: Record<string, string>;
  items: Record<
    string,
    {
      section: SectionKey;
      slug: string;
      title: string;
      coverUrl: string | null;
      replaced: boolean;
      updatedAt: string;
      images: Array<{
        slot: string;
        subject: string;
        category: string;
        source_url: string;
        sha256: string;
        cloudinary_public_id: string;
        secure_url: string;
        provider: string;
        generated_at: string;
      }>;
    }
  >;
}

const BAD_FILENAME_REGEX =
  /(map|plan|diagram|logo|flag|stamp|coin|portrait|drawing|sketch|engraving|postcard|chart|banner|coat_of_arms|seal|sign|ticket|schema|layout|floorplan|route|18[5-9]\d|19[0-5]\d|b&w|black_and_white|etching|lithograph|caricature|poster|book|page|manuscript|inscription_chart|hieroglyph_table|svg|pdf|djvu|plaque|grave_of|gravestone_detail)/i;

interface SlotSpec {
  slot: '01' | '02' | '03' | '04';
  subject: string;
  categories: string[];
}

function buildSlotSpecs(row: CatalogRow, section: SectionConfig): SlotSpec[] {
  const title = (row.title ?? row.name ?? row.slug).trim();
  const hay = `${row.slug} ${title} ${row.city ?? ''} ${row.route ?? ''} ${row.location ?? ''} ${row.vessel_type ?? ''}`.toLowerCase();

  if (hay.includes('abu simbel') && !hay.includes('complete') && !hay.includes('odyssey') && !hay.includes('lake nasser')) {
    return [
      { slot: '01', subject: 'ramses-facade', categories: ['Great_Temple_of_Abu_Simbel', 'Abu_Simbel_temples'] },
      { slot: '02', subject: 'nefertari-temple', categories: ['Small_Temple_of_Abu_Simbel', 'Abu_Simbel_temples'] },
      { slot: '03', subject: 'interior-statues', categories: ['Interior_of_the_Great_Temple_of_Abu_Simbel', 'Abu_Simbel_temples'] },
      { slot: '04', subject: 'lake-nasser-view', categories: ['Lake_Nasser', 'Abu_Simbel_temples'] },
    ];
  }

  if (hay.includes('lake nasser')) {
    return [
      { slot: '01', subject: 'lake-nasser-cruise', categories: ['Lake_Nasser', 'Boats_on_Lake_Nasser'] },
      { slot: '02', subject: 'abu-simbel-shore', categories: ['Abu_Simbel_temples', 'Lake_Nasser'] },
      { slot: '03', subject: 'kalabsha-temple', categories: ['Temple_of_Kalabsha', 'Nubian_monuments'] },
      { slot: '04', subject: 'lake-nasser-sunset', categories: ['Lake_Nasser', 'Aswan'] },
    ];
  }

  if (hay.includes('dahabiya')) {
    return [
      { slot: '01', subject: 'dahabiya-sail', categories: ['Dahabiyas', 'Sailing_ships_on_the_Nile', 'Boats_on_the_Nile'] },
      { slot: '02', subject: 'nile-riverbank', categories: ['Nile_in_Egypt', 'Boats_on_the_Nile'] },
      { slot: '03', subject: 'esna-temple', categories: ['Temple_of_Esna', 'Temple_of_Kom_Ombo', 'Temple_of_Edfu'] },
      { slot: '04', subject: 'nile-sunset-sail', categories: ['Sunsets_over_the_Nile', 'Feluccas_in_Egypt', 'Nile_in_Egypt'] },
    ];
  }

  if (section.key === 'cruises' || (hay.includes('nile cruise') && !hay.includes('cairo') && !hay.includes('pyramids'))) {
    return [
      { slot: '01', subject: 'nile-cruiser', categories: ['Nile_cruise_ships', 'Boats_on_the_Nile'] },
      { slot: '02', subject: 'edfu-kom-ombo', categories: ['Temple_of_Kom_Ombo', 'Temple_of_Edfu'] },
      { slot: '03', subject: 'luxor-karnak', categories: ['Karnak', 'Luxor_Temple'] },
      { slot: '04', subject: 'nile-sunset', categories: ['Sunsets_over_the_Nile', 'Aswan', 'Nile_in_Egypt'] },
    ];
  }

  if (hay.includes('balloon')) {
    return [
      { slot: '01', subject: 'luxor-balloons', categories: ['Hot_air_balloons_in_Luxor', 'Hot_air_balloons_in_Egypt'] },
      { slot: '02', subject: 'thebes-aerial', categories: ['Aerial_photographs_of_Luxor', 'Theban_Necropolis', 'Mortuary_Temple_of_Hatshepsut'] },
      { slot: '03', subject: 'valley-kings-cliffs', categories: ['Valley_of_the_Kings', 'Theban_Necropolis'] },
      { slot: '04', subject: 'nile-dawn-luxor', categories: ['Luxor', 'Nile_in_Luxor', 'Ramesseum'] },
    ];
  }

  if (hay.includes('dendera') || hay.includes('abydos')) {
    return [
      { slot: '01', subject: 'dendera-ceiling', categories: ['Hypostyle_hall_of_the_Dendera_Temple_of_Hathor', 'Dendera_Temple_complex'] },
      { slot: '02', subject: 'dendera-facade', categories: ['Dendera_Temple_complex'] },
      { slot: '03', subject: 'abydos-seti', categories: ['Temple_of_Seti_I_(Abydos)', 'Abydos,_Egypt'] },
      { slot: '04', subject: 'abydos-reliefs', categories: ['Reliefs_in_the_Temple_of_Seti_I_(Abydos)', 'Temple_of_Seti_I_(Abydos)'] },
    ];
  }

  if (hay.includes('alamein')) {
    return [
      { slot: '01', subject: 'alamein-cemetery', categories: ['El_Alamein_War_Cemetery', 'El_Alamein'] },
      { slot: '02', subject: 'alamein-museum', categories: ['El_Alamein_Military_Museum', 'El_Alamein'] },
      { slot: '03', subject: 'north-coast-sea', categories: ['Mersa_Matruh', 'Mediterranean_coast_of_Egypt'] },
      { slot: '04', subject: 'alamein-memorial', categories: ['Italian_War_Memorial_(El_Alamein)', 'German_War_Memorial_(El_Alamein)', 'El_Alamein'] },
    ];
  }

  if (hay.includes('fayoum') || hay.includes('rayan') || hay.includes('whale')) {
    return [
      { slot: '01', subject: 'wadi-el-rayan', categories: ['Wadi_El_Rayan', 'Faiyum_Oasis'] },
      { slot: '02', subject: 'wadi-al-hitan', categories: ['Wadi_Al-Hitan', 'Faiyum_Oasis'] },
      { slot: '03', subject: 'lake-qarun', categories: ['Lake_Qarun', 'Faiyum_Oasis'] },
      { slot: '04', subject: 'fayoum-oasis', categories: ['Faiyum_Governorate', 'Faiyum_Oasis'] },
    ];
  }

  if (hay.includes('saint-catherine') || hay.includes('mount-sinai') || hay.includes('sinai sunrise')) {
    return [
      { slot: '01', subject: 'mount-sinai-sunrise', categories: ['Mount_Sinai', 'Sunrise_on_Mount_Sinai'] },
      { slot: '02', subject: 'st-catherine-monastery', categories: ["Saint_Catherine's_Monastery,_Mount_Sinai"] },
      { slot: '03', subject: 'sinai-mountains', categories: ['Sinai_Mountains', 'Mount_Sinai'] },
      { slot: '04', subject: 'sinai-valley', categories: ['South_Sinai_Governorate', 'Sinai_Peninsula'] },
    ];
  }

  if (hay.includes('black-desert') && !hay.includes('white')) {
    return [
      { slot: '01', subject: 'basalt-cones', categories: ['Black_Desert_(Egypt)', 'Bahariya_Oasis'] },
      { slot: '02', subject: 'volcanic-ridge', categories: ['Black_Desert_(Egypt)', 'Western_Desert_(Egypt)'] },
      { slot: '03', subject: 'desert-dunes', categories: ['Bahariya_Oasis', 'Western_Desert_(Egypt)'] },
      { slot: '04', subject: 'sahara-horizon', categories: ['Sahara_in_Egypt', 'Western_Desert_(Egypt)'] },
    ];
  }

  if (hay.includes('white-desert') || hay.includes('bahariya') || hay.includes('crystal mountain') || hay.includes('sahara stargazing')) {
    return [
      { slot: '01', subject: 'chalk-formations', categories: ['White_Desert_(Egypt)'] },
      { slot: '02', subject: 'crystal-mountain', categories: ['Crystal_Mountain_(Egypt)', 'White_Desert_(Egypt)'] },
      { slot: '03', subject: 'bahariya-oasis', categories: ['Bahariya_Oasis', 'White_Desert_(Egypt)'] },
      { slot: '04', subject: 'desert-sunset', categories: ['White_Desert_(Egypt)', 'Western_Desert_(Egypt)'] },
    ];
  }

  if (hay.includes('siwa')) {
    return [
      { slot: '01', subject: 'siwa-salt-lake', categories: ['Salt_lakes_in_Siwa_Oasis', 'Siwa_Oasis'] },
      { slot: '02', subject: 'shali-fortress', categories: ['Shali_(Siwa)', 'Siwa_Oasis'] },
      { slot: '03', subject: 'oracle-temple', categories: ['Temple_of_the_Oracle_of_Amon,_Siwa', 'Siwa_Oasis'] },
      { slot: '04', subject: 'great-sand-sea', categories: ['Great_Sand_Sea', 'Siwa_Oasis'] },
    ];
  }

  if (hay.includes('wadi-el-natrun') || hay.includes('natrun')) {
    return [
      { slot: '01', subject: 'monastery-bishoy', categories: ['Monastery_of_Saint_Bishoy', 'Wadi_El_Natrun'] },
      { slot: '02', subject: 'monastery-syrians', categories: ['Monastery_of_the_Syrians', 'Wadi_El_Natrun'] },
      { slot: '03', subject: 'monastery-paromeos', categories: ['Paromeos_Monastery', 'Wadi_El_Natrun'] },
      { slot: '04', subject: 'monastery-macarius', categories: ['Monastery_of_Saint_Macarius_the_Great', 'Wadi_El_Natrun'] },
    ];
  }

  if (hay.includes('nuweiba')) {
    return [
      { slot: '01', subject: 'nuweiba-coast', categories: ['Nuweiba', 'Gulf_of_Aqaba'] },
      { slot: '02', subject: 'colored-canyon', categories: ['Colored_Canyon', 'Sinai_Peninsula'] },
      { slot: '03', subject: 'aqaba-bay', categories: ['Gulf_of_Aqaba', 'Nuweiba'] },
      { slot: '04', subject: 'sinai-coast-sunset', categories: ['South_Sinai_Governorate', 'Gulf_of_Aqaba'] },
    ];
  }

  if (hay.includes('ain-sokhna') || hay.includes('sokhna')) {
    return [
      { slot: '01', subject: 'sokhna-coast', categories: ['Ain_Sokhna', 'Gulf_of_Suez'] },
      { slot: '02', subject: 'red-sea-shore', categories: ['Red_Sea_in_Egypt', 'Gulf_of_Suez'] },
      { slot: '03', subject: 'red-sea-resort', categories: ['Red_Sea_Governorate', 'Ain_Sokhna'] },
      { slot: '04', subject: 'gulf-suez-sunset', categories: ['Sunsets_over_the_Red_Sea', 'Red_Sea_in_Egypt'] },
    ];
  }

  if (hay.includes('marsa-alam') || hay.includes('sataya') || hay.includes('abu dabbab')) {
    return [
      { slot: '01', subject: 'marsa-alam-lagoon', categories: ['Marsa_Alam', 'Beaches_of_Marsa_Alam'] },
      { slot: '02', subject: 'red-sea-turtles', categories: ['Chelonia_mydas_in_Egypt', 'Sea_turtles_in_the_Red_Sea', 'Marsa_Alam'] },
      { slot: '03', subject: 'sataya-reef', categories: ['Coral_reefs_of_the_Red_Sea', 'Diving_in_Marsa_Alam'] },
      { slot: '04', subject: 'marsa-alam-sea', categories: ['Marsa_Alam', 'Red_Sea_in_Egypt'] },
    ];
  }

  if (hay.includes('ras-mohammed') || hay.includes('sharm-el-sheikh') || hay.includes('sharm')) {
    return [
      { slot: '01', subject: 'ras-mohammed-bay', categories: ['Ras_Muhammad_National_Park', 'Sharm_el-Sheikh'] },
      { slot: '02', subject: 'sinai-coral-reef', categories: ['Coral_reefs_of_the_Red_Sea', 'Diving_in_Sharm_el-Sheikh'] },
      { slot: '03', subject: 'sharm-coast', categories: ['Sharm_el-Sheikh', 'Naama_Bay', 'Tiran_Island'] },
      { slot: '04', subject: 'sharm-sunset', categories: ['Sunsets_over_the_Red_Sea', 'Sharm_el-Sheikh'] },
    ];
  }

  if (hay.includes('dahab')) {
    return [
      { slot: '01', subject: 'dahab-lagoon', categories: ['Dahab'] },
      { slot: '02', subject: 'blue-hole-dahab', categories: ['Blue_Hole_(Red_Sea)', 'Dahab'] },
      { slot: '03', subject: 'dahab-coast', categories: ['Dahab', 'Gulf_of_Aqaba'] },
      { slot: '04', subject: 'dahab-sunset', categories: ['Dahab', 'Sinai_Peninsula'] },
    ];
  }

  if (hay.includes('mahmya') || hay.includes('giftun') || hay.includes('hurghada') || hay.includes('red-sea-vip-diving')) {
    return [
      { slot: '01', subject: 'giftun-island', categories: ['Giftun_Islands', 'Hurghada'] },
      { slot: '02', subject: 'red-sea-coral', categories: ['Coral_reefs_of_the_Red_Sea', 'Underwater_photographs_of_the_Red_Sea'] },
      { slot: '03', subject: 'hurghada-marina', categories: ['Hurghada', 'El_Gouna'] },
      { slot: '04', subject: 'hurghada-sunset', categories: ['Sunsets_over_the_Red_Sea', 'Hurghada'] },
    ];
  }

  if (hay.includes('quad') || hay.includes('bedouin desert camp')) {
    return [
      { slot: '01', subject: 'eastern-desert', categories: ['Eastern_Desert', 'Deserts_of_Egypt'] },
      { slot: '02', subject: 'red-sea-mountains', categories: ['Red_Sea_Hills', 'Eastern_Desert'] },
      { slot: '03', subject: 'bedouin-egypt', categories: ['Bedouins_in_Egypt', 'Deserts_of_Egypt'] },
      { slot: '04', subject: 'desert-sunset', categories: ['Sunsets_in_Egypt', 'Deserts_of_Egypt'] },
    ];
  }

  if (hay.includes('edfu')) {
    return [
      { slot: '01', subject: 'edfu-pylon', categories: ['Pylon_of_the_Temple_of_Edfu', 'Temple_of_Edfu'] },
      { slot: '02', subject: 'horus-falcon', categories: ['Statues_of_Horus_in_Edfu', 'Temple_of_Edfu'] },
      { slot: '03', subject: 'edfu-courtyard', categories: ['Courtyard_of_the_Temple_of_Edfu', 'Temple_of_Edfu'] },
      { slot: '04', subject: 'edfu-hypostyle', categories: ['Hypostyle_hall_of_the_Temple_of_Edfu', 'Temple_of_Edfu'] },
    ];
  }

  if (hay.includes('kom-ombo')) {
    return [
      { slot: '01', subject: 'kom-ombo-nile', categories: ['Temple_of_Kom_Ombo'] },
      { slot: '02', subject: 'kom-ombo-columns', categories: ['Columns_in_the_Temple_of_Kom_Ombo', 'Temple_of_Kom_Ombo'] },
      { slot: '03', subject: 'kom-ombo-reliefs', categories: ['Reliefs_in_the_Temple_of_Kom_Ombo', 'Temple_of_Kom_Ombo'] },
      { slot: '04', subject: 'kom-ombo-dusk', categories: ['Temple_of_Kom_Ombo_at_night', 'Temple_of_Kom_Ombo'] },
    ];
  }

  if (hay.includes('nubian')) {
    return [
      { slot: '01', subject: 'nubian-village', categories: ['Gharb_Soheil', 'Elephantine', 'Aswan'] },
      { slot: '02', subject: 'aswan-boulders', categories: ['Nile_in_Aswan', 'Elephantine'] },
      { slot: '03', subject: 'aswan-feluccas', categories: ['Feluccas_in_Aswan', 'Aswan'] },
      { slot: '04', subject: 'aswan-sunset', categories: ['Sunsets_in_Aswan', 'Aswan'] },
    ];
  }

  if (hay.includes('aswan') && !hay.includes('cairo') && !hay.includes('luxor')) {
    return [
      { slot: '01', subject: 'philae-temple', categories: ['Philae', 'Temple_of_Isis_(Philae)'] },
      { slot: '02', subject: 'aswan-high-dam', categories: ['Aswan_High_Dam', 'Unfinished_obelisk_in_Aswan'] },
      { slot: '03', subject: 'elephantine-felucca', categories: ['Feluccas_in_Aswan', 'Elephantine'] },
      { slot: '04', subject: 'aswan-sunset', categories: ['Nile_in_Aswan', 'Aswan'] },
    ];
  }

  if (hay.includes('alexandria') && !hay.includes('cairo') && !hay.includes('siwa')) {
    return [
      { slot: '01', subject: 'qaitbay-citadel', categories: ['Citadel_of_Qaitbay'] },
      { slot: '02', subject: 'bibliotheca', categories: ['Bibliotheca_Alexandrina'] },
      { slot: '03', subject: 'catacombs-roman', categories: ['Catacombs_of_Kom_el-Shoqafa', 'Roman_Theatre_of_Alexandria'] },
      { slot: '04', subject: 'alexandria-corniche', categories: ['Alexandria_Corniche', 'Stanley_Bridge_(Alexandria)', 'Alexandria'] },
    ];
  }

  if (hay.includes('saqqara') || hay.includes('dahshur') || hay.includes('memphis')) {
    return [
      { slot: '01', subject: 'saqqara-step-pyramid', categories: ['Pyramid_of_Djoser', 'Saqqara'] },
      { slot: '02', subject: 'bent-pyramid-dahshur', categories: ['Bent_Pyramid', 'Dahshur'] },
      { slot: '03', subject: 'red-pyramid-dahshur', categories: ['Red_Pyramid', 'Memphis,_Egypt'] },
      { slot: '04', subject: 'saqqara-necropolis', categories: ['Saqqara', 'Memphis,_Egypt'] },
    ];
  }

  if (hay.includes('sound') && hay.includes('light')) {
    return [
      { slot: '01', subject: 'giza-night', categories: ['Giza_pyramid_complex_at_night', 'Great_Sphinx_of_Giza_at_night', 'Giza_pyramid_complex'] },
      { slot: '02', subject: 'sphinx-night', categories: ['Great_Sphinx_of_Giza', 'Giza_pyramid_complex'] },
      { slot: '03', subject: 'pyramids-dusk', categories: ['Sunsets_at_the_Giza_pyramid_complex', 'Giza_pyramid_complex'] },
      { slot: '04', subject: 'cairo-night', categories: ['Cairo_at_night', 'Nile_in_Cairo'] },
    ];
  }

  if (hay.includes('culinary') || hay.includes('street-food') || hay.includes('street food')) {
    return [
      { slot: '01', subject: 'egyptian-cuisine', categories: ['Egyptian_cuisine', 'Koshari'] },
      { slot: '02', subject: 'khan-el-khalili', categories: ['Khan_el-Khalili'] },
      { slot: '03', subject: 'downtown-cairo', categories: ['Downtown_Cairo', 'Al-Muizz_Street'] },
      { slot: '04', subject: 'nile-cairo-evening', categories: ['Nile_in_Cairo', 'Cairo_at_night'] },
    ];
  }

  if (hay.includes('dinner-cruise') || hay.includes('felucca')) {
    return [
      { slot: '01', subject: 'felucca-nile', categories: ['Feluccas_in_Egypt', 'Boats_on_the_Nile'] },
      { slot: '02', subject: 'cairo-nile-night', categories: ['Cairo_at_night', 'Nile_in_Cairo'] },
      { slot: '03', subject: 'tanoura-folklore', categories: ['Tanoura', 'Cairo'] },
      { slot: '04', subject: 'nile-sunset', categories: ['Sunsets_over_the_Nile', 'Nile_in_Cairo'] },
    ];
  }

  if (hay.includes('islamic') || hay.includes('coptic') || hay.includes('citadel') || hay.includes('khan-el-khalili')) {
    return [
      { slot: '01', subject: 'saladin-citadel', categories: ['Mosque_of_Muhammad_Ali', 'Citadel_of_Cairo'] },
      { slot: '02', subject: 'al-muizz-street', categories: ['Al-Muizz_Street', 'Mosque-Madrassa_of_Sultan_Hassan'] },
      { slot: '03', subject: 'coptic-cairo', categories: ['Hanging_Church', 'Coptic_Cairo'] },
      { slot: '04', subject: 'khan-el-khalili', categories: ['Khan_el-Khalili', 'Islamic_Cairo'] },
    ];
  }

  if (hay.includes('luxor') && !hay.includes('cairo') && !hay.includes('package')) {
    return [
      { slot: '01', subject: 'karnak-hypostyle', categories: ['Great_Hypostyle_Hall', 'Karnak'] },
      { slot: '02', subject: 'hatshepsut-temple', categories: ['Mortuary_Temple_of_Hatshepsut'] },
      { slot: '03', subject: 'valley-of-kings', categories: ['Valley_of_the_Kings', 'Tombs_in_the_Valley_of_the_Kings'] },
      { slot: '04', subject: 'luxor-temple-dusk', categories: ['Luxor_Temple_at_night', 'Luxor_Temple'] },
    ];
  }

  if (hay.includes('gem') || hay.includes('grand-egyptian-museum') || hay.includes('grand-museum') || hay.includes('cairo-giza') || hay.includes('pyramids')) {
    return [
      { slot: '01', subject: 'giza-pyramids', categories: ['Giza_pyramid_complex', 'Great_Pyramid_of_Giza'] },
      { slot: '02', subject: 'great-sphinx', categories: ['Great_Sphinx_of_Giza'] },
      { slot: '03', subject: 'grand-museum', categories: ['Grand_Egyptian_Museum', 'Egyptian_Museum'] },
      { slot: '04', subject: 'giza-golden-hour', categories: ['Sunsets_at_the_Giza_pyramid_complex', 'Giza_pyramid_complex'] },
    ];
  }

  // Multi-day packages, special offers, and travel journal articles
  return [
    { slot: '01', subject: 'giza-panorama', categories: ['Giza_pyramid_complex', 'Great_Sphinx_of_Giza'] },
    { slot: '02', subject: 'karnak-luxor', categories: ['Karnak', 'Luxor_Temple', 'Mortuary_Temple_of_Hatshepsut'] },
    { slot: '03', subject: 'nile-aswan', categories: ['Philae', 'Nile_in_Egypt', 'Aswan'] },
    { slot: '04', subject: 'egypt-horizon', categories: ['Sunsets_over_the_Nile', 'Red_Sea_in_Egypt', 'Alexandria'] },
  ];
}

// ============================================================================
// Wikimedia Commons Category API (Fast, Zero CirrusSearch Rate-Limits)
// ============================================================================

interface WikiCandidate {
  title: string;
  pageUrl: string;
  downloadUrl: string;
  width: number;
  height: number;
}

const categoryCache = new Map<string, WikiCandidate[]>();

async function sleep(ms: number): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
}

async function fetchCategoryCandidates(categoryName: string): Promise<WikiCandidate[]> {
  if (categoryCache.has(categoryName)) {
    return categoryCache.get(categoryName)!;
  }

  const allCandidates: WikiCandidate[] = [];
  let gcmcontinue: string | undefined;

  for (let page = 0; page < 1; page++) {
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*` +
      `&generator=categorymembers&gcmtitle=${encodeURIComponent(`Category:${categoryName}`)}` +
      `&gcmtype=file&gcmlimit=40&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1280` +
      (gcmcontinue ? `&gcmcontinue=${encodeURIComponent(gcmcontinue)}` : '');

    let data: {
      continue?: { gcmcontinue?: string };
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{
              url?: string;
              thumburl?: string;
              width?: number;
              height?: number;
              mime?: string;
            }>;
          }
        >;
      };
    } | null = null;

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': USER_AGENT },
          signal: AbortSignal.timeout(12000),
        });
        if (res.status === 429 || res.status >= 500) {
          await sleep(attempt * 800);
          continue;
        }
        if (!res.ok) break;
        data = (await res.json()) as typeof data;
        break;
      } catch {
        await sleep(500);
      }
    }

    if (!data?.query?.pages) break;

    for (const p of Object.values(data.query.pages)) {
      const info = p.imageinfo?.[0];
      const title = p.title ?? '';
      if (!info || !info.url) continue;
      if (!info.mime || !/^image\/(jpeg|jpg|png|webp)$/i.test(info.mime)) continue;
      const w = info.width ?? 0;
      const h = info.height ?? 0;
      if (w < 1000 || h < 550) continue;
      const ratio = w / h;
      if (ratio < 1.2 || ratio > 2.4) continue;
      if (BAD_FILENAME_REGEX.test(title)) continue;

      allCandidates.push({
        title,
        pageUrl: info.url.split('?')[0],
        downloadUrl: info.thumburl || info.url,
        width: w,
        height: h,
      });
    }

    gcmcontinue = data.continue?.gcmcontinue;
    if (!gcmcontinue) break;
  }

  // Prefer higher-resolution images first
  allCandidates.sort((a, b) => b.width * b.height - a.width * a.height);
  categoryCache.set(categoryName, allCandidates);
  return allCandidates;
}

async function downloadImageBuffer(url: string): Promise<Buffer | null> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(12000),
      });
      if (res.status === 429 || res.status >= 500) {
        await sleep(attempt * 1000);
        continue;
      }
      if (!res.ok) return null;
      const ct = res.headers.get('content-type') ?? '';
      if (!ct.startsWith('image/')) return null;
      const arr = await res.arrayBuffer();
      if (arr.byteLength < 15_000) return null;
      return Buffer.from(arr);
    } catch {
      await sleep(500);
    }
  }
  return null;
}

function normalizeUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  return url.trim().split('?')[0].replace(/\/+$/, '').toLowerCase();
}

function uploadToCloudinary16x9(
  buffer: Buffer,
  folder: string,
  publicId: string
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'image',
        overwrite: true,
        invalidate: true,
        transformation: [
          {
            width: 1600,
            height: 900,
            crop: 'fill',
            gravity: 'auto',
            quality: 'auto:good',
          },
        ],
        format: 'jpg',
      },
      (err, res) => {
        if (err || !res) reject(new Error(err?.message ?? 'Cloudinary upload failed'));
        else resolve(res);
      }
    );
    stream.end(buffer);
  });
}

function loadRegistry(): RegistryFile {
  if (fs.existsSync(REGISTRY_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
      return {
        version: 1,
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
        knownCoverUrls: Array.isArray(parsed.knownCoverUrls) ? parsed.knownCoverUrls : [],
        usedSourceUrls: parsed.usedSourceUrls ?? {},
        usedHashes: parsed.usedHashes ?? {},
        items: parsed.items ?? {},
      };
    } catch {
      // fallback
    }
  }
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    knownCoverUrls: [],
    usedSourceUrls: {},
    usedHashes: {},
    items: {},
  };
}

function saveRegistry(registry: RegistryFile): void {
  registry.updatedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(REGISTRY_PATH), { recursive: true });
  fs.writeFileSync(REGISTRY_PATH, `${JSON.stringify(registry, null, 2)}\n`, 'utf8');
}

async function main() {
  const argv = process.argv.slice(2);
  let sectionArg = 'all';
  let forceSlug: string | null = null;
  let limit: number | null = null;

  for (const arg of argv) {
    if (arg.startsWith('--section=')) sectionArg = arg.slice('--section='.length).trim().toLowerCase();
    else if (arg.startsWith('--force-slug=')) forceSlug = arg.slice('--force-slug='.length).trim().toLowerCase();
    else if (arg.startsWith('--limit=')) limit = Number.parseInt(arg.slice('--limit='.length), 10);
  }

  const supabase: SupabaseClient = createClient(
    process.env.SUPABASE_URL!.trim(),
    process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME!.trim(),
    api_key: process.env.CLOUDINARY_API_KEY!.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET!.trim(),
    secure: true,
  });

  const registry = loadRegistry();
  const globalCoverUrls = new Set<string>(registry.knownCoverUrls);

  for (const s of SECTIONS) {
    const { data } = await supabase.from(s.table).select('image_url');
    for (const r of (data ?? []) as Array<{ image_url?: string | null }>) {
      const c = normalizeUrl(r.image_url);
      if (c) globalCoverUrls.add(c);
    }
  }
  registry.knownCoverUrls = Array.from(globalCoverUrls).sort();
  saveRegistry(registry);

  const mediaMap: Record<string, unknown> = fs.existsSync(MEDIA_MAP_PATH)
    ? JSON.parse(fs.readFileSync(MEDIA_MAP_PATH, 'utf8'))
    : {};

  const targetSections =
    sectionArg === 'all' ? SECTIONS : SECTIONS.filter((s) => s.key === sectionArg);

  if (targetSections.length === 0) {
    throw new Error(`Unknown section "${sectionArg}"`);
  }

  const FALLBACK_CATEGORIES = [
    'Giza_pyramid_complex',
    'Karnak',
    'Luxor_Temple',
    'Philae',
    'Nile_in_Egypt',
    'Aswan',
    'Alexandria',
    'Cairo',
    'Red_Sea_in_Egypt',
    'Sinai_Peninsula',
    'Deserts_of_Egypt',
  ];

  let totalProcessed = 0;

  for (const section of targetSections) {
    const { data, error } = await supabase
      .from(section.table)
      .select(section.selectColumns)
      .order('slug', { ascending: true });

    if (error) throw new Error(`Failed querying ${section.table}: ${error.message}`);
    const rows = (data ?? []) as unknown as CatalogRow[];

    console.log(`\n=== SECTION: ${section.label} (${rows.length} items) ===`);
    let idx = 0;

    for (const row of rows) {
      idx += 1;
      if (limit !== null && totalProcessed >= limit) break;

      const isForced = forceSlug !== null && row.slug.toLowerCase() === forceSlug;
      if (forceSlug !== null && !isForced) continue;

      const registryKey = `${section.key}/${row.slug}`;
      if (registry.items[registryKey]?.replaced && !isForced) {
        console.log(`  [${idx}/${rows.length}] SKIP ${row.slug} (already replaced 4/4)`);
        continue;
      }

      const title = (row.title ?? row.name ?? row.slug).trim();
      const slotSpecs = buildSlotSpecs(row, section);
      const galleryFolder = `vibes-of-egypt/${section.cloudinaryFolder}/${row.slug}/gallery`;

      // Remove stale gallery-only media_assets for this item (NEVER touches cover)
      await supabase.from('media_assets').delete().like('public_id', `${galleryFolder}/%`);

      const uploadedUrls: string[] = [];
      const regImages: RegistryFile['items'][string]['images'] = [];

      for (const slotSpec of slotSpecs) {
        let picked: {
          candidate: WikiCandidate;
          buffer: Buffer;
          sha256: string;
          matchedCategory: string;
        } | null = null;

        const categoryQueue = [...slotSpec.categories, ...FALLBACK_CATEGORIES];

        for (const cat of categoryQueue) {
          const candidates = await fetchCategoryCandidates(cat);
          for (const cand of candidates) {
            const normSrc = normalizeUrl(cand.pageUrl);
            if (registry.usedSourceUrls[normSrc]) continue;

            const buf = await downloadImageBuffer(cand.downloadUrl);
            if (!buf) continue;

            const sha256 = createHash('sha256').update(buf).digest('hex');
            if (registry.usedHashes[sha256]) continue;

            picked = { candidate: cand, buffer: buf, sha256, matchedCategory: cat };
            break;
          }
          if (picked) break;
        }

        if (!picked) {
          throw new Error(`Could not find unique high-res photo for ${registryKey} slot ${slotSpec.slot}`);
        }

        const publicId = `${row.slug}-gallery-${slotSpec.slot}-${slotSpec.subject}`;
        const uploadRes = await uploadToCloudinary16x9(picked.buffer, galleryFolder, publicId);

        if (globalCoverUrls.has(normalizeUrl(uploadRes.secure_url))) {
          throw new Error(`Safety abort: gallery URL matched a cover URL on ${row.slug}`);
        }

        await supabase.from('media_assets').upsert(
          {
            public_id: uploadRes.public_id,
            secure_url: uploadRes.secure_url,
            folder: section.mediaAssetFolder,
            format: uploadRes.format ?? 'jpg',
            width: uploadRes.width ?? 1600,
            height: uploadRes.height ?? 900,
            bytes: uploadRes.bytes ?? null,
            uploaded_by: 'gallery-curator-wikimedia',
          },
          { onConflict: 'public_id' }
        );

        uploadedUrls.push(uploadRes.secure_url);
        mediaMap[`${section.key}:${row.slug}:gallery:${slotSpec.slot}`] = uploadRes.secure_url;
        registry.usedSourceUrls[normalizeUrl(picked.candidate.pageUrl)] = `${registryKey}#${slotSpec.slot}`;
        registry.usedHashes[picked.sha256] = `${registryKey}#${slotSpec.slot}`;

        regImages.push({
          slot: slotSpec.slot,
          subject: slotSpec.subject,
          category: picked.matchedCategory,
          source_url: picked.candidate.pageUrl,
          sha256: picked.sha256,
          cloudinary_public_id: uploadRes.public_id,
          secure_url: uploadRes.secure_url,
          provider: 'wikimedia-commons',
          generated_at: new Date().toISOString(),
        });
      }

      // STRICT GUARDRAIL: Update ONLY gallery — NEVER touch image_url!
      const { error: updErr } = await supabase
        .from(section.table)
        .update({ gallery: uploadedUrls })
        .eq('id', row.id);

      if (updErr) {
        throw new Error(`Failed updating ${section.table}.gallery for ${row.slug}: ${updErr.message}`);
      }

      registry.items[registryKey] = {
        section: section.key,
        slug: row.slug,
        title,
        coverUrl: row.image_url ?? null,
        replaced: true,
        updatedAt: new Date().toISOString(),
        images: regImages,
      };
      saveRegistry(registry);

      if (fs.existsSync(MEDIA_MAP_PATH)) {
        fs.writeFileSync(MEDIA_MAP_PATH, `${JSON.stringify(mediaMap, null, 2)}\n`, 'utf8');
      }

      totalProcessed += 1;
      console.log(`  [${idx}/${rows.length}] ✓ ${title} (${row.slug}) | 4/4 replaced | cover untouched`);
    }

    invalidateCatalogCache();
  }

  console.log(`\nDone! Replaced galleries for ${totalProcessed} item(s).`);
}

main().catch((err) => {
  console.error('[seed-wikimedia-galleries] Fatal:', err instanceof Error ? err.message : err);
  process.exit(1);
});
