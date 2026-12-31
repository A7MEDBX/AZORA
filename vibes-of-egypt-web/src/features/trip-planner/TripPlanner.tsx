import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ApiClientError } from '@/api/client';
import {
  fetchDestinations,
  fetchTourBySlug,
  fetchPackageBySlug,
  fetchCruiseBySlug,
  fetchExperienceBySlug,
  fetchDestinationBySlug,
} from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedTransField, getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import { submitTripPlan } from '@/services/inquiriesService';
import styles from './TripPlanner.module.css';

type SelectedTripType = 'tour' | 'package' | 'cruise' | 'experience' | 'destination';

interface SelectedTripInfo {
  type: SelectedTripType;
  slug: string;
  title: string;
  category: string;
  duration?: string;
  destination?: string;
  price?: number;
  originalPrice?: number;
  discount?: string;
  priceUnit?: string;
  image?: string;
  description?: string;
  detailUrl: string;
}

interface TripPlannerData {
  destinations: string[];
  travelDates: string;
  flexibleDates: boolean;
  duration: string;
  partySize: string;
  adultsCount: number;
  childrenCount: number;
  travelerType: string;
  interests: string[];
  travelStyle: string;
  budgetPerPerson: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  specialRequests: string;
}

function parseQueryTarget(params: URLSearchParams): { type: SelectedTripType; slug: string } | null {
  const explicitType = params.get('type')?.toLowerCase() as SelectedTripType | undefined;
  const explicitSlug = params.get('slug')?.trim();
  if (
    explicitType &&
    explicitSlug &&
    ['tour', 'package', 'cruise', 'experience', 'destination'].includes(explicitType)
  ) {
    return { type: explicitType, slug: explicitSlug };
  }

  const legacyPairs: [string, SelectedTripType][] = [
    ['tour', 'tour'],
    ['package', 'package'],
    ['cruise', 'cruise'],
    ['experience', 'experience'],
    ['destination', 'destination'],
  ];

  for (const [key, type] of legacyPairs) {
    const val = params.get(key)?.trim();
    if (val) return { type, slug: val };
  }

  return null;
}

