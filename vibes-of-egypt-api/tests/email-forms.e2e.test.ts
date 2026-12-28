import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import nodemailer from 'nodemailer';
import request from 'supertest';

// Ensure required env vars exist before importing Express app
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-min-32-chars-12345';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://mock.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'mock-service-role-key';

interface MockResponse {
  data: unknown;
  error: unknown;
}

const tableResponses = new Map<string, MockResponse>();

function makeBuilder(table: string) {
  const getResp = (): MockResponse => tableResponses.get(table) ?? { data: null, error: null };
  const builder: Record<string, unknown> = {};
  const chainMethods = [
    'select',
    'insert',
    'update',
    'delete',
    'eq',
    'neq',
    'in',
    'order',
    'limit',
    'range',
  ];
  for (const m of chainMethods) {
    builder[m] = vi.fn(() => builder);
  }
  builder.single = vi.fn(async () => {
    const resp = getResp();
    const row = Array.isArray(resp.data) ? resp.data[0] ?? null : resp.data;
    return { data: row, error: resp.error };
  });
  builder.maybeSingle = vi.fn(async () => {
    const resp = getResp();
    const row = Array.isArray(resp.data) ? resp.data[0] ?? null : resp.data;
    return { data: row, error: resp.error };
  });
  builder.then = (resolve: (val: MockResponse) => void, reject?: (err: unknown) => void) =>
    Promise.resolve(getResp()).then(resolve, reject);
  return builder;
}

vi.mock('../src/config/supabase', () => ({
  getSupabaseClient: () => ({
    from: vi.fn((table: string) => makeBuilder(table)),
  }),
}));

vi.mock('../src/middleware/rateLimiter', () => ({
  apiRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  submissionBurstLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  submissionRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  adminLoginRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  getNormalizedClientIp: () => '127.0.0.1',
}));

import app from '../src/app';
import { resetSmtpTransporterForTests } from '../src/services/email.service';

const SMTP_ENV_KEYS = [
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_SECURE',
  'SMTP_USER',
  'SMTP_PASS',
  'SMTP_FROM',
  'SMTP_TO',
  'SMTP_ALLOW_IN_TEST',
] as const;

async function flushAsyncEmailDispatch(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 25));
}

