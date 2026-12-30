import nodemailer, { type Transporter } from 'nodemailer';
import {
  renderInquiryNotificationEmail,
  type InquiryEmailField,
  type InquiryNotificationPayload,
  type RenderedEmail,
} from '../templates/inquiryNotificationEmail';
import type { CreateInquiryInput } from '../validators/inquiry.validator';
import type { CreateTripPlanInput } from '../validators/tripPlan.validator';

export interface EmailDeliveryResult {
  delivered: boolean;
  provider: 'smtp' | 'log-only';
  recipient: string;
  rendered: RenderedEmail;
  messageId?: string;
  error?: string;
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  to: string;
}

let cachedTransporter: { cacheKey: string; transporter: Transporter } | null = null;

export function resetSmtpTransporterForTests(): void {
  cachedTransporter = null;
}

const INQUIRY_TYPE_LABELS: Record<string, string> = {
  general: 'Contact Inquiry',
  concierge: 'Concierge Inquiry',
  tour: 'Tour Inquiry',
  package: 'Package Inquiry',
  cruise: 'Cruise Inquiry',
  experience: 'Experience Inquiry',
  destination: 'Destination Inquiry',
  offer: 'Special Offer Inquiry',
};

function stripOuterQuotes(value: string | undefined): string {
  const trimmed = (value ?? '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function resolveRecipientEmail(): string {
  return stripOuterQuotes(process.env.SMTP_TO) || 'info@vibesofegypt.com';
}

function resolveSenderAddress(): string {
  // Hostinger requires `from` to match the authenticated SMTP_USER mailbox
  return stripOuterQuotes(process.env.SMTP_FROM) || 'Vibes of Egypt <info@vibesofegypt.com>';
}

function resolveSmtpConfig(): SmtpConfig | null {
  const host = stripOuterQuotes(process.env.SMTP_HOST);
  const port = Number(stripOuterQuotes(process.env.SMTP_PORT) || 465);
  const secure = (stripOuterQuotes(process.env.SMTP_SECURE) || 'true').toLowerCase() === 'true';
  const user = stripOuterQuotes(process.env.SMTP_USER);
  const pass = stripOuterQuotes(process.env.SMTP_PASS);

  if (
    !host ||
    !user ||
    !pass ||
    pass === 'YOUR_EMAIL_PASSWORD_HERE' ||
    !Number.isFinite(port) ||
    port <= 0
  ) {
    return null;
  }

  return {
    host,
    port,
    secure,
    user,
    pass,
    from: resolveSenderAddress(),
    to: resolveRecipientEmail(),
  };
}

function getSmtpTransporter(config: SmtpConfig): Transporter {
  const cacheKey = `${config.host}:${config.port}:${config.secure}:${config.user}`;
  if (cachedTransporter && cachedTransporter.cacheKey === cacheKey) {
    return cachedTransporter.transporter;
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  cachedTransporter = { cacheKey, transporter };
  return transporter;
}

export function buildContactInquiryEmailPayload(params: {
  input: CreateInquiryInput;
  resolvedInquiryType: string;
  targetTitle?: string | null;
  submissionId?: string | null;
  submittedAt?: string | null;
}): InquiryNotificationPayload {
  const { input, resolvedInquiryType, targetTitle, submissionId, submittedAt } = params;
  const categoryLabel =
    INQUIRY_TYPE_LABELS[resolvedInquiryType.toLowerCase()] ?? 'Contact Inquiry';

  const fields: InquiryEmailField[] = [
    { label: 'Full Name', value: input.fullName, icon: 'person' },
    {
      label: 'Email Address',
      value: input.email,
      icon: 'email',
      href: `mailto:${input.email}`,
    },
  ];

  if (input.phone) {
    fields.push({
      label: 'Phone Number',
      value: input.phone,
      icon: 'phone',
      href: `tel:${input.phone.replace(/\s+/g, '')}`,
    });
  }

  if (input.country) {
    fields.push({ label: 'Country', value: input.country, icon: 'location' });
  }

  if (targetTitle) {
    fields.push({ label: 'Selected Experience', value: targetTitle, icon: 'tag' });
  }

  if (input.subject) {
    fields.push({ label: 'Subject', value: input.subject, icon: 'subject' });
  }

  fields.push({ label: 'Inquiry Type', value: categoryLabel, icon: 'style' });

  if (input.preferredTravelDate) {
    fields.push({
      label: 'Preferred Travel Date',
      value: input.preferredTravelDate,
      icon: 'calendar',
    });
  }

  if (input.travelersCount !== undefined) {
    fields.push({
      label: 'Travelers',
      value: String(input.travelersCount),
      icon: 'travelers',
    });
  }

  if (input.preferredLanguage) {
    fields.push({
      label: 'Preferred Language',
      value: input.preferredLanguage.toUpperCase(),
      icon: 'language',
    });
  }

  return {
    inquiryCategory: categoryLabel,
    customerName: input.fullName,
    customerEmail: input.email,
    subject: input.subject ?? targetTitle ?? categoryLabel,
    fields,
    message: input.message,
    submissionId,
    submittedAt,
  };
}

const DESTINATION_SLUG_LABELS: Record<string, string> = {
  'cairo-giza': 'Cairo & Giza',
  'bahariya-white-desert': 'Bahariya & White Desert',
  'sharm-el-sheikh': 'Sharm El Sheikh',
  'marsa-alam': 'Marsa Alam',
  'abu-simbel': 'Abu Simbel',
  'ain-sokhna': 'Ain Sokhna',
  'el-alamein': 'El Alamein',
  'el-gouna': 'El Gouna',
  'siwa-oasis': 'Siwa Oasis',
  'saint-catherine': 'Saint Catherine',
  'st-catherine': 'Saint Catherine',
  'fayoum-oasis': 'Fayoum Oasis',
  'black-desert': 'Black Desert',
  'white-desert': 'White Desert',
};

function formatDestinationLabel(raw: string): string {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  if (DESTINATION_SLUG_LABELS[lower]) {
    return DESTINATION_SLUG_LABELS[lower];
  }
  // If it looks like a lowercase kebab-case slug, title-case it nicely
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmed)) {
    return trimmed
      .split('-')
      .map((part) => (part.length > 0 ? part[0].toUpperCase() + part.slice(1) : ''))
      .join(' ');
  }
  return trimmed;
}

