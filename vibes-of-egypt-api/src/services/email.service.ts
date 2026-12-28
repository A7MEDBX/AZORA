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

function resolveRecipientEmail(): string {
  return process.env.SMTP_TO?.trim() || 'info@vibesofegypt.com';
}

function resolveSenderAddress(): string {
  // Hostinger requires `from` to match the authenticated SMTP_USER mailbox
  return process.env.SMTP_FROM?.trim() || 'Vibes of Egypt <info@vibesofegypt.com>';
}

function resolveSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim() || '';
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = (process.env.SMTP_SECURE ?? 'true').trim().toLowerCase() === 'true';
  const user = process.env.SMTP_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || '';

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
    fields.push({ label: 'Requested Item', value: targetTitle, icon: 'tag' });
  }

  if (input.preferredDestinations && input.preferredDestinations.length > 0) {
    fields.push({
      label: 'Destination',
      value: input.preferredDestinations.join(', '),
      icon: 'location',
    });
  }

  fields.push({ label: 'Subject', value: categoryLabel, icon: 'subject' });

  if (input.travelStartDate || input.travelEndDate) {
    const dateRange = [input.travelStartDate, input.travelEndDate].filter(Boolean).join(' to ');
    const flexSuffix = input.isDatesFlexible ? ' (Flexible)' : '';
    fields.push({
      label: 'Travel Dates',
      value: `${dateRange}${flexSuffix}`,
      icon: 'calendar',
    });
  } else if (input.isDatesFlexible) {
    fields.push({ label: 'Travel Dates', value: 'Flexible Dates', icon: 'calendar' });
  }

  fields.push({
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
  fields.push({ label: 'Travelers', value: travelersParts.join(', '), icon: 'travelers' });

  if (resolvedTravelStyle) {
    fields.push({ label: 'Travel Style', value: resolvedTravelStyle, icon: 'style' });
  }

  if (input.budgetPerPerson) {
    fields.push({ label: 'Budget Per Person', value: input.budgetPerPerson, icon: 'budget' });
  }

  if (input.interests && input.interests.length > 0) {
    fields.push({ label: 'Interests', value: input.interests.join(', '), icon: 'tag' });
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
    subject: targetTitle ?? categoryLabel,
    fields,
    message: additionalNotes,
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