export const TripPlanner: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { language, t, localizePath } = useLanguage();
  const plannerCardRef = useRef<HTMLDivElement>(null);
  const submittingRef = useRef(false);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const { data: destinations } = useAsyncData(
    () => fetchDestinations(language),
    [language],
    []
  );

  const formatTypeLabel = (type: SelectedTripType): string => {
    switch (type) {
      case 'tour':
        return t('planner_type_tour', 'Private Day Tour');
      case 'package':
        return t('planner_type_package', 'Multi-Day Package');
      case 'cruise':
        return t('planner_type_cruise', 'Nile Cruise');
      case 'experience':
        return t('planner_type_experience', 'Curated Experience');
      case 'destination':
        return t('planner_type_destination', 'Destination Journey');
    }
  };

  const mode1Steps = [
    t('planner_m1_step1', 'Confirm Journey'),
    t('planner_m1_step2', 'Trip Preferences'),
    t('planner_m1_step3', 'Traveler Details'),
    t('planner_m1_step4', 'Review & Send'),
  ];

  const mode2Steps = [
    t('planner_m2_step1', 'Destinations'),
    t('planner_m2_step2', 'Dates & Duration'),
    t('planner_m2_step3', 'Travel Party'),
    t('planner_m2_step4', 'Interests'),
    t('planner_m2_step5', 'Style & Budget'),
    t('planner_m2_step6', 'Contact Info'),
    t('planner_m2_step7', 'Review'),
  ];

  const durationCards = [
    {
      value: '4 - 7 Days',
      title: t('planner_dur1_title', '4 - 7 Days'),
      desc: t('planner_dur1_desc', 'Highlights: Cairo, Pyramids & Luxor'),
    },
    {
      value: '8 - 10 Days',
      title: t('planner_dur2_title', '8 - 10 Days'),
      desc: t('planner_dur2_desc', 'The Classic: Cairo, Pyramids & 4-Night Luxury Cruise'),
    },
    {
      value: '11 - 14 Days',
      title: t('planner_dur3_title', '11 - 14 Days'),
      desc: t('planner_dur3_desc', 'The Grand Tour: Cairo, Nile Cruise & Red Sea Resort'),
    },
    {
      value: '15+ Days',
      title: t('planner_dur4_title', '15+ Days'),
      desc: t('planner_dur4_desc', 'Comprehensive Odyssey: Nile, Oases & Desert Safaris'),
    },
  ];

  const travelerTypeCards = [
    {
      icon: '🥂',
      value: 'Couples / Romance',
      title: t('planner_party_couples_title', 'Couples / Romance'),
      desc: t('planner_party_couples_desc', 'Private suites, candlelit dinners, tranquil Dahabiya'),
    },
    {
      icon: '👨‍👩‍👧‍👦',
      value: 'Family with Children',
      title: t('planner_party_family_title', 'Family with Children'),
      desc: t('planner_party_family_desc', 'Kid-friendly Egyptologist treasure hunts & resorts'),
    },
    {
      icon: '🧭',
      value: 'Solo Discerning Traveler',
      title: t('planner_party_solo_title', 'Solo Discerning Traveler'),
      desc: t('planner_party_solo_desc', 'Dedicated personal guide, driver & full flexibility'),
    },
    {
      icon: '🏛️',
      value: 'Private Friends / Group',
      title: t('planner_party_group_title', 'Private Friends / Group'),
      desc: t('planner_party_group_desc', 'Full vessel charter or private villa experiences'),
    },
  ];

  const interestOptions = [
    { value: 'Antiquities & Royal Tombs', label: t('planner_int_antiquities', 'Antiquities & Royal Tombs') },
    { value: 'Nile Sailing / Dahabiya', label: t('planner_int_nile', 'Nile Sailing / Dahabiya') },
    { value: 'Grand Egyptian Museum VIP', label: t('planner_int_gem', 'Grand Egyptian Museum VIP') },
    { value: 'Hot Air Balloon Sunrise', label: t('planner_int_balloon', 'Hot Air Balloon Sunrise') },
    { value: 'Desert Safaris & Stargazing', label: t('planner_int_desert', 'Desert Safaris & Stargazing') },
    { value: 'Red Sea Diving & Coral Reefs', label: t('planner_int_redsea', 'Red Sea Diving & Coral Reefs') },
    { value: 'Authentic Nubian Encounters', label: t('planner_int_nubian', 'Authentic Nubian Encounters') },
    { value: 'Historic Culinary & Food Tours', label: t('planner_int_culinary', 'Historic Culinary & Food Tours') },
    { value: 'Relaxation & Five-Star Spas', label: t('planner_int_spa', 'Relaxation & Five-Star Spas') },
  ];

  const styleOptions = [
    {
      value: 'Ultra Luxury 5★ Suites',
      title: t('planner_style1_title', 'Ultra Luxury 5★ Suites'),
      desc: t('planner_style1_desc', 'Four Seasons, St. Regis, Sofitel Old Cataract Palace, Private Dahabiya'),
    },
    {
      value: 'Boutique Heritage & River Yacht',
      title: t('planner_style2_title', 'Boutique Heritage & River Yacht'),
      desc: t('planner_style2_desc', 'Intimate historical hotels, exclusive 6-suite Dahabiya sailings'),
    },
    {
      value: 'Classic 5★ Comfort',
      title: t('planner_style3_title', 'Classic 5★ Comfort'),
      desc: t('planner_style3_desc', 'Deluxe international 5-star hotels & modern luxury river cruisers'),
    },
  ];

  const queryTarget = useMemo(() => parseQueryTarget(searchParams), [searchParams]);
  const isSpecificMode = Boolean(queryTarget);

  const [selectedTrip, setSelectedTrip] = useState<SelectedTripInfo | null>(null);
  const [loadingTrip, setLoadingTrip] = useState(false);

  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submissionMode, setSubmissionMode] = useState<'production' | 'dev'>('production');
  const [submissionRef, setSubmissionRef] = useState('VOE-2026-8472');
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [data, setData] = useState<TripPlannerData>({
    destinations: ['cairo-giza', 'luxor'],
    travelDates: '',
    flexibleDates: true,
    duration: '8 - 10 Days',
    partySize: '2 Travelers (Couples)',
    adultsCount: 2,
    childrenCount: 0,
    travelerType: 'Couples / Romance',
    interests: ['Antiquities & Royal Tombs', 'Nile Sailing / Dahabiya'],
    travelStyle: 'Ultra Luxury 5★ Suites',
    budgetPerPerson: '$3,500 - $6,000 / person',
    fullName: '',
    email: '',
    phone: '',
    country: '',
    specialRequests: '',
  });

  // Load selected item details for Mode 1 (persists cleanly across refreshes & language changes)
  useEffect(() => {
    const travelersParam = searchParams.get('travelers');
    const dateParam = searchParams.get('date');

    if (travelersParam) {
      const parsed = parseInt(travelersParam, 10);
      setData((prev) => ({
        ...prev,
        partySize: `${travelersParam} Travelers`,
        adultsCount: Number.isNaN(parsed) ? prev.adultsCount : Math.max(1, parsed),
      }));
    }
    if (dateParam) {
      setData((prev) => ({ ...prev, travelDates: dateParam, flexibleDates: false }));
    }

    if (!queryTarget) {
      setSelectedTrip(null);
      setLoadingTrip(false);
      return;
    }

    let cancelled = false;
    setLoadingTrip(true);
    setErrorMsg('');

    const loadItem = async (): Promise<SelectedTripInfo | null> => {
      const { type, slug } = queryTarget;
      const perPersonUnit = t('per_person_slash', '/ person');
      const perCabinUnit = t('per_cabin', '/ cabin');
      const egyptLabel = t('card_egypt', 'Egypt');

      if (type === 'tour') {
        const item = await fetchTourBySlug(slug, language);
        if (!item) return null;
        return {
          type,
          slug: item.slug || slug,
          title: getLocalizedValue(item, 'title', language),
          category: getLocalizedValue(item, 'category', language) || t('private_tour', 'Private Tour'),
          duration: getLocalizedValue(item, 'duration', language),
          destination:
            (item.destination ? getLocalizedValue(item.destination, 'name', language) : '') ||
            getLocalizedValue(item, 'city', language) ||
            item.destinationName ||
            egyptLabel,
          price: item.price,
          originalPrice: item.originalPrice,
          discount: getLocalizedValue(item, 'discount', language) || undefined,
          priceUnit: perPersonUnit,
          image: item.image,
          description:
            getLocalizedValue(item, 'overview', language) ||
            getLocalizedValue(item, 'description', language),
          detailUrl: `/tours/${item.slug || slug}`,
        };
      }
      if (type === 'package') {
        const item = await fetchPackageBySlug(slug, language);
        if (!item) return null;
        return {
          type,
          slug: item.slug || slug,
          title: getLocalizedValue(item, 'title', language),
          category: getLocalizedValue(item, 'category', language) || t('card_package_default', 'Package'),
          duration:
            getLocalizedValue(item, 'duration', language) ||
            `${item.durationDays} ${t('days', 'Days')} / ${item.durationNights} ${t('nights', 'Nights')}`,
          destination:
            getLocalizedValue(item, 'route', language) ||
            item.destinationsCovered?.join(' • ') ||
            egyptLabel,
          price: item.price,
          originalPrice: item.originalPrice,
          discount: getLocalizedValue(item, 'discount', language) || undefined,
          priceUnit: perPersonUnit,
          image: item.image,
          description:
            getLocalizedValue(item, 'overview', language) ||
            getLocalizedValue(item, 'description', language),
          detailUrl: `/packages/${item.slug || slug}`,
        };
      }
      if (type === 'cruise') {
        const item = await fetchCruiseBySlug(slug, language);
        if (!item) return null;
        return {
          type,
          slug: item.slug || slug,
          title: getLocalizedValue(item, 'title', language),
          category:
            getLocalizedValue(item, 'vesselType', language) ||
            getLocalizedValue(item, 'cruiseType', language) ||
            t('nav_cruises', 'Nile Cruises'),
          duration:
            getLocalizedValue(item, 'duration', language) ||
            `${item.durationNights} ${t('nights', 'Nights')}`,
          destination: getLocalizedValue(item, 'route', language) || 'Luxor – Aswan',
          price: item.price,
          originalPrice: item.originalPrice,
          discount: getLocalizedValue(item, 'discount', language) || undefined,
          priceUnit: perCabinUnit,
          image: item.image,
          description:
            getLocalizedValue(item, 'lead', language) ||
            getLocalizedValue(item, 'description', language),
          detailUrl: `/nile-cruises/${item.slug || slug}`,
        };
      }
      if (type === 'experience') {
        const item = await fetchExperienceBySlug(slug, language);
        if (!item) return null;
        return {
          type,
          slug: item.slug || slug,
          title: getLocalizedValue(item, 'title', language),
          category:
            getLocalizedValue(item, 'category', language) ||
            t('planner_type_experience', 'Curated Experience'),
          duration: getLocalizedValue(item, 'duration', language),
          destination:
            (item.destination ? getLocalizedValue(item.destination, 'name', language) : '') ||
            getLocalizedValue(item, 'location', language) ||
            egyptLabel,
          price: item.price,
          originalPrice: item.originalPrice,
          discount: getLocalizedValue(item, 'discount', language) || undefined,
          priceUnit: perPersonUnit,
          image: item.image,
          description: getLocalizedValue(item, 'description', language),
          detailUrl: `/experiences/${item.slug || slug}`,
        };
      }
      const destRes = await fetchDestinationBySlug(slug, language);
      if (!destRes?.destination) return null;
      const d = destRes.destination;
      const dName = getLocalizedValue(d, 'name', language);
      return {
        type: 'destination',
        slug: d.slug || slug,
        title: `${t('detail_plan_bespoke_journey', 'Plan Bespoke Journey')} — ${dName}`,
        category: getLocalizedValue(d, 'category', language) || t('search_type_destination', 'Destination'),
        duration:
          getLocalizedTransField(d, 'recommendedStay', language, d.practicalInfo?.recommendedStay ?? '') ||
          t('card_flexible', 'Flexible'),
        destination: dName,
        price: d.startingPrice || undefined,
        priceUnit: perPersonUnit,
        image: d.heroImage || d.image,
        description:
          getLocalizedValue(d, 'shortDescription', language) ||
          getLocalizedValue(d, 'description', language),
        detailUrl: `/destinations/${d.slug || slug}`,
      };
    };

    loadItem()
      .then((info) => {
        if (cancelled) return;
        if (info) {
          setSelectedTrip(info);
        } else {
          setSelectedTrip({
            type: queryTarget.type,
            slug: queryTarget.slug,
            title: queryTarget.slug
              .split('-')
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(' '),
            category: formatTypeLabel(queryTarget.type),
            detailUrl: '/filter',
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSelectedTrip({
            type: queryTarget.type,
            slug: queryTarget.slug,
            title: queryTarget.slug
              .split('-')
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(' '),
            category: formatTypeLabel(queryTarget.type),
            detailUrl: '/filter',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTrip(false);
      });

    return () => {
      cancelled = true;
    };
  }, [queryTarget, searchParams, language]);

  const switchToCustomMode = () => {
    setSearchParams({});
    setSelectedTrip(null);
    setCurrentStep(1);
    setErrorMsg('');
    setFieldErrors({});
  };

  const toggleDestination = (slug: string) => {
    setData((prev) => {
      const exists = prev.destinations.includes(slug);
      return {
        ...prev,
        destinations: exists
          ? prev.destinations.filter((s) => s !== slug)
          : [...prev.destinations, slug],
      };
    });
    setErrorMsg('');
  };

  const toggleInterest = (interest: string) => {
    setData((prev) => {
      const exists = prev.interests.includes(interest);
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((i) => i !== interest)
          : [...prev.interests, interest],
      };
    });
  };

  const validateContactFields = (): boolean => {
    const errs: Record<string, string> = {};
    if (data.fullName.trim().length < 2) {
      errs.fullName = t('planner_err_name', 'Please provide your full name (at least 2 characters).');
    }
    if (
      !data.email.trim() ||
      !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(data.email.trim())
    ) {
      errs.email = t('planner_err_email', 'Please enter a valid email address (e.g. name@example.com).');
    }
    if (data.phone.trim().length < 6) {
      errs.phone = t('planner_err_phone', 'Please enter a valid phone or WhatsApp number (at least 6 digits).');
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setErrorMsg(t('planner_err_contact_all', 'Please complete all required traveler contact fields below.'));
      return false;
    }
    return true;
  };

  const validateStep = (): boolean => {
    setErrorMsg('');
    setFieldErrors({});

    if (isSpecificMode) {
      if (currentStep === 3) {
        return validateContactFields();
      }
      return true;
    }

    if (currentStep === 1 && data.destinations.length === 0) {
      setErrorMsg(t('planner_err_dest', 'Please select at least one Egyptian destination for your journey.'));
      return false;
    }
    if (currentStep === 4 && data.interests.length === 0) {
      setErrorMsg(t('planner_err_interest', 'Please select at least one area of interest.'));
      return false;
    }
    if (currentStep === 6) {
      return validateContactFields();
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep()) {
      setCurrentStep((prev) => prev + 1);
      if (plannerCardRef.current && typeof plannerCardRef.current.scrollIntoView === 'function') {
        plannerCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleBack = () => {
    setErrorMsg('');
    setFieldErrors({});
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!validateStep()) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const isoStartDate = /^\d{4}-\d{2}-\d{2}$/.test(data.travelDates.trim())
        ? data.travelDates.trim()
        : undefined;

      if (isSpecificMode && selectedTrip) {
        const parsedDuration = parseInt(selectedTrip.duration || '', 10);
        const durationDays = Number.isNaN(parsedDuration)
          ? 1
          : Math.min(90, Math.max(1, parsedDuration));
        const tripUrl = `${window.location.origin}${selectedTrip.detailUrl}`;

        const noteParts = [
          `Selected Trip: ${selectedTrip.title}`,
          `Type: ${formatTypeLabel(selectedTrip.type)}`,
          `Slug: ${selectedTrip.slug}`,
          `URL: ${tripUrl}`,
          selectedTrip.duration ? `Duration: ${selectedTrip.duration}` : '',
          selectedTrip.price ? `Listed Price: $${selectedTrip.price} ${selectedTrip.priceUnit || ''}` : '',
          selectedTrip.discount ? `Active Offer: ${selectedTrip.discount}` : '',
          data.specialRequests.trim() ? `Special Requests: ${data.specialRequests.trim()}` : '',
        ].filter(Boolean);

        const safeDestination = (selectedTrip.destination || selectedTrip.slug || 'Egypt')
          .trim()
          .slice(0, 100);
        const safeCategory = (selectedTrip.category || 'Private Journey').trim().slice(0, 100);

        const result = await submitTripPlan({
          fullName: data.fullName,
          email: data.email,
          phone: data.phone || undefined,
          country: data.country || undefined,
          travelStartDate: isoStartDate,
          isDatesFlexible: data.flexibleDates,
          durationDays,
          adultsCount: Math.max(1, data.adultsCount),
          childrenCount: Math.max(0, data.childrenCount),
          preferredDestinations: [safeDestination],
          interests: [safeCategory],
          accommodationPreference: safeCategory,
          budgetPerPerson: selectedTrip.price ? `$${selectedTrip.price}` : undefined,
          additionalNotes: noteParts.join(' | ').slice(0, 3000),
          preferredLanguage: language,
          request_mode: 'specific',
          target_type: selectedTrip.type,
          target_slug: selectedTrip.slug,
          target_title: selectedTrip.title,
        });

        const shortRef = result.id.startsWith('mock-')
          ? `VOE-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
          : `VOE-${result.id.slice(0, 8).toUpperCase()}`;
        setSubmissionRef(shortRef);
        setSubmissionMode(result.mode);
        setIsSubmitted(true);
      } else {
        const parsedAdults = parseInt(data.partySize, 10);
        const adultsCount = Number.isNaN(parsedAdults) ? 2 : Math.max(1, parsedAdults);
        const parsedDuration = parseInt(data.duration, 10);
        const durationDays = Number.isNaN(parsedDuration) ? 8 : Math.max(1, parsedDuration);

        const noteParts = [
          !isoStartDate && data.travelDates.trim() ? `Preferred Dates: ${data.travelDates.trim()}` : '',
          data.travelerType ? `Traveler Type: ${data.travelerType}` : '',
          data.specialRequests.trim() ? data.specialRequests.trim() : '',
        ].filter(Boolean);

        const result = await submitTripPlan({
          fullName: data.fullName,
          email: data.email,
          phone: data.phone || undefined,
          country: data.country || undefined,
          travelStartDate: isoStartDate,
          isDatesFlexible: data.flexibleDates,
          durationDays,
          adultsCount,
          childrenCount: 0,
          preferredDestinations: data.destinations,
          interests: data.interests,
          accommodationPreference: data.travelStyle,
          budgetPerPerson: data.budgetPerPerson,
          additionalNotes: noteParts.length > 0 ? noteParts.join(' | ') : undefined,
          preferredLanguage: language,
          request_mode: 'custom',
        });

        const shortRef = result.id.startsWith('mock-')
          ? `VOE-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
          : `VOE-${result.id.slice(0, 8).toUpperCase()}`;
        setSubmissionRef(shortRef);
        setSubmissionMode(result.mode);
        setIsSubmitted(true);
      }
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        if (err.status === 400 && Object.keys(err.fieldErrors).length > 0) {
          const fieldMessages = Object.entries(err.fieldErrors)
            .map(([field, message]) => `${field}: ${message}`)
            .join(' • ');
          setErrorMsg(`${t('contact_err_review', 'Please review the highlighted fields below and try again.')} (${fieldMessages})`);
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : t('planner_err_network', 'Unable to transmit your request. Please check your network and try again.')
        );
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const stepLabels = isSpecificMode ? mode1Steps : mode2Steps;
  const totalSteps = stepLabels.length;
  const progressPercent = Math.min(100, Math.round((currentStep / totalSteps) * 100));

  const formatAdultsChildren = () => {
    const adultsText = `${data.adultsCount} ${
      data.adultsCount === 1
        ? t('planner_adult_single', 'Adult')
        : t('planner_adult_plural', 'Adults')
    }`;
    if (data.childrenCount > 0) {
      return `${adultsText}, ${data.childrenCount} ${
        data.childrenCount === 1
          ? t('planner_child_single', 'Child')
          : t('planner_child_plural', 'Children')
      }`;
    }
    return adultsText;
  };

  const selectedDestinationLabels = data.destinations
    .map((slug) => {
      const match = destinations.find((d) => d.slug === slug);
      return match ? getLocalizedValue(match, 'name', language) : slug;
    })
    .join(', ');

  // ============================================================================
  // Success State
  // ============================================================================
  if (isSubmitted) {
    return (
      <div className={styles.plannerCard}>
        <div className={styles.successCard}>
          <div className={styles.successIcon}>✨</div>
          <h2 className={styles.successHeading}>
            {isSpecificMode && selectedTrip
              ? t('planner_success_specific_title', 'Trip Request Received')
              : t('planner_success_custom_title', 'Bespoke Journey Requested')}
          </h2>
          <div className={styles.refNumber}>
            {t('planner_success_ref', 'Inquiry Reference:')} {submissionRef}
          </div>
          <p className={styles.successText}>
            {t('planner_success_thank_you', 'Thank you,')} <strong>{data.fullName}</strong>.{' '}
            {isSpecificMode && selectedTrip
              ? `${t('planner_success_request_for', 'Your request for')} "${selectedTrip.title}"`
              : t('planner_success_blueprint', 'Your customized itinerary blueprint')}{' '}
            {t(
              'planner_success_body_after',
              'has been dispatched to our Senior Egyptologist Curatorial Directorate. A dedicated Concierge Director will send a tailored confirmation and quotation within 24 hours to'
            )}{' '}
            <strong>{data.email}</strong>.
          </p>

          {submissionMode === 'dev' && (
            <div
              style={{
                background: 'rgba(217, 119, 6, 0.1)',
                color: '#b45309',
                border: '1px dashed #d97706',
                borderRadius: '8px',
                padding: '0.75rem 1rem',
                margin: '0 auto 1.5rem',
                maxWidth: '36rem',
                fontSize: '0.82rem',
              }}
            >
              🛠️ <strong>Dev Mode:</strong> Inquiry logged to console.
            </div>
          )}

          <div className={styles.reviewBox}>
            {isSpecificMode && selectedTrip ? (
              <>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>
                    {t('planner_review_selected_journey', 'Selected Journey:')}
                  </span>
                  <span className={styles.reviewValue}>{selectedTrip.title}</span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>
                    {t('planner_review_journey_type', 'Journey Type:')}
                  </span>
                  <span className={styles.reviewValue}>{formatTypeLabel(selectedTrip.type)}</span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>
                    {t('planner_review_travelers', 'Travelers:')}
                  </span>
                  <span className={styles.reviewValue}>{formatAdultsChildren()}</span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>
                    {t('planner_review_date', 'Preferred Travel Date:')}
                  </span>
                  <span className={styles.reviewValue}>
                    {data.travelDates || t('planner_review_flexible_dates', 'Flexible dates')}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>
                    {t('planner_review_destinations', 'Destinations:')}
                  </span>
                  <span className={styles.reviewValue}>{selectedDestinationLabels}</span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>
                    {t('planner_review_duration', 'Duration & Timing:')}
                  </span>
                  <span className={styles.reviewValue}>
                    {durationCards.find((c) => c.value === data.duration)?.title || data.duration}
                  </span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>
                    {t('planner_review_party', 'Travel Party:')}
                  </span>
                  <span className={styles.reviewValue}>{data.partySize}</span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>
                    {t('planner_review_hospitality', 'Hospitality Standard:')}
                  </span>
                  <span className={styles.reviewValue}>
                    {styleOptions.find((s) => s.value === data.travelStyle)?.title || data.travelStyle}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className={styles.successActions}>
            <Link to={localizePath('/filter')} className={styles.backBtn}>
              {t('planner_success_explore_more', 'Explore More Journeys')}
            </Link>
            <button
              type="button"
              onClick={() => {
                setIsSubmitted(false);
                setCurrentStep(1);
              }}
              className={styles.nextBtn}
              style={{ marginLeft: 0 }}
            >
              {t('planner_success_plan_another', 'Plan Another Journey')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // Main Dual-Mode Planner Shell
  // ============================================================================
  return (
    <div ref={plannerCardRef} className={styles.plannerCard}>
      {/* Mode Header */}
      <div className={styles.modeHeader}>
        <span className={styles.modePill}>
          <span>
            ✦{' '}
            {isSpecificMode
              ? t('planner_mode_specific_pill', 'Specific Trip Request')
              : t('planner_mode_custom_pill', 'Bespoke Custom Planner')}
          </span>
        </span>
        {isSpecificMode ? (
          <button type="button" onClick={switchToCustomMode} className={styles.modeSwitchBtn}>
            {t('planner_switch_to_custom', 'Switch to Custom Trip Planner')}
          </button>
        ) : (
          <Link to={localizePath('/filter')} className={styles.modeSwitchBtn}>
            {t('planner_browse_ready', 'Or Browse Ready-Made Journeys →')}
          </Link>
        )}
      </div>

      {/* Elegant Step Progress Indicator */}
      <div className={styles.stepperWrap}>
        <div className={styles.stepperList}>
          {stepLabels.map((label, index) => {
            const stepNum = index + 1;
            const isActive = stepNum === currentStep;
            const isDone = stepNum < currentStep;
            return (
              <div key={`${index}-${label}`} className={styles.stepperItem}>
                <span
                  className={`${styles.stepperCircle} ${
                    isActive
                      ? styles.stepperCircleActive
                      : isDone
                      ? styles.stepperCircleDone
                      : ''
                  }`}
                >
                  {isDone ? '✓' : stepNum}
                </span>
                <span
                  className={`${styles.stepperLabel} ${
                    isActive ? styles.stepperLabelActive : ''
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
        <div className={styles.progressBarTrack}>
          <div className={styles.progressBarFill} style={{ width: `${progressPercent}%` }} />
        </div>
        <div className={styles.stepHeaderMeta}>
          <span>
            {t('planner_step_label', 'Step')} {currentStep} {t('planner_step_of', 'of')}{' '}
            {totalSteps} — {stepLabels[currentStep - 1]}
          </span>
          <span>
            {progressPercent}% {t('planner_step_complete', 'Complete')}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {isSpecificMode ? (
          <>
            {/* Mode 1 — Step 1: Confirm Selected Journey */}
            {currentStep === 1 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m1_s1_title', 'Confirm Your Selected Journey')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m1_s1_sub',
                    'Review your chosen itinerary below. In the next steps you will select your travel dates, party size, and contact details so our concierge can finalize your private reservation.'
                  )}
                </p>

                {loadingTrip ? (
                  <div className={styles.reviewBox} style={{ textAlign: 'center', color: '#7c776d' }}>
                    {t('planner_loading_trip', 'Loading your selected journey details...')}
                  </div>
                ) : selectedTrip ? (
                  <div className={styles.selectedJourneyCard}>
                    {selectedTrip.image && (
                      <div className={styles.selectedJourneyMedia}>
                        <img
                          {...buildResponsiveImageProps(selectedTrip.image, 'card')}
                          alt={selectedTrip.title}
                          className={styles.selectedJourneyImg}
                          loading="lazy"
                          decoding="async"
                        />
                        <span className={styles.selectedJourneyBadge}>
                          {formatTypeLabel(selectedTrip.type)}
                        </span>
                        {selectedTrip.discount && (
                          <span className={styles.selectedJourneyDiscount}>
                            {selectedTrip.discount}
                          </span>
                        )}
                      </div>
                    )}
                    <div className={styles.selectedJourneyBody}>
                      <h4 className={styles.selectedJourneyTitle}>{selectedTrip.title}</h4>
                      <div className={styles.selectedJourneyMeta}>
                        {selectedTrip.destination && <span>📍 {selectedTrip.destination}</span>}
                        {selectedTrip.duration && <span>⏱️ {selectedTrip.duration}</span>}
                        <span>✦ {selectedTrip.category}</span>
                      </div>
                      {selectedTrip.description && (
                        <p className={styles.selectedJourneyDesc}>{selectedTrip.description}</p>
                      )}
                      <div className={styles.selectedJourneyFooter}>
                        {selectedTrip.price ? (
                          <div className={styles.selectedPriceRow}>
                            {selectedTrip.originalPrice &&
                              selectedTrip.originalPrice > selectedTrip.price && (
                                <span className={styles.selectedOriginalPrice}>
                                  ${selectedTrip.originalPrice}
                                </span>
                              )}
                            <span className={styles.selectedCurrentPrice}>
                              ${selectedTrip.price}
                            </span>
                            <span className={styles.selectedPriceUnit}>
                              {selectedTrip.priceUnit || t('per_person_slash', '/ person')}
                            </span>
                          </div>
                        ) : (
                          <span className={styles.selectedPriceUnit}>
                            {t('planner_custom_quotation', 'Custom Quotation')}
                          </span>
                        )}

                        <div className={styles.selectedJourneyActions}>
                          <Link to={localizePath('/filter')} className={styles.subtleActionLink}>
                            {t('planner_change_trip', 'Change Trip')}
                          </Link>
                          <button
                            type="button"
                            onClick={switchToCustomMode}
                            className={styles.subtleActionLink}
                          >
                            {t('planner_custom_planner_btn', 'Custom Planner')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* Mode 1 — Step 2: Trip Preferences */}
            {currentStep === 2 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m1_s2_title', 'Select Your Travel Dates & Preferences')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m1_s2_sub',
                    'Tell us when you plan to travel and how many guests will be joining this private journey.'
                  )}
                </p>

                <div className={styles.fieldsGrid}>
                  <div className={styles.formGroup}>
                    <label htmlFor="m1-date">
                      {t('planner_preferred_start_date', 'Preferred Start Date')}
                    </label>
                    <input
                      id="m1-date"
                      type="date"
                      min={todayIso}
                      value={data.travelDates}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, travelDates: e.target.value }))
                      }
                      className={styles.input}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-flex">
                      {t('planner_date_flexibility', 'Date Flexibility')}
                    </label>
                    <select
                      id="m1-flex"
                      value={data.flexibleDates ? 'yes' : 'no'}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, flexibleDates: e.target.value === 'yes' }))
                      }
                      className={styles.select}
                    >
                      <option value="yes">{t('planner_flex_yes', 'Dates are flexible (± 1–2 weeks)')}</option>
                      <option value="no">{t('planner_flex_no', 'Exact dates fixed')}</option>
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-adults">{t('planner_adults_label', 'Adults (12+ Years)')}</label>
                    <select
                      id="m1-adults"
                      value={data.adultsCount}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, adultsCount: Number(e.target.value) }))
                      }
                      className={styles.select}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((num) => (
                        <option key={num} value={num}>
                          {num}{' '}
                          {num === 1
                            ? t('planner_adult_single', 'Adult')
                            : t('planner_adult_plural', 'Adults')}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-children">
                      {t('planner_children_label', 'Children (Under 12)')}
                    </label>
                    <select
                      id="m1-children"
                      value={data.childrenCount}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, childrenCount: Number(e.target.value) }))
                      }
                      className={styles.select}
                    >
                      {[0, 1, 2, 3, 4, 5, 6].map((num) => (
                        <option key={num} value={num}>
                          {num === 0
                            ? t('planner_no_children', 'No Children')
                            : `${num} ${
                                num === 1
                                  ? t('planner_child_single', 'Child')
                                  : t('planner_child_plural', 'Children')
                              }`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Mode 1 — Step 3: Traveler Details */}
            {currentStep === 3 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m1_s3_title', 'Your Contact & Traveler Details')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m1_s3_sub',
                    'Our Cairo-based concierge will send your personalized itinerary confirmation and pricing directly to you.'
                  )}
                </p>

                <div className={styles.fieldsGrid}>
                  <div className={styles.formGroup}>
                    <label htmlFor="m1-name">{t('planner_full_name', 'Full Name *')}</label>
                    <input
                      id="m1-name"
                      type="text"
                      autoComplete="name"
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      aria-describedby={fieldErrors.fullName ? 'm1-name-error' : undefined}
                      value={data.fullName}
                      onChange={(e) => {
                        setData((prev) => ({ ...prev, fullName: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                      }}
                      placeholder="Sarah Mitchell"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.fullName && (
                      <span id="m1-name-error" role="alert" className={styles.fieldError}>
                        {fieldErrors.fullName}
                      </span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-email">{t('planner_email', 'Email Address *')}</label>
                    <input
                      id="m1-email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'm1-email-error' : undefined}
                      value={data.email}
                      onChange={(e) => {
                        setData((prev) => ({ ...prev, email: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, email: '' }));
                      }}
                      placeholder="sarah@example.com"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.email && (
                      <span id="m1-email-error" role="alert" className={styles.fieldError}>
                        {fieldErrors.email}
                      </span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-phone">
                      {t('planner_phone', 'Phone / WhatsApp (with Country Code) *')}
                    </label>
                    <input
                      id="m1-phone"
                      type="tel"
                      autoComplete="tel"
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={fieldErrors.phone ? 'm1-phone-error' : undefined}
                      value={data.phone}
                      onChange={(e) => {
                        setData((prev) => ({ ...prev, phone: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, phone: '' }));
                      }}
                      placeholder="+49 170 1234567"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.phone && (
                      <span id="m1-phone-error" role="alert" className={styles.fieldError}>
                        {fieldErrors.phone}
                      </span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-country">
                      {t('planner_nationality', 'Nationality / Country')}
                    </label>
                    <input
                      id="m1-country"
                      type="text"
                      autoComplete="country-name"
                      value={data.country}
                      onChange={(e) => setData((prev) => ({ ...prev, country: e.target.value }))}
                      placeholder={t('planner_nationality', 'Nationality / Country')}
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="m1-notes">
                    {t('planner_special_requests', 'Special Requests or Notes')}
                  </label>
                  <textarea
                    id="m1-notes"
                    rows={3}
                    value={data.specialRequests}
                    onChange={(e) =>
                      setData((prev) => ({ ...prev, specialRequests: e.target.value }))
                    }
                    placeholder={t(
                      'planner_special_requests_placeholder',
                      'Hotel pickup address, dietary preferences, celebration notes, or language preference for your Egyptologist...'
                    )}
                    className={styles.textarea}
                  />
                </div>
              </div>
            )}

            {/* Mode 1 — Step 4: Review & Send Request */}
            {currentStep === 4 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m1_s4_title', 'Review & Confirm Your Trip Request')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m1_s4_sub',
                    'Verify your selected journey and contact information below before dispatching your inquiry.'
                  )}
                </p>

                {selectedTrip && (
                  <div className={styles.miniTripBanner}>
                    {selectedTrip.image && (
                      <img
                        {...buildResponsiveImageProps(selectedTrip.image, 'thumbnail')}
                        alt={selectedTrip.title}
                        className={styles.miniTripThumb}
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.1em',
                          color: '#a67822',
                        }}
                      >
                        {formatTypeLabel(selectedTrip.type)}
                      </div>
                      <strong
                        style={{
                          fontFamily: 'var(--font-heading)',
                          fontSize: '1.1rem',
                          color: '#171714',
                        }}
                      >
                        {selectedTrip.title}
                      </strong>
                      <div style={{ fontSize: '0.8rem', color: '#5e5a52' }}>
                        {[
                          selectedTrip.destination,
                          selectedTrip.duration,
                          selectedTrip.price
                            ? `$${selectedTrip.price} ${selectedTrip.priceUnit || ''}`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </div>
                    </div>
                  </div>
                )}

                <div className={styles.reviewBox}>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_traveler_name', 'Traveler Name:')}
                    </span>
                    <span className={styles.reviewValue}>{data.fullName}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_email_phone', 'Email & Phone:')}
                    </span>
                    <span className={styles.reviewValue}>
                      {data.email} • {data.phone}
                    </span>
                  </div>
                  {data.country && (
                    <div className={styles.reviewItem}>
                      <span className={styles.reviewLabel}>
                        {t('planner_review_country', 'Nationality / Country:')}
                      </span>
                      <span className={styles.reviewValue}>{data.country}</span>
                    </div>
                  )}
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_date', 'Preferred Travel Date:')}
                    </span>
                    <span className={styles.reviewValue}>
                      {data.travelDates
                        ? `${data.travelDates} (${
                            data.flexibleDates
                              ? t('planner_review_flexible', 'Flexible')
                              : t('planner_review_fixed', 'Fixed')
                          })`
                        : t('planner_review_flexible_dates', 'Flexible dates')}
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_party', 'Travel Party:')}
                    </span>
                    <span className={styles.reviewValue}>{formatAdultsChildren()}</span>
                  </div>
                  {data.specialRequests.trim() && (
                    <div className={styles.reviewItem}>
                      <span className={styles.reviewLabel}>
                        {t('planner_review_requests', 'Special Requests:')}
                      </span>
                      <span className={styles.reviewValue}>{data.specialRequests.trim()}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          /* MODE 2: GENERAL CUSTOM TRIP PLANNER */
          <>
            {currentStep === 1 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m2_s1_title', 'Where would you like to travel?')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m2_s1_sub',
                    'Select all regions you wish to experience. You may combine multiple cultural and coastal stops.'
                  )}
                </p>
                <div className={styles.destChips}>
                  {destinations.map((d) => {
                    const active = data.destinations.includes(d.slug);
                    const destName = getLocalizedValue(d, 'name', language);
                    return (
                      <button
                        key={d.slug}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleDestination(d.slug)}
                        className={`${styles.destChip} ${active ? styles.destChipActive : ''}`}
                      >
                        <span>{destName}</span>
                        <span>{active ? '✓' : '+'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m2_s2_title', 'When & how long do you plan to journey?')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m2_s2_sub',
                    'Choose your ideal journey duration and tentative travel window.'
                  )}
                </p>
                <div className={styles.optionsGrid}>
                  {durationCards.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={data.duration === opt.value}
                      onClick={() => setData((prev) => ({ ...prev, duration: opt.value }))}
                      className={`${styles.optionCard} ${
                        data.duration === opt.value ? styles.optionCardActive : ''
                      }`}
                    >
                      <span className={styles.optionIcon} aria-hidden="true">⏳</span>
                      <span className={styles.optionTitle}>{opt.title}</span>
                      <span className={styles.optionDesc}>{opt.desc}</span>
                    </button>
                  ))}
                </div>

                <div className={styles.fieldsGrid}>
                  <div className={styles.formGroup}>
                    <label htmlFor="m2-date">{t('planner_preferred_dates_month', 'Preferred Travel Dates / Month')}</label>
                    <input
                      id="m2-date"
                      type="date"
                      min={todayIso}
                      value={data.travelDates}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, travelDates: e.target.value }))
                      }
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label htmlFor="m2-flex">{t('planner_date_flexibility', 'Date Flexibility')}</label>
                    <select
                      id="m2-flex"
                      value={data.flexibleDates ? 'yes' : 'no'}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, flexibleDates: e.target.value === 'yes' }))
                      }
                      className={styles.select}
                    >
                      <option value="yes">{t('planner_flex_yes', 'Dates are flexible (± 1–2 weeks)')}</option>
                      <option value="no">{t('planner_flex_no', 'Exact dates fixed')}</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m2_s3_title', 'Who is traveling in your party?')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m2_s3_sub',
                    'All our journeys are 100% private. We customize pacing to suit your specific party.'
                  )}
                </p>
                <div className={styles.optionsGrid}>
                  {travelerTypeCards.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={data.travelerType === item.value}
                      onClick={() => setData((prev) => ({ ...prev, travelerType: item.value }))}
                      className={`${styles.optionCard} ${
                        data.travelerType === item.value ? styles.optionCardActive : ''
                      }`}
                    >
                      <span className={styles.optionIcon} aria-hidden="true">{item.icon}</span>
                      <span className={styles.optionTitle}>{item.title}</span>
                      <span className={styles.optionDesc}>{item.desc}</span>
                    </button>
                  ))}
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="m2-guests">{t('planner_num_guests', 'Number of Guests')}</label>
                  <select
                    id="m2-guests"
                    value={data.partySize}
                    onChange={(e) => setData((prev) => ({ ...prev, partySize: e.target.value }))}
                    className={styles.select}
                  >
                    <option value="1 Traveler (Solo)">{t('planner_guests_1', '1 Traveler (Solo)')}</option>
                    <option value="2 Travelers (Couples)">{t('planner_guests_2', '2 Travelers (Couples)')}</option>
                    <option value="3 Travelers">{t('planner_guests_3', '3 Travelers')}</option>
                    <option value="4 Travelers (Family)">{t('planner_guests_4', '4 Travelers (Family)')}</option>
                    <option value="5-8 Travelers (Small Group)">{t('planner_guests_5_8', '5-8 Travelers (Small Group)')}</option>
                    <option value="9+ Travelers (Private Charter)">
                      {t('planner_guests_9_plus', '9+ Travelers (Private Charter)')}
                    </option>
                  </select>
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m2_s4_title', 'What passions define your voyage?')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m2_s4_sub',
                    'Select all activities you would like integrated into your bespoke itinerary.'
                  )}
                </p>
                <div className={styles.destChips}>
                  {interestOptions.map((interest) => {
                    const active = data.interests.includes(interest.value);
                    return (
                      <button
                        key={interest.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleInterest(interest.value)}
                        className={`${styles.destChip} ${active ? styles.destChipActive : ''}`}
                      >
                        <span>{interest.label}</span>
                        <span>{active ? '✓' : '+'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {currentStep === 5 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m2_s5_title', 'Preferred Hospitality & Style')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m2_s5_sub',
                    'Select your desired accommodation standard and preliminary budget guidance.'
                  )}
                </p>
                <div className={styles.optionsGrid}>
                  {styleOptions.map((style) => (
                    <button
                      key={style.value}
                      type="button"
                      aria-pressed={data.travelStyle === style.value}
                      onClick={() => setData((prev) => ({ ...prev, travelStyle: style.value }))}
                      className={`${styles.optionCard} ${
                        data.travelStyle === style.value ? styles.optionCardActive : ''
                      }`}
                    >
                      <span className={styles.optionIcon} aria-hidden="true">👑</span>
                      <span className={styles.optionTitle}>{style.title}</span>
                      <span className={styles.optionDesc}>{style.desc}</span>
                    </button>
                  ))}
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="m2-budget">
                    {t(
                      'planner_budget_label',
                      'Estimated Target Budget (Per Person, Excluding International Airfare)'
                    )}
                  </label>
                  <select
                    id="m2-budget"
                    value={data.budgetPerPerson}
                    onChange={(e) =>
                      setData((prev) => ({ ...prev, budgetPerPerson: e.target.value }))
                    }
                    className={styles.select}
                  >
                    <option value="$2,000 - $3,500 / person">
                      {t('planner_budget_1', '$2,000 – $3,500 / person (Classic Luxury)')}
                    </option>
                    <option value="$3,500 - $6,000 / person">
                      {t('planner_budget_2', '$3,500 – $6,000 / person (Signature Egypt)')}
                    </option>
                    <option value="$6,000 - $10,000+ / person">
                      {t('planner_budget_3', '$6,000 – $10,000+ / person (Ultra Luxury & Dahabiya)')}
                    </option>
                    <option value="Flexible / Undecided">
                      {t('planner_budget_4', 'Flexible / Open to Curator Recommendations')}
                    </option>
                  </select>
                </div>
              </div>
            )}

            {currentStep === 6 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m2_s6_title', 'Where shall we dispatch your itinerary?')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m2_s6_sub',
                    'Your information is guarded under our strict client confidentiality charter.'
                  )}
                </p>
                <div className={styles.fieldsGrid}>
                  <div className={styles.formGroup}>
                    <label htmlFor="m2-name">{t('planner_full_name', 'Full Name *')}</label>
                    <input
                      id="m2-name"
                      type="text"
                      autoComplete="name"
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      aria-describedby={fieldErrors.fullName ? 'm2-name-error' : undefined}
                      value={data.fullName}
                      onChange={(e) => {
                        setData((prev) => ({ ...prev, fullName: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                      }}
                      placeholder="Charles Sterling"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.fullName && (
                      <span id="m2-name-error" role="alert" className={styles.fieldError}>
                        {fieldErrors.fullName}
                      </span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m2-email">{t('planner_email', 'Email Address *')}</label>
                    <input
                      id="m2-email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'm2-email-error' : undefined}
                      value={data.email}
                      onChange={(e) => {
                        setData((prev) => ({ ...prev, email: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, email: '' }));
                      }}
                      placeholder="sterling@example.com"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.email && (
                      <span id="m2-email-error" role="alert" className={styles.fieldError}>
                        {fieldErrors.email}
                      </span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m2-phone">{t('planner_phone', 'Phone / WhatsApp (with Country Code) *')}</label>
                    <input
                      id="m2-phone"
                      type="tel"
                      autoComplete="tel"
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={fieldErrors.phone ? 'm2-phone-error' : undefined}
                      value={data.phone}
                      onChange={(e) => {
                        setData((prev) => ({ ...prev, phone: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, phone: '' }));
                      }}
                      placeholder="+49 170 1234567"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.phone && (
                      <span id="m2-phone-error" role="alert" className={styles.fieldError}>
                        {fieldErrors.phone}
                      </span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m2-country">{t('planner_country_residence', 'Country of Residence')}</label>
                    <input
                      id="m2-country"
                      type="text"
                      autoComplete="country-name"
                      value={data.country}
                      onChange={(e) => setData((prev) => ({ ...prev, country: e.target.value }))}
                      placeholder={t('planner_country_residence', 'Country of Residence')}
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="m2-notes">
                    {t('planner_m2_notes_label', 'Special Curiosities, Milestones or Accessibility Notes')}
                  </label>
                  <textarea
                    id="m2-notes"
                    rows={3}
                    value={data.specialRequests}
                    onChange={(e) =>
                      setData((prev) => ({ ...prev, specialRequests: e.target.value }))
                    }
                    placeholder={t(
                      'planner_m2_notes_placeholder',
                      'Anniversary celebrations, interest in private tomb openings, dietary needs, or specific Egyptology topics...'
                    )}
                    className={styles.textarea}
                  />
                </div>
              </div>
            )}

            {currentStep === 7 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>
                  {t('planner_m2_s7_title', 'Review Your Bespoke Blueprint')}
                </h3>
                <p className={styles.stepSub}>
                  {t(
                    'planner_m2_s7_sub',
                    'Confirm your tailored specifications before our Curatorial Directorate drafts your proposal.'
                  )}
                </p>

                <div className={styles.reviewBox}>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_guest_name', 'Guest Name:')}
                    </span>
                    <span className={styles.reviewValue}>{data.fullName}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_email_phone', 'Email & Phone:')}
                    </span>
                    <span className={styles.reviewValue}>
                      {data.email} • {data.phone}
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_destinations', 'Destinations:')}
                    </span>
                    <span className={styles.reviewValue}>{selectedDestinationLabels}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_duration', 'Duration & Timing:')}
                    </span>
                    <span className={styles.reviewValue}>
                      {durationCards.find((c) => c.value === data.duration)?.title || data.duration}{' '}
                      {data.travelDates ? `(${data.travelDates})` : ''}
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_party', 'Travel Party:')}
                    </span>
                    <span className={styles.reviewValue}>
                      {data.partySize} (
                      {travelerTypeCards.find((c) => c.value === data.travelerType)?.title ||
                        data.travelerType}
                      )
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_interests', 'Interests:')}
                    </span>
                    <span className={styles.reviewValue}>
                      {data.interests
                        .map((v) => interestOptions.find((o) => o.value === v)?.label || v)
                        .join(', ')}
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_hospitality', 'Hospitality Standard:')}
                    </span>
                    <span className={styles.reviewValue}>
                      {styleOptions.find((s) => s.value === data.travelStyle)?.title ||
                        data.travelStyle}
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>
                      {t('planner_review_budget', 'Target Budget:')}
                    </span>
                    <span className={styles.reviewValue}>{data.budgetPerPerson}</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Inline Error right above action buttons so it is always visible */}
        {errorMsg && (
          <div role="alert" className={styles.errorMessage}>
            {errorMsg}
          </div>
        )}

        {currentStep === totalSteps && (
          <p
            style={{
              fontSize: '0.82rem',
              color: '#59544b',
              margin: '0.5rem 0 0',
              lineHeight: 1.5,
            }}
          >
            🔒 No payment is charged today. Our concierge will send a personalized itinerary and
            transparent quote subject to our{' '}
            <Link
              to={localizePath('/cancellation-policy')}
              style={{ color: 'var(--color-egyptian-gold-text)', textDecoration: 'underline', fontWeight: 600 }}
            >
              {t('footer_cancellation', 'Cancellation Policy')}
            </Link>
            .
          </p>
        )}

        {/* Navigation Buttons */}
        <div className={styles.btnRow}>
          {currentStep > 1 && (
            <button type="button" onClick={handleBack} className={styles.backBtn}>
              {t('planner_back', '← Back')}
            </button>
          )}

          {currentStep < totalSteps ? (
            <button
              key="next-step-btn"
              type="button"
              onClick={(e) => {
                e.preventDefault();
                handleNext();
              }}
              className={styles.nextBtn}
            >
              {t('planner_continue_to', 'Continue to')} {stepLabels[currentStep]} →
            </button>
          ) : (
            <button
              key="submit-step-btn"
              type="submit"
              disabled={isSubmitting}
              className={styles.nextBtn}
            >
              {isSubmitting
                ? t('planner_submitting', 'Transmitting Request...')
                : isSpecificMode
                ? t('planner_confirm_send', 'Confirm & Send Request ✦')
                : t('planner_submit_bespoke', 'Submit Bespoke Inquiry ✦')}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