interface ParsedTripPlanNotes {
  preferredDates?: string;
  travelerType?: string;
  tripUrl?: string;
  listedPrice?: string;
  activeOffer?: string;
  specialRequests: string | null;
}

function parseTripPlanNotes(rawNotes: string | null | undefined): ParsedTripPlanNotes {
  if (!rawNotes || !rawNotes.trim()) {
    return { specialRequests: null };
  }

  const parsed: ParsedTripPlanNotes = { specialRequests: null };
  const remainingParts: string[] = [];

  // Split by double newline (from tripPlan.service.ts) and pipe delimiter (from TripPlanner.tsx)
  const blocks = rawNotes
    .split(/\n{2,}/)
    .flatMap((block) => block.split(/\s*\|\s*/))
    .map((part) => part.trim())
    .filter(Boolean);

  for (const part of blocks) {
    if (/^Accommodation Preference:/i.test(part)) {
      // Already rendered in structured Accommodation Preference row
      continue;
    }
    if (/^Preferred Dates:/i.test(part)) {
      parsed.preferredDates = part.replace(/^Preferred Dates:\s*/i, '').trim();
      continue;
    }
    if (/^Traveler Type:/i.test(part)) {
      parsed.travelerType = part.replace(/^Traveler Type:\s*/i, '').trim();
      continue;
    }
    if (/^URL:/i.test(part)) {
      const candidate = part.replace(/^URL:\s*/i, '').trim();
      if (/^https?:\/\//i.test(candidate)) {
        parsed.tripUrl = candidate;
        continue;
      }
    }
    if (/^Listed Price:/i.test(part)) {
      parsed.listedPrice = part.replace(/^Listed Price:\s*/i, '').trim();
      continue;
    }
    if (/^Active Offer:/i.test(part)) {
      parsed.activeOffer = part.replace(/^Active Offer:\s*/i, '').trim();
      continue;
    }
    if (/^(Selected Trip|Type|Slug|Duration):/i.test(part)) {
      // Already rendered in structured Journey Details rows
      continue;
    }
    if (/^Special Requests:/i.test(part)) {
      const cleanReq = part.replace(/^Special Requests:\s*/i, '').trim();
      if (cleanReq) remainingParts.push(cleanReq);
      continue;
    }
    remainingParts.push(part);
  }

  parsed.specialRequests = remainingParts.length > 0 ? remainingParts.join('\n\n') : null;
  return parsed;
}