describe('E2E Form Submissions → Hostinger SMTP Email Dispatch', () => {
  const savedEnv: Record<string, string | undefined> = {};
  let sendMailMock: ReturnType<typeof vi.fn>;
  let createTransportSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    tableResponses.clear();
    resetSmtpTransporterForTests();

    for (const key of SMTP_ENV_KEYS) {
      savedEnv[key] = process.env[key];
    }

    process.env.SMTP_HOST = 'smtp.hostinger.com';
    process.env.SMTP_PORT = '465';
    process.env.SMTP_SECURE = 'true';
    process.env.SMTP_USER = 'info@vibesofegypt.com';
    process.env.SMTP_PASS = 'e2e-mock-hostinger-password';
    process.env.SMTP_FROM = 'Vibes of Egypt <info@vibesofegypt.com>';
    process.env.SMTP_TO = 'info@vibesofegypt.com';
    process.env.SMTP_ALLOW_IN_TEST = 'true';

    sendMailMock = vi.fn().mockResolvedValue({ messageId: '<e2e-msg@vibesofegypt.com>' });
    createTransportSpy = vi
      .spyOn(nodemailer, 'createTransport')
      .mockReturnValue({ sendMail: sendMailMock } as unknown as nodemailer.Transporter);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetSmtpTransporterForTests();
    for (const key of SMTP_ENV_KEYS) {
      if (savedEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = savedEnv[key];
      }
    }
  });

  it('POST /api/inquiries (Contact Form) saves lead and dispatches Hostinger SMTP email to info@vibesofegypt.com', async () => {
    tableResponses.set('inquiries', {
      data: {
        id: 'inq-e2e-001',
        status: 'new',
        created_at: '2026-12-28T15:10:00Z',
      },
      error: null,
    });

    const res = await request(app).post('/api/inquiries').send({
      fullName: 'Sophie Laurent',
      email: 'sophie.laurent@example.fr',
      phone: '+33 6 12 34 56 78',
      country: 'France',
      subject: 'Private Cairo & Luxor Trip',
      message: 'Bonjour! We would like a 6-day private Egypt itinerary for two adults.',
      inquiryType: 'general',
      preferredTravelDate: '2027-02-14',
      travelersCount: 2,
      preferredLanguage: 'fr',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe('inq-e2e-001');

    await flushAsyncEmailDispatch();

    expect(createTransportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.hostinger.com',
        port: 465,
        secure: true,
        auth: {
          user: 'info@vibesofegypt.com',
          pass: 'e2e-mock-hostinger-password',
        },
      })
    );
    expect(sendMailMock).toHaveBeenCalledTimes(1);

    const mail = sendMailMock.mock.calls[0][0];
    expect(mail.from).toBe('Vibes of Egypt <info@vibesofegypt.com>');
    expect(mail.to).toBe('info@vibesofegypt.com');
    expect(mail.replyTo).toBe('sophie.laurent@example.fr');
    expect(mail.subject).toBe('[Vibes of Egypt] New Contact Inquiry from Sophie Laurent');
    expect(mail.html).toContain('Sophie Laurent');
    expect(mail.html).toContain('sophie.laurent@example.fr');
    expect(mail.html).toContain('+33 6 12 34 56 78');
    expect(mail.html).toContain('Private Cairo &amp; Luxor Trip');
    expect(mail.html).toContain('Reply to Customer');
    expect(mail.text).toContain('Full Name: Sophie Laurent');
    expect(mail.text).toContain('Reply to Customer: sophie.laurent@example.fr');
  });

  it('POST /api/inquiries (Polymorphic Tour Inquiry) resolves tour title and includes it in the email', async () => {
    tableResponses.set('tours', {
      data: {
        id: '11111111-1111-4111-8111-111111111111',
        slug: 'giza-pyramids-sphinx-gem-vip-tour',
        title: 'Giza Pyramids, Sphinx & Grand Egyptian Museum VIP Tour',
      },
      error: null,
    });
    tableResponses.set('inquiries', {
      data: {
        id: 'inq-e2e-002',
        status: 'new',
        created_at: '2026-12-28T15:11:00Z',
      },
      error: null,
    });

    const res = await request(app).post('/api/inquiries').send({
      fullName: 'Marcus Weber',
      email: 'marcus.weber@example.de',
      message: 'Can we start at 7:30 AM with a German-speaking Egyptologist?',
      targetType: 'tour',
      targetId: '11111111-1111-4111-8111-111111111111',
      travelersCount: 2,
    });

    expect(res.status).toBe(201);
    await flushAsyncEmailDispatch();

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const mail = sendMailMock.mock.calls[0][0];
    expect(mail.subject).toBe('[Vibes of Egypt] New Tour Inquiry from Marcus Weber');
    expect(mail.replyTo).toBe('marcus.weber@example.de');
    expect(mail.html).toContain('Giza Pyramids, Sphinx &amp; Grand Egyptian Museum VIP Tour');
  });

  it('POST /api/trip-plans (Custom Plan Your Journey) dispatches full itinerary email via Hostinger SMTP', async () => {
    tableResponses.set('trip_plans', {
      data: {
        id: 'tp-e2e-001',
        status: 'new',
        created_at: '2026-12-28T15:12:00Z',
      },
      error: null,
    });

    const res = await request(app).post('/api/trip-plans').send({
      fullName: 'Hannah Brooks',
      email: 'hannah.brooks@example.co.uk',
      phone: '+44 7700 900456',
      country: 'United Kingdom',
      preferredDestinations: ['Cairo & Giza', 'Luxor', 'Aswan', 'Hurghada'],
      travelStartDate: '2027-03-01',
      travelEndDate: '2027-03-10',
      isDatesFlexible: true,
      adultsCount: 2,
      childrenCount: 2,
      interests: ['Ancient History', 'Nile Cruise', 'Red Sea Snorkeling'],
      travelStyle: 'Ultra Luxury',
      budgetPerPerson: '$3,500 - $5,000',
      additionalNotes: 'Celebrating our anniversary with our kids — connecting suites preferred.',
      requestMode: 'custom',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe('tp-e2e-001');
    await flushAsyncEmailDispatch();

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const mail = sendMailMock.mock.calls[0][0];
    expect(mail.from).toBe('Vibes of Egypt <info@vibesofegypt.com>');
    expect(mail.to).toBe('info@vibesofegypt.com');
    expect(mail.replyTo).toBe('hannah.brooks@example.co.uk');
    expect(mail.subject).toBe('[Vibes of Egypt] New Plan Your Journey from Hannah Brooks');
    expect(mail.html).toContain('Cairo &amp; Giza, Luxor, Aswan, Hurghada');
    expect(mail.html).toContain('2027-03-01 to 2027-03-10 (Flexible)');
    expect(mail.html).toContain('10 Days');
    expect(mail.html).toContain('2 Adults, 2 Children');
    expect(mail.html).toContain('Ultra Luxury');
    expect(mail.html).toContain('connecting suites preferred');
  });

  it('POST /api/trip-plans (Specific Cruise Inquiry) dispatches Cruise Inquiry email and omits empty optional fields', async () => {
    tableResponses.set('trip_plans', {
      data: {
        id: 'tp-e2e-002',
        status: 'new',
        created_at: '2026-12-28T15:13:00Z',
      },
      error: null,
    });

    const res = await request(app).post('/api/trip-plans').send({
      fullName: 'Carlos Mendez',
      email: 'carlos@example.es',
      adultsCount: 2,
      childrenCount: 0,
      request_mode: 'specific',
      target_type: 'cruise',
      target_slug: 'dahabiya-cleopatra',
      target_title: 'Dahabiya Cleopatra: Exclusive Private Nile Sailing',
    });

    expect(res.status).toBe(201);
    await flushAsyncEmailDispatch();

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const mail = sendMailMock.mock.calls[0][0];
    expect(mail.subject).toBe('[Vibes of Egypt] New Cruise Inquiry from Carlos Mendez');
    expect(mail.replyTo).toBe('carlos@example.es');
    expect(mail.html).toContain('Dahabiya Cleopatra: Exclusive Private Nile Sailing');
    expect(mail.html).not.toContain('Phone Number:');
    expect(mail.html).not.toContain('Customer Message');
  });

  it('POST /api/inquiries escapes XSS payloads and preserves Arabic UTF-8 in dispatched email', async () => {
    tableResponses.set('inquiries', {
      data: {
        id: 'inq-e2e-ar',
        status: 'new',
        created_at: '2026-12-28T15:14:00Z',
      },
      error: null,
    });

    const res = await request(app).post('/api/inquiries').send({
      fullName: 'محمود أحمد <script>alert("xss")</script>',
      email: 'mahmoud@example.eg',
      message: 'مرحباً فريق Vibes of Egypt، نرغب في حجز رحلة عائلية للأقصر وأسوان.',
      inquiryType: 'package',
      preferredLanguage: 'ar',
    });

    expect(res.status).toBe(201);
    await flushAsyncEmailDispatch();

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const mail = sendMailMock.mock.calls[0][0];
    expect(mail.html).toContain('محمود أحمد');
    expect(mail.html).toContain('للأقصر وأسوان');
    expect(mail.html).not.toContain('<script>alert(');
  });

  it('rejects invalid form payloads with 400 and NEVER sends an email', async () => {
    const res = await request(app).post('/api/inquiries').send({
      fullName: 'A',
      email: 'not-an-email',
      message: 'short',
    });

    expect(res.status).toBe(400);
    await flushAsyncEmailDispatch();
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('still returns 201 Created and preserves the saved lead even if Hostinger SMTP fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    sendMailMock.mockRejectedValueOnce(new Error('ETIMEDOUT smtp.hostinger.com:465'));

    tableResponses.set('inquiries', {
      data: {
        id: 'inq-e2e-resilient',
        status: 'new',
        created_at: '2026-12-28T15:15:00Z',
      },
      error: null,
    });

    const res = await request(app).post('/api/inquiries').send({
      fullName: 'Resilient Guest',
      email: 'guest@example.com',
      message: 'Even if SMTP is temporarily down, my inquiry should be saved.',
      inquiryType: 'general',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe('inq-e2e-resilient');
    await flushAsyncEmailDispatch();
    expect(sendMailMock).toHaveBeenCalledTimes(1);
  });
});
