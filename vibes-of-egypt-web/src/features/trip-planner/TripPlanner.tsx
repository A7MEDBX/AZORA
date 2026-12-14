import React, { useState, useEffect, useMemo } from 'react';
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

const MODE1_STEPS = [
  'Confirm Journey',
  'Trip Preferences',
  'Traveler Details',
  'Review & Send',
];

const MODE2_STEPS = [
  'Destinations',
  'Dates & Duration',
  'Travel Party',
  'Interests',
  'Style & Budget',
  'Contact Info',
  'Review',
];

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

function formatTypeLabel(type: SelectedTripType): string {
  switch (type) {
    case 'tour':
      return 'Private Day Tour';
    case 'package':
      return 'Multi-Day Package';
    case 'cruise':
      return 'Nile Cruise';
    case 'experience':
      return 'Curated Experience';
    case 'destination':
      return 'Destination Journey';
  }
}

export const TripPlanner: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { language } = useLanguage();
  const { data: destinations } = useAsyncData(fetchDestinations, [], []);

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
    duration: '8-10 Days',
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

  // Load selected item details for Mode 1 (persists cleanly across refreshes via URL params)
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
    setCurrentStep(1);
    setErrorMsg('');

    const loadItem = async (): Promise<SelectedTripInfo | null> => {
      const { type, slug } = queryTarget;
      if (type === 'tour') {
        const item = await fetchTourBySlug(slug);
        if (!item) return null;
        return {
          type,
          slug: item.slug || slug,
          title: item.title,
          category: item.category || 'Private Tour',
          duration: item.duration,
          destination: item.destinationName || item.city || 'Egypt',
          price: item.price,
          originalPrice: item.originalPrice,
          discount: item.discount,
          priceUnit: '/ person',
          image: item.image,
          description: item.overview || item.description,
          detailUrl: `/tours/${item.slug || slug}`,
        };
      }
      if (type === 'package') {
        const item = await fetchPackageBySlug(slug);
        if (!item) return null;
        return {
          type,
          slug: item.slug || slug,
          title: item.title,
          category: item.category || 'Signature Package',
          duration: item.duration || `${item.durationDays} Days / ${item.durationNights} Nights`,
          destination: item.route || item.destinationsCovered?.join(' • ') || 'Egypt',
          price: item.price,
          originalPrice: item.originalPrice,
          discount: item.discount,
          priceUnit: '/ person',
          image: item.image,
          description: item.overview || item.description,
          detailUrl: `/packages/${item.slug || slug}`,
        };
      }
      if (type === 'cruise') {
        const item = await fetchCruiseBySlug(slug);
        if (!item) return null;
        return {
          type,
          slug: item.slug || slug,
          title: item.title,
          category: item.vesselType || item.cruiseType || 'Nile Cruise',
          duration: item.duration || `${item.durationNights} Nights`,
          destination: item.route || 'Luxor – Aswan',
          price: item.price,
          originalPrice: item.originalPrice,
          discount: item.discount,
          priceUnit: '/ cabin',
          image: item.image,
          description: item.lead || item.description,
          detailUrl: `/nile-cruises/${item.slug || slug}`,
        };
      }
      if (type === 'experience') {
        const item = await fetchExperienceBySlug(slug);
        if (!item) return null;
        return {
          type,
          slug: item.slug || slug,
          title: item.title,
          category: item.category || 'Curated Experience',
          duration: item.duration,
          destination: item.destination?.name || item.location || 'Egypt',
          price: item.price,
          originalPrice: item.originalPrice,
          discount: item.discount,
          priceUnit: '/ person',
          image: item.image,
          description: item.description,
          detailUrl: `/experiences/${item.slug || slug}`,
        };
      }
      const destRes = await fetchDestinationBySlug(slug);
      if (!destRes?.destination) return null;
      const d = destRes.destination;
      return {
        type: 'destination',
        slug: d.slug || slug,
        title: `Bespoke ${d.name} Journey`,
        category: d.category || 'Destination',
        duration: d.practicalInfo?.recommendedStay || 'Flexible Duration',
        destination: d.name,
        price: d.startingPrice || undefined,
        priceUnit: '/ person',
        image: d.heroImage || d.image,
        description: d.shortDescription || d.description,
        detailUrl: `/destinations/${d.slug || slug}`,
      };
    };

    loadItem()
      .then((info) => {
        if (cancelled) return;
        if (info) {
          setSelectedTrip(info);
        } else {
          // Graceful fallback card if slug was not found in API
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
  }, [queryTarget, searchParams]);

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
      errs.fullName = 'Please provide your full name (at least 2 characters).';
    }
    if (
      !data.email.trim() ||
      !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(data.email.trim())
    ) {
      errs.email = 'Please enter a valid email address (e.g. name@example.com).';
    }
    if (data.phone.trim().length < 6) {
      errs.phone = 'Please enter a valid phone or WhatsApp number (at least 6 digits).';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setErrorMsg('Please complete all required traveler contact fields below.');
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
      setErrorMsg('Please select at least one Egyptian destination for your journey.');
      return false;
    }
    if (currentStep === 4 && data.interests.length === 0) {
      setErrorMsg('Please select at least one area of interest.');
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
      window.scrollTo({ top: 180, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setErrorMsg('');
    setFieldErrors({});
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep()) return;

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
        // Mode 2: Standard Custom Trip Planner submission (100% preserved)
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
          setErrorMsg(`Please check your entries: ${fieldMessages}`);
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to transmit your request. Please check your network and try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepLabels = isSpecificMode ? MODE1_STEPS : MODE2_STEPS;
  const totalSteps = stepLabels.length;
  const progressPercent = Math.min(100, Math.round((currentStep / totalSteps) * 100));

  // ============================================================================
  // Success State (Shared for both Mode 1 & Mode 2)
  // ============================================================================
  if (isSubmitted) {
    return (
      <div className={styles.plannerCard}>
        <div className={styles.successCard}>
          <div className={styles.successIcon}>✨</div>
          <h2 className={styles.successHeading}>
            {isSpecificMode && selectedTrip
              ? 'Trip Request Received'
              : 'Bespoke Journey Requested'}
          </h2>
          <div className={styles.refNumber}>Inquiry Reference: {submissionRef}</div>
          <p className={styles.successText}>
            Thank you, <strong>{data.fullName}</strong>. Your{' '}
            {isSpecificMode && selectedTrip
              ? `request for "${selectedTrip.title}"`
              : 'customized itinerary blueprint'}{' '}
            has been dispatched to our Senior Egyptologist Curatorial Directorate. A dedicated
            Concierge Director will send a tailored confirmation and quotation to{' '}
            <strong>{data.email}</strong> within 24 hours.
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
                  <span className={styles.reviewLabel}>Selected Journey:</span>
                  <span className={styles.reviewValue}>{selectedTrip.title}</span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>Journey Type:</span>
                  <span className={styles.reviewValue}>{formatTypeLabel(selectedTrip.type)}</span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>Travelers:</span>
                  <span className={styles.reviewValue}>
                    {data.adultsCount} Adult{data.adultsCount === 1 ? '' : 's'}
                    {data.childrenCount > 0
                      ? `, ${data.childrenCount} Child${data.childrenCount === 1 ? '' : 'ren'}`
                      : ''}
                  </span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>Preferred Date:</span>
                  <span className={styles.reviewValue}>
                    {data.travelDates || 'Flexible dates'}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>Selected Destinations:</span>
                  <span className={styles.reviewValue}>{data.destinations.join(', ')}</span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>Expedition Duration:</span>
                  <span className={styles.reviewValue}>{data.duration}</span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>Travel Party:</span>
                  <span className={styles.reviewValue}>{data.partySize}</span>
                </div>
                <div className={styles.reviewItem}>
                  <span className={styles.reviewLabel}>Travel Style &amp; Tier:</span>
                  <span className={styles.reviewValue}>{data.travelStyle}</span>
                </div>
              </>
            )}
          </div>

          <div className={styles.successActions}>
            <Link to="/filter" className={styles.backBtn}>
              Explore More Journeys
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
              Plan Another Journey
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
    <div className={styles.plannerCard}>
      {/* Mode Header */}
      <div className={styles.modeHeader}>
        <span className={styles.modePill}>
          <span>{isSpecificMode ? '✦ Specific Trip Request' : '✦ Bespoke Custom Planner'}</span>
        </span>
        {isSpecificMode ? (
          <button type="button" onClick={switchToCustomMode} className={styles.modeSwitchBtn}>
            Switch to Custom Trip Planner
          </button>
        ) : (
          <Link to="/filter" className={styles.modeSwitchBtn}>
            Or Browse Ready-Made Journeys →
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
              <div key={label} className={styles.stepperItem}>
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
            Step {currentStep} of {totalSteps} — {stepLabels[currentStep - 1]}
          </span>
          <span>{progressPercent}% Complete</span>
        </div>
      </div>

      {errorMsg && <div className={styles.errorMessage}>{errorMsg}</div>}

      <form onSubmit={handleSubmit} noValidate>
        {/* ==================================================================
            MODE 1: SPECIFIC TRIP REQUEST (4 Focused Steps)
            ================================================================== */}
        {isSpecificMode ? (
          <>
            {/* Mode 1 — Step 1: Confirm Selected Journey */}
            {currentStep === 1 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>Confirm Your Selected Journey</h3>
                <p className={styles.stepSub}>
                  Review your chosen itinerary below. In the next steps you will select your travel
                  dates, party size, and contact details so our concierge can finalize your private
                  reservation.
                </p>

                {loadingTrip ? (
                  <div className={styles.reviewBox} style={{ textAlign: 'center', color: '#7c776d' }}>
                    Loading your selected journey details...
                  </div>
                ) : selectedTrip ? (
                  <div className={styles.selectedJourneyCard}>
                    {selectedTrip.image && (
                      <div className={styles.selectedJourneyMedia}>
                        <img
                          src={selectedTrip.image}
                          alt={selectedTrip.title}
                          className={styles.selectedJourneyImg}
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
                              {selectedTrip.priceUnit || '/ person'}
                            </span>
                          </div>
                        ) : (
                          <span className={styles.selectedPriceUnit}>Custom Quotation</span>
                        )}

                        <div className={styles.selectedJourneyActions}>
                          <Link to="/filter" className={styles.subtleActionLink}>
                            Change Trip
                          </Link>
                          <button
                            type="button"
                            onClick={switchToCustomMode}
                            className={styles.subtleActionLink}
                          >
                            Custom Planner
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
                <h3 className={styles.stepTitle}>Select Your Travel Dates &amp; Preferences</h3>
                <p className={styles.stepSub}>
                  Tell us when you plan to travel and how many guests will be joining this private
                  journey.
                </p>

                <div className={styles.fieldsGrid}>
                  <div className={styles.formGroup}>
                    <label htmlFor="m1-date">Preferred Start Date</label>
                    <input
                      id="m1-date"
                      type="date"
                      value={data.travelDates}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, travelDates: e.target.value }))
                      }
                      className={styles.input}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-flex">Date Flexibility</label>
                    <select
                      id="m1-flex"
                      value={data.flexibleDates ? 'yes' : 'no'}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, flexibleDates: e.target.value === 'yes' }))
                      }
                      className={styles.select}
                    >
                      <option value="yes">Dates are flexible (± 1–2 weeks)</option>
                      <option value="no">Exact dates fixed</option>
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-adults">Adults (12+ Years)</label>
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
                          {num} Adult{num === 1 ? '' : 's'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-children">Children (Under 12)</label>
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
                            ? 'No Children'
                            : `${num} Child${num === 1 ? '' : 'ren'}`}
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
                <h3 className={styles.stepTitle}>Your Contact &amp; Traveler Details</h3>
                <p className={styles.stepSub}>
                  Our Cairo-based concierge will send your personalized itinerary confirmation and
                  pricing directly to you.
                </p>

                <div className={styles.fieldsGrid}>
                  <div className={styles.formGroup}>
                    <label htmlFor="m1-name">Full Name *</label>
                    <input
                      id="m1-name"
                      type="text"
                      value={data.fullName}
                      onChange={(e) => {
                        setData((prev) => ({ ...prev, fullName: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                      }}
                      placeholder="e.g. Sarah Mitchell"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.fullName && (
                      <span className={styles.fieldError}>{fieldErrors.fullName}</span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-email">Email Address *</label>
                    <input
                      id="m1-email"
                      type="email"
                      value={data.email}
                      onChange={(e) => {
                        setData((prev) => ({ ...prev, email: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, email: '' }));
                      }}
                      placeholder="e.g. sarah@example.com"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.email && (
                      <span className={styles.fieldError}>{fieldErrors.email}</span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-phone">Phone / WhatsApp (with Country Code) *</label>
                    <input
                      id="m1-phone"
                      type="tel"
                      value={data.phone}
                      onChange={(e) => {
                        setData((prev) => ({ ...prev, phone: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, phone: '' }));
                      }}
                      placeholder="+1 415 555 0198"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.phone && (
                      <span className={styles.fieldError}>{fieldErrors.phone}</span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="m1-country">Nationality / Country</label>
                    <input
                      id="m1-country"
                      type="text"
                      value={data.country}
                      onChange={(e) => setData((prev) => ({ ...prev, country: e.target.value }))}
                      placeholder="United States / United Kingdom"
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="m1-notes">Special Requests or Notes</label>
                  <textarea
                    id="m1-notes"
                    rows={3}
                    value={data.specialRequests}
                    onChange={(e) =>
                      setData((prev) => ({ ...prev, specialRequests: e.target.value }))
                    }
                    placeholder="Hotel pickup address, dietary preferences, celebration notes, or language preference for your Egyptologist..."
                    className={styles.textarea}
                  />
                </div>
              </div>
            )}

            {/* Mode 1 — Step 4: Review & Send Request */}
            {currentStep === 4 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>Review &amp; Confirm Your Trip Request</h3>
                <p className={styles.stepSub}>
                  Verify your selected journey and contact information below before dispatching your
                  inquiry.
                </p>

                {selectedTrip && (
                  <div className={styles.miniTripBanner}>
                    {selectedTrip.image && (
                      <img
                        src={selectedTrip.image}
                        alt={selectedTrip.title}
                        className={styles.miniTripThumb}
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
                    <span className={styles.reviewLabel}>Traveler Name:</span>
                    <span className={styles.reviewValue}>{data.fullName}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Email &amp; Phone:</span>
                    <span className={styles.reviewValue}>
                      {data.email} • {data.phone}
                    </span>
                  </div>
                  {data.country && (
                    <div className={styles.reviewItem}>
                      <span className={styles.reviewLabel}>Nationality / Country:</span>
                      <span className={styles.reviewValue}>{data.country}</span>
                    </div>
                  )}
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Preferred Travel Date:</span>
                    <span className={styles.reviewValue}>
                      {data.travelDates
                        ? `${data.travelDates} (${data.flexibleDates ? 'Flexible' : 'Fixed'})`
                        : 'Flexible dates'}
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Travel Party:</span>
                    <span className={styles.reviewValue}>
                      {data.adultsCount} Adult{data.adultsCount === 1 ? '' : 's'}
                      {data.childrenCount > 0
                        ? `, ${data.childrenCount} Child${data.childrenCount === 1 ? '' : 'ren'}`
                        : ''}
                    </span>
                  </div>
                  {data.specialRequests.trim() && (
                    <div className={styles.reviewItem}>
                      <span className={styles.reviewLabel}>Special Requests:</span>
                      <span className={styles.reviewValue}>{data.specialRequests.trim()}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          /* ==================================================================
             MODE 2: GENERAL CUSTOM TRIP PLANNER (Existing 7-Step Flow Preserved)
             ================================================================== */
          <>
            {currentStep === 1 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>Where would you like to travel?</h3>
                <p className={styles.stepSub}>
                  Select all regions you wish to experience. You may combine multiple cultural and
                  coastal stops.
                </p>
                <div className={styles.destChips}>
                  {destinations.map((d) => {
                    const active = data.destinations.includes(d.slug);
                    return (
                      <button
                        key={d.slug}
                        type="button"
                        onClick={() => toggleDestination(d.slug)}
                        className={`${styles.destChip} ${active ? styles.destChipActive : ''}`}
                      >
                        <span>{d.name}</span>
                        <span>{active ? '✓' : '+'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>When &amp; how long do you plan to journey?</h3>
                <p className={styles.stepSub}>
                  Choose your ideal journey duration and tentative travel window.
                </p>
                <div className={styles.optionsGrid}>
                  {[
                    { title: '4 - 7 Days', desc: 'Highlights: Cairo, Pyramids & Luxor' },
                    {
                      title: '8 - 10 Days',
                      desc: 'The Classic: Cairo, Pyramids & 4-Night Luxury Cruise',
                    },
                    {
                      title: '11 - 14 Days',
                      desc: 'The Grand Tour: Cairo, Nile Cruise & Red Sea Resort',
                    },
                    {
                      title: '15+ Days',
                      desc: 'Comprehensive Odyssey: Nile, Oases & Desert Safaris',
                    },
                  ].map((opt) => (
                    <div
                      key={opt.title}
                      onClick={() => setData((prev) => ({ ...prev, duration: opt.title }))}
                      className={`${styles.optionCard} ${
                        data.duration === opt.title ? styles.optionCardActive : ''
                      }`}
                    >
                      <div className={styles.optionIcon}>⏳</div>
                      <h4 className={styles.optionTitle}>{opt.title}</h4>
                      <p className={styles.optionDesc}>{opt.desc}</p>
                    </div>
                  ))}
                </div>

                <div className={styles.fieldsGrid}>
                  <div className={styles.formGroup}>
                    <label>Preferred Travel Dates / Month</label>
                    <input
                      type="date"
                      value={data.travelDates}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, travelDates: e.target.value }))
                      }
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Date Flexibility</label>
                    <select
                      value={data.flexibleDates ? 'yes' : 'no'}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, flexibleDates: e.target.value === 'yes' }))
                      }
                      className={styles.select}
                    >
                      <option value="yes">Dates are flexible (± 1-2 weeks)</option>
                      <option value="no">Exact dates fixed</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>Who is traveling in your party?</h3>
                <p className={styles.stepSub}>
                  All our journeys are 100% private. We customize pacing to suit your specific
                  party.
                </p>
                <div className={styles.optionsGrid}>
                  {[
                    {
                      icon: '🥂',
                      type: 'Couples / Romance',
                      desc: 'Private suites, candlelit dinners, tranquil Dahabiya',
                    },
                    {
                      icon: '👨‍👩‍👧‍👦',
                      type: 'Family with Children',
                      desc: 'Kid-friendly Egyptologist treasure hunts & resorts',
                    },
                    {
                      icon: '🧭',
                      type: 'Solo Discerning Traveler',
                      desc: 'Dedicated personal guide, driver & full flexibility',
                    },
                    {
                      icon: '🏛️',
                      type: 'Private Friends / Group',
                      desc: 'Full vessel charter or private villa experiences',
                    },
                  ].map((item) => (
                    <div
                      key={item.type}
                      onClick={() => setData((prev) => ({ ...prev, travelerType: item.type }))}
                      className={`${styles.optionCard} ${
                        data.travelerType === item.type ? styles.optionCardActive : ''
                      }`}
                    >
                      <div className={styles.optionIcon}>{item.icon}</div>
                      <h4 className={styles.optionTitle}>{item.type}</h4>
                      <p className={styles.optionDesc}>{item.desc}</p>
                    </div>
                  ))}
                </div>

                <div className={styles.formGroup}>
                  <label>Number of Guests</label>
                  <select
                    value={data.partySize}
                    onChange={(e) => setData((prev) => ({ ...prev, partySize: e.target.value }))}
                    className={styles.select}
                  >
                    <option value="1 Traveler (Solo)">1 Traveler (Solo)</option>
                    <option value="2 Travelers (Couples)">2 Travelers (Couples)</option>
                    <option value="3 Travelers">3 Travelers</option>
                    <option value="4 Travelers (Family)">4 Travelers (Family)</option>
                    <option value="5-8 Travelers (Small Group)">5-8 Travelers (Small Group)</option>
                    <option value="9+ Travelers (Private Charter)">
                      9+ Travelers (Private Charter)
                    </option>
                  </select>
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>What passions define your voyage?</h3>
                <p className={styles.stepSub}>
                  Select all activities you would like integrated into your bespoke itinerary.
                </p>
                <div className={styles.destChips}>
                  {[
                    'Antiquities & Royal Tombs',
                    'Nile Sailing / Dahabiya',
                    'Grand Egyptian Museum VIP',
                    'Hot Air Balloon Sunrise',
                    'Desert Safaris & Stargazing',
                    'Red Sea Diving & Coral Reefs',
                    'Authentic Nubian Encounters',
                    'Historic Culinary & Food Tours',
                    'Relaxation & Five-Star Spas',
                  ].map((interest) => {
                    const active = data.interests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => toggleInterest(interest)}
                        className={`${styles.destChip} ${active ? styles.destChipActive : ''}`}
                      >
                        <span>{interest}</span>
                        <span>{active ? '✓' : '+'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {currentStep === 5 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>Preferred Hospitality &amp; Style</h3>
                <p className={styles.stepSub}>
                  Select your desired accommodation standard and preliminary budget guidance.
                </p>
                <div className={styles.optionsGrid}>
                  {[
                    {
                      title: 'Ultra Luxury 5★ Suites',
                      desc: 'Four Seasons, St. Regis, Sofitel Old Cataract Palace, Private Dahabiya',
                    },
                    {
                      title: 'Boutique Heritage & River Yacht',
                      desc: 'Intimate historical hotels, exclusive 6-suite Dahabiya sailings',
                    },
                    {
                      title: 'Classic 5★ Comfort',
                      desc: 'Deluxe international 5-star hotels & modern luxury river cruisers',
                    },
                  ].map((style) => (
                    <div
                      key={style.title}
                      onClick={() => setData((prev) => ({ ...prev, travelStyle: style.title }))}
                      className={`${styles.optionCard} ${
                        data.travelStyle === style.title ? styles.optionCardActive : ''
                      }`}
                    >
                      <div className={styles.optionIcon}>👑</div>
                      <h4 className={styles.optionTitle}>{style.title}</h4>
                      <p className={styles.optionDesc}>{style.desc}</p>
                    </div>
                  ))}
                </div>

                <div className={styles.formGroup}>
                  <label>Estimated Target Budget (Per Person, Excluding International Airfare)</label>
                  <select
                    value={data.budgetPerPerson}
                    onChange={(e) =>
                      setData((prev) => ({ ...prev, budgetPerPerson: e.target.value }))
                    }
                    className={styles.select}
                  >
                    <option value="$2,000 - $3,500 / person">
                      $2,000 – $3,500 / person (Classic Luxury)
                    </option>
                    <option value="$3,500 - $6,000 / person">
                      $3,500 – $6,000 / person (Signature Egypt)
                    </option>
                    <option value="$6,000 - $10,000+ / person">
                      $6,000 – $10,000+ / person (Ultra Luxury &amp; Dahabiya)
                    </option>
                    <option value="Flexible / Undecided">
                      Flexible / Open to Curator Recommendations
                    </option>
                  </select>
                </div>
              </div>
            )}

            {currentStep === 6 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>Where shall we dispatch your itinerary?</h3>
                <p className={styles.stepSub}>
                  Your information is guarded under our strict client confidentiality charter.
                </p>
                <div className={styles.fieldsGrid}>
                  <div className={styles.formGroup}>
                    <label>Full Name *</label>
                    <input
                      type="text"
                      value={data.fullName}
                      onChange={(e) => setData((prev) => ({ ...prev, fullName: e.target.value }))}
                      placeholder="e.g. Lord Charles Sterling"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.fullName && (
                      <span className={styles.fieldError}>{fieldErrors.fullName}</span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label>Email Address *</label>
                    <input
                      type="email"
                      value={data.email}
                      onChange={(e) => setData((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="e.g. sterling@luxuryvoyage.com"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.email && (
                      <span className={styles.fieldError}>{fieldErrors.email}</span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label>Phone / WhatsApp (with Country Code) *</label>
                    <input
                      type="tel"
                      value={data.phone}
                      onChange={(e) => setData((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="+44 7911 123456"
                      className={styles.input}
                      required
                    />
                    {fieldErrors.phone && (
                      <span className={styles.fieldError}>{fieldErrors.phone}</span>
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label>Country of Residence</label>
                    <input
                      type="text"
                      value={data.country}
                      onChange={(e) => setData((prev) => ({ ...prev, country: e.target.value }))}
                      placeholder="United Kingdom / United States"
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Special Curiosities, Milestones or Accessibility Notes</label>
                  <textarea
                    rows={3}
                    value={data.specialRequests}
                    onChange={(e) =>
                      setData((prev) => ({ ...prev, specialRequests: e.target.value }))
                    }
                    placeholder="Anniversary celebrations, interest in private tomb openings, dietary needs, or specific Egyptology topics..."
                    className={styles.textarea}
                  />
                </div>
              </div>
            )}

            {currentStep === 7 && (
              <div className={styles.stepBody}>
                <h3 className={styles.stepTitle}>Review Your Bespoke Blueprint</h3>
                <p className={styles.stepSub}>
                  Confirm your tailored specifications before our Curatorial Directorate drafts your
                  proposal.
                </p>

                <div className={styles.reviewBox}>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Guest Name:</span>
                    <span className={styles.reviewValue}>{data.fullName}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Email &amp; Phone:</span>
                    <span className={styles.reviewValue}>
                      {data.email} • {data.phone}
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Destinations:</span>
                    <span className={styles.reviewValue}>{data.destinations.join(', ')}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Duration &amp; Timing:</span>
                    <span className={styles.reviewValue}>
                      {data.duration} {data.travelDates ? `(Target: ${data.travelDates})` : ''}
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Party:</span>
                    <span className={styles.reviewValue}>
                      {data.partySize} ({data.travelerType})
                    </span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Interests:</span>
                    <span className={styles.reviewValue}>{data.interests.join(', ')}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Hospitality Standard:</span>
                    <span className={styles.reviewValue}>{data.travelStyle}</span>
                  </div>
                  <div className={styles.reviewItem}>
                    <span className={styles.reviewLabel}>Target Budget:</span>
                    <span className={styles.reviewValue}>{data.budgetPerPerson}</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Inline Error right above action buttons so it is always visible */}
        {errorMsg && <div className={styles.errorMessage}>{errorMsg}</div>}

        {/* Navigation Buttons */}
        <div className={styles.btnRow}>
          {currentStep > 1 && (
            <button type="button" onClick={handleBack} className={styles.backBtn}>
              ← Back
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
              Continue to {stepLabels[currentStep]} →
            </button>
          ) : (
            <button
              key="submit-step-btn"
              type="submit"
              disabled={isSubmitting}
              className={styles.nextBtn}
            >
              {isSubmitting
                ? 'Transmitting Request...'
                : isSpecificMode
                ? 'Confirm & Send Request ✦'
                : 'Submit Bespoke Inquiry ✦'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