export function buildTripPlanEmailPayload(params: {
  input: CreateTripPlanInput;
  computedDurationDays: number;
  resolvedTravelStyle: string;
  additionalNotes: string | null;
  submissionId?: string | null;
  submittedAt?: string | null;
}): InquiryNotificationPayload {
  const {
    input,
    computedDurationDays,
    resolvedTravelStyle,
    additionalNotes,
    submissionId,
    submittedAt,
  } = params;

  const targetType = input.targetType ?? input.target_type ?? null;
  const targetTitle = input.targetTitle ?? input.target_title ?? null;
  const requestMode = input.requestMode ?? input.request_mode ?? 'custom';

  const categoryLabel =
    requestMode === 'specific' && targetType
      ? INQUIRY_TYPE_LABELS[targetType.toLowerCase()] ?? 'Plan Your Journey'
      : 'Plan Your Journey';

  const parsedNotes = parseTripPlanNotes(additionalNotes);

  // Card 1: Customer Information (Contact & Reference)
  const customerFields: InquiryEmailField[] = [
    { label: 'Full Name', value: input.fullName, icon: 'person' },
    {
      label: 'Email Address',
      value: input.email,
      icon: 'email',
      href: `mailto:${input.email}`,
    },
  ];

  if (input.phone) {
    customerFields.push({
      label: 'Phone Number',
      value: input.phone,
      icon: 'phone',
      href: `tel:${input.phone.replace(/\s+/g, '')}`,
    });
  }

  if (input.country) {
    customerFields.push({ label: 'Country', value: input.country, icon: 'location' });
  }

  if (input.preferredLanguage) {
    customerFields.push({
      label: 'Preferred Language',
      value: input.preferredLanguage.toUpperCase(),
      icon: 'language',
    });
  }

  if (submissionId) {
    customerFields.push({
      label: 'Reference ID',
      value: `VOE-${submissionId.slice(0, 8).toUpperCase()}`,
      icon: 'subject',
    });
  }

  // Card 2: Journey & Itinerary Details (All Plan Your Journey fields)
  const journeyFields: InquiryEmailField[] = [
    {
      label: 'Request Type',
      value:
        requestMode === 'specific'
          ? `Specific ${categoryLabel}`
          : 'Custom Bespoke Journey (Plan Your Journey)',
      icon: 'subject',
    },
  ];

  if (targetTitle) {
    journeyFields.push({
      label: 'Requested Journey',
      value: targetTitle,
      icon: 'tag',
      ...(parsedNotes.tripUrl ? { href: parsedNotes.tripUrl } : {}),
    });
  }

  if (input.preferredDestinations && input.preferredDestinations.length > 0) {
    journeyFields.push({
      label: 'Destinations',
      value: input.preferredDestinations.map(formatDestinationLabel).join(', '),
      icon: 'location',
    });
  }

  if (input.travelStartDate || input.travelEndDate) {
    const dateRange = [input.travelStartDate, input.travelEndDate].filter(Boolean).join(' to ');
    const flexSuffix = input.isDatesFlexible ? ' (Flexible)' : '';
    journeyFields.push({
      label: 'Travel Dates',
      value: `${dateRange}${flexSuffix}`,
      icon: 'calendar',
    });
  } else if (parsedNotes.preferredDates) {
    const flexSuffix = input.isDatesFlexible ? ' (Flexible)' : '';
    journeyFields.push({
      label: 'Travel Dates',
      value: `${parsedNotes.preferredDates}${flexSuffix}`,
      icon: 'calendar',
    });
  } else if (input.isDatesFlexible) {
    journeyFields.push({ label: 'Travel Dates', value: 'Flexible Dates', icon: 'calendar' });
  }

  journeyFields.push({
    label: 'Duration',
    value: `${computedDurationDays} ${computedDurationDays === 1 ? 'Day' : 'Days'}`,
    icon: 'calendar',
  });

  const travelersParts = [`${input.adultsCount} ${input.adultsCount === 1 ? 'Adult' : 'Adults'}`];
  if (input.childrenCount > 0) {
    travelersParts.push(
      `${input.childrenCount} ${input.childrenCount === 1 ? 'Child' : 'Children'}`
    );
  }
  journeyFields.push({ label: 'Travelers', value: travelersParts.join(', '), icon: 'travelers' });

  if (parsedNotes.travelerType) {
    journeyFields.push({
      label: 'Traveler Type',
      value: parsedNotes.travelerType,
      icon: 'travelers',
    });
  }

  if (input.accommodationPreference) {
    journeyFields.push({
      label: 'Accommodation & Style',
      value: input.accommodationPreference,
      icon: 'style',
    });
  } else if (resolvedTravelStyle) {
    journeyFields.push({ label: 'Travel Style', value: resolvedTravelStyle, icon: 'style' });
  }

  if (input.budgetPerPerson) {
    journeyFields.push({ label: 'Budget Per Person', value: input.budgetPerPerson, icon: 'budget' });
  } else if (parsedNotes.listedPrice) {
    journeyFields.push({ label: 'Listed Price', value: parsedNotes.listedPrice, icon: 'budget' });
  }

  if (parsedNotes.activeOffer) {
    journeyFields.push({ label: 'Active Offer', value: parsedNotes.activeOffer, icon: 'tag' });
  }

  if (input.interests && input.interests.length > 0) {
    journeyFields.push({ label: 'Interests', value: input.interests.join(', '), icon: 'tag' });
  }

  return {
    inquiryCategory: categoryLabel,
    customerName: input.fullName,
    customerEmail: input.email,
    subject: targetTitle ?? categoryLabel,
    fields: customerFields,
    journeyFields,
    journeySectionTitle: 'Journey & Itinerary Details',
    messageSectionTitle: 'Special Requests & Notes',
    message: parsedNotes.specialRequests,
    submissionId,
    submittedAt,
  };
}

