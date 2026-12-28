import { afterEach, describe, expect, it, vi } from 'vitest';
import nodemailer from 'nodemailer';
import {
  buildContactInquiryEmailPayload,
  buildTripPlanEmailPayload,
  resetSmtpTransporterForTests,
  sendAdminInquiryNotification,
} from '../src/services/email.service';
import {
  buildSafeMailtoHref,
  renderInquiryNotificationEmail,
} from '../src/templates/inquiryNotificationEmail';

describe('Vibes of Egypt Inquiry Notification Email Template', () => {
  it('renders Contact Inquiry with dynamic customer fields, mailto button, and plain-text fallback', () => {
    const payload = buildContactInquiryEmailPayload({
      input: {
        fullName: 'Ahmed Mohamed',
        email: 'ahmed@example.com',
        phone: '+20 112 345 6789',
        country: 'Egypt',
        subject: 'Private Giza & GEM Day',
        message: 'Hello,\n\nI am interested in your private Egyptologist tour.\nThank you!',
        inquiryType: 'general',
      },
      resolvedInquiryType: 'general',
      submissionId: 'inq-101',
    });

    const rendered = renderInquiryNotificationEmail(payload);

    expect(rendered.subject).toBe('[Vibes of Egypt] New Contact Inquiry from Ahmed Mohamed');
    expect(rendered.replyTo).toBe('ahmed@example.com');

    // Core visual & structural checks matching reference design
    expect(rendered.html).toContain('You&rsquo;ve Received a New Travel Inquiry!');
    expect(rendered.html).toContain('Customer Information');
    expect(rendered.html).toContain('Customer Message');
    expect(rendered.html).toContain('Reply to Customer');
    expect(rendered.html).toContain('#171714');
    expect(rendered.html).toContain('#C99A43');
    expect(rendered.html).toContain('#F5F0E6');
    expect(rendered.html).toContain('#176B68');
    expect(rendered.html).toContain('max-width:600px');
    expect(rendered.html).toContain('<!--[if mso]>');
    expect(rendered.html).toContain('v:roundrect');
    expect(rendered.html).not.toContain('<script');

    // Dynamic fields & mailto
    expect(rendered.html).toContain('Ahmed Mohamed');
    expect(rendered.html).toContain('ahmed@example.com');
    expect(rendered.html).toContain('+20 112 345 6789');
    expect(rendered.html).toContain('Private Giza &amp; GEM Day');
    expect(rendered.html).toContain('mailto:ahmed%40example.com?subject=');
    expect(rendered.html).toContain('<br />');

    // Plain-text fallback
    expect(rendered.text).toContain('Full Name: Ahmed Mohamed');
    expect(rendered.text).toContain('Email Address: ahmed@example.com');
    expect(rendered.text).toContain('CUSTOMER MESSAGE');
    expect(rendered.text).toContain('Reply to Customer: ahmed@example.com');
  });

  it('renders Plan Your Journey (custom) and Specific Tour/Package/Cruise inquiries dynamically', () => {
    const planPayload = buildTripPlanEmailPayload({
      input: {
        fullName: 'Claire Bennett',
        email: 'claire@example.co.uk',
        phone: '+44 7700 900123',
        country: 'United Kingdom',
        preferredDestinations: ['Cairo & Giza', 'Luxor', 'Aswan'],
        travelStartDate: '2026-11-10',
        travelEndDate: '2026-11-18',
        isDatesFlexible: true,
        adultsCount: 2,
        childrenCount: 1,
        interests: ['Ancient History', 'Nile Dahabiya'],
        budgetPerPerson: '$2,500 - $4,000',
        preferredLanguage: 'en',
        requestMode: 'custom',
      },
      computedDurationDays: 9,
      resolvedTravelStyle: 'Ultra Luxury',
      additionalNotes: 'We would love a private Dahabiya cabin and sunrise balloon in Luxor.',
    });

    const planEmail = renderInquiryNotificationEmail(planPayload);
    expect(planEmail.subject).toContain('Plan Your Journey');
    expect(planEmail.html).toContain('Cairo &amp; Giza, Luxor, Aswan');
    expect(planEmail.html).toContain('2026-11-10 to 2026-11-18 (Flexible)');
    expect(planEmail.html).toContain('2 Adults, 1 Child');
    expect(planEmail.html).toContain('Ultra Luxury');
    expect(planEmail.html).toContain('$2,500 - $4,000');

    const cruisePayload = buildTripPlanEmailPayload({
      input: {
        fullName: 'Marco Rossi',
        email: 'marco@example.it',
        adultsCount: 2,
        childrenCount: 0,
        request_mode: 'specific',
        target_type: 'cruise',
        target_slug: 'dahabiya-cleopatra',
        target_title: 'Dahabiya Cleopatra: Exclusive Private Nile Sailing',
      },
      computedDurationDays: 5,
      resolvedTravelStyle: 'Classic Luxury',
      additionalNotes: null,
    });

    const cruiseEmail = renderInquiryNotificationEmail(cruisePayload);
    expect(cruiseEmail.subject).toContain('Cruise Inquiry');
    expect(cruiseEmail.html).toContain('Dahabiya Cleopatra: Exclusive Private Nile Sailing');
    // Optional empty fields & empty message card must be hidden
    expect(cruiseEmail.html).not.toContain('Phone Number:');
    expect(cruiseEmail.html).not.toContain('Customer Message');
  });

  it('escapes HTML/XSS payloads, handles Arabic + English UTF-8, and builds safe mailto links', () => {
    const arabicPayload = buildContactInquiryEmailPayload({
      input: {
        fullName: 'أحمد محمود <script>alert(1)</script>',
        email: 'ahmed.ar@example.com',
        subject: 'رحلة القاهرة والأقصر — VIP',
        message:
          'مرحباً فريق Vibes of Egypt،\n\nنرغب في حجز رحلة عائلية خاصة لمدة 8 أيام تشمل الأهرامات وكروز النيل.\nشكراً جزيلاً!',
        inquiryType: 'package',
        preferredLanguage: 'ar',
      },
      resolvedInquiryType: 'package',
      targetTitle: '8-Day Classic Egypt: Pyramids & 4-Night Nile Cruise',
    });

    const rendered = renderInquiryNotificationEmail(arabicPayload);

    expect(rendered.html).not.toContain('<script>alert(1)</script>');
    expect(rendered.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(rendered.html).toContain('أحمد محمود');
    expect(rendered.html).toContain('رحلة القاهرة والأقصر');
    expect(rendered.html).toContain('dir="auto"');
    expect(rendered.html).toContain('Package Inquiry');

    // Safe mailto rejects header injection characters
    const safeMailto = buildSafeMailtoHref('guest@example.com\r\nBcc:evil@x.com', 'Re: Hello\nWorld');
    expect(safeMailto).not.toContain('\r');
    expect(safeMailto).not.toContain('\n');
    expect(safeMailto.startsWith('mailto:')).toBe(true);
  });
});

describe('Hostinger SMTP Transport (sendAdminInquiryNotification)', () => {
  const originalEnv = {
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_SECURE: process.env.SMTP_SECURE,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    SMTP_FROM: process.env.SMTP_FROM,
    SMTP_TO: process.env.SMTP_TO,
  };

  afterEach(() => {
    vi.restoreAllMocks();
    resetSmtpTransporterForTests();
    for (const [key, val] of Object.entries(originalEnv)) {
      if (val === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = val;
      }
    }
  });

  it('sends via Hostinger SMTP with SMTP_FROM as sender, SMTP_TO as recipient, and visitor email as replyTo', async () => {
    process.env.SMTP_HOST = 'smtp.hostinger.com';
    process.env.SMTP_PORT = '465';
    process.env.SMTP_SECURE = 'true';
    process.env.SMTP_USER = 'info@vibesofegypt.com';
    process.env.SMTP_PASS = 'test-smtp-password';
    process.env.SMTP_FROM = 'Vibes of Egypt <info@vibesofegypt.com>';
    process.env.SMTP_TO = 'info@vibesofegypt.com';

    const sendMailMock = vi.fn().mockResolvedValue({ messageId: '<msg-001@vibesofegypt.com>' });
    const createTransportSpy = vi
      .spyOn(nodemailer, 'createTransport')
      .mockReturnValue({ sendMail: sendMailMock } as unknown as nodemailer.Transporter);

    const payload = buildContactInquiryEmailPayload({
      input: {
        fullName: 'Sarah Jenkins',
        email: 'sarah@example.com',
        phone: '+1 555 234 5678',
        subject: 'Luxor Private Tour',
        message: 'Looking for a 3-day private tour in Luxor this November.',
        inquiryType: 'tour',
      },
      resolvedInquiryType: 'tour',
      targetTitle: 'Full-Day Luxor Masterpiece',
    });

    const result = await sendAdminInquiryNotification(payload, { allowInTest: true });

    expect(createTransportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.hostinger.com',
        port: 465,
        secure: true,
        auth: {
          user: 'info@vibesofegypt.com',
          pass: 'test-smtp-password',
        },
      })
    );

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const mailOptions = sendMailMock.mock.calls[0][0];
    expect(mailOptions.from).toBe('Vibes of Egypt <info@vibesofegypt.com>');
    expect(mailOptions.to).toBe('info@vibesofegypt.com');
    expect(mailOptions.replyTo).toBe('sarah@example.com');
    expect(mailOptions.subject).toBe('[Vibes of Egypt] New Tour Inquiry from Sarah Jenkins');
    expect(mailOptions.html).toContain('Full-Day Luxor Masterpiece');
    expect(mailOptions.text).toContain('sarah@example.com');

    expect(result.delivered).toBe(true);
    expect(result.provider).toBe('smtp');
    expect(result.recipient).toBe('info@vibesofegypt.com');
    expect(result.messageId).toBe('<msg-001@vibesofegypt.com>');
  });

  it('skips SMTP delivery cleanly when SMTP_PASS is missing or still placeholder', async () => {
    process.env.SMTP_HOST = 'smtp.hostinger.com';
    process.env.SMTP_PORT = '465';
    process.env.SMTP_SECURE = 'true';
    process.env.SMTP_USER = 'info@vibesofegypt.com';
    process.env.SMTP_PASS = 'YOUR_EMAIL_PASSWORD_HERE';
    process.env.SMTP_FROM = 'Vibes of Egypt <info@vibesofegypt.com>';
    process.env.SMTP_TO = 'info@vibesofegypt.com';

    const createTransportSpy = vi.spyOn(nodemailer, 'createTransport');

    const payload = buildContactInquiryEmailPayload({
      input: {
        fullName: 'Omar Hassan',
        email: 'omar@example.com',
        message: 'Testing placeholder guard.',
        inquiryType: 'general',
      },
      resolvedInquiryType: 'general',
    });

    const result = await sendAdminInquiryNotification(payload, { allowInTest: true });

    expect(createTransportSpy).not.toHaveBeenCalled();
    expect(result.delivered).toBe(false);
    expect(result.provider).toBe('log-only');
    expect(result.recipient).toBe('info@vibesofegypt.com');
  });
});