/**
 * Dispatches the branded admin inquiry notification email via Hostinger SMTP
 * (Nodemailer) when SMTP_* credentials are configured; otherwise renders and
 * skips network delivery safely without ever blocking customer submissions.
 */
export async function sendAdminInquiryNotification(
  payload: InquiryNotificationPayload,
  options?: { allowInTest?: boolean }
): Promise<EmailDeliveryResult> {
  const rendered = renderInquiryNotificationEmail(payload);
  const recipient = resolveRecipientEmail();
  const smtpConfig = resolveSmtpConfig();

  const allowInTest =
    options?.allowInTest === true || process.env.SMTP_ALLOW_IN_TEST === 'true';

  if (process.env.NODE_ENV === 'test' && !allowInTest) {
    return {
      delivered: false,
      provider: 'log-only',
      recipient,
      rendered,
    };
  }

  if (!smtpConfig) {
    if (process.env.NODE_ENV !== 'test') {
      const missing: string[] = [];
      if (!process.env.SMTP_HOST?.trim()) missing.push('SMTP_HOST');
      if (!process.env.SMTP_USER?.trim()) missing.push('SMTP_USER');
      const rawPass = process.env.SMTP_PASS?.trim() || '';
      if (!rawPass || rawPass === 'YOUR_EMAIL_PASSWORD_HERE') missing.push('SMTP_PASS');
      console.warn(
        `[email] Hostinger SMTP skipped (log-only). Missing/placeholder env vars: ${missing.join(', ') || 'invalid SMTP_PORT'}`
      );
    }
    return {
      delivered: false,
      provider: 'log-only',
      recipient,
      rendered,
    };
  }

  try {
    const transporter = getSmtpTransporter(smtpConfig);
    const info = await transporter.sendMail({
      from: smtpConfig.from,
      to: smtpConfig.to,
      replyTo: rendered.replyTo,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    if (process.env.NODE_ENV !== 'test') {
      console.info(
        `[email] Hostinger SMTP delivered to ${smtpConfig.to} (replyTo=${rendered.replyTo}, messageId=${info.messageId})`
      );
    }

    return {
      delivered: true,
      provider: 'smtp',
      recipient: smtpConfig.to,
      rendered,
      messageId: info.messageId,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn('[email] Hostinger SMTP delivery failed:', message);
    return {
      delivered: false,
      provider: 'smtp',
      recipient: smtpConfig.to,
      rendered,
      error: message,
    };
  }
}
