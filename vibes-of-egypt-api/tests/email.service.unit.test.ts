import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import nodemailer from 'nodemailer';
import {
  buildContactInquiryEmailPayload,
  buildTripPlanEmailPayload,
  resetSmtpTransporterForTests,
  sendAdminInquiryNotification,
} from '../src/services/email.service';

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

describe('Email Service Unit Tests (Mock Data & Hostinger SMTP)', () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of SMTP_ENV_KEYS) {
      savedEnv[key] = process.env[key];
    }
    process.env.SMTP_HOST = 'smtp.hostinger.com';
    process.env.SMTP_PORT = '465';
    process.env.SMTP_SECURE = 'true';
    process.env.SMTP_USER = 'info@vibesofegypt.com';
    process.env.SMTP_PASS = 'mock-hostinger-pass-123';
    process.env.SMTP_FROM = 'Vibes of Egypt <info@vibesofegypt.com>';
    process.env.SMTP_TO = 'info@vibesofegypt.com';
    delete process.env.SMTP_ALLOW_IN_TEST;
    resetSmtpTransporterForTests();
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

  describe('Payload Builders', () => {
    it.each([
      ['general', 'Contact Inquiry'],
      ['concierge', 'Concierge Inquiry'],
      ['tour', 'Tour Inquiry'],
      ['package', 'Package Inquiry'],
      ['cruise', 'Cruise Inquiry'],
      ['experience', 'Experience Inquiry'],
      ['destination', 'Destination Inquiry'],
      ['offer', 'Special Offer Inquiry'],
      ['unknown_custom', 'Contact Inquiry'],
    ])('maps inquiryType "%s" to category "%s"', (type, expectedLabel) => {
      const payload = buildContactInquiryEmailPayload({
        input: {
          fullName: 'Layla Mansour',
          email: 'layla@example.com',
          message: 'Please share availability for next month.',
          inquiryType: 'general',
        },
        resolvedInquiryType: type,
      });

      expect(payload.inquiryCategory).toBe(expectedLabel);
      expect(payload.customerName).toBe('Layla Mansour');
      expect(payload.customerEmail).toBe('layla@example.com');
      expect(payload.fields.find((f) => f.label === 'Inquiry Type')?.value).toBe(expectedLabel);
    });

    it('includes all optional contact fields when provided and formats phone/email links', () => {
      const payload = buildContactInquiryEmailPayload({
        input: {
          fullName: 'David Miller',
          email: 'david@example.com',
          phone: '+1 212 555 0199',
          country: 'United States',
          subject: 'VIP Pyramids & GEM Day',
          message: 'We are a family of 4 arriving in December.',
          inquiryType: 'tour',
          preferredTravelDate: '2026-12-18',
          travelersCount: 4,
          preferredLanguage: 'en',
        },
        resolvedInquiryType: 'tour',
        targetTitle: 'Giza Pyramids, Sphinx & GEM VIP Tour',
        submissionId: 'inq-999',
      });

      expect(payload.fields).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ label: 'Full Name', value: 'David Miller' }),
          expect.objectContaining({
            label: 'Email Address',
            value: 'david@example.com',
            href: 'mailto:david@example.com',
          }),
          expect.objectContaining({
            label: 'Phone Number',
            value: '+1 212 555 0199',
            href: 'tel:+12125550199',
          }),
          expect.objectContaining({ label: 'Country', value: 'United States' }),
          expect.objectContaining({
            label: 'Selected Experience',
            value: 'Giza Pyramids, Sphinx & GEM VIP Tour',
          }),
          expect.objectContaining({ label: 'Preferred Travel Date', value: '2026-12-18' }),
          expect.objectContaining({ label: 'Travelers', value: '4' }),
          expect.objectContaining({ label: 'Preferred Language', value: 'EN' }),
        ])
      );
    });

    it('builds Plan Your Journey payload with structured Customer Information + Journey Details cards', () => {
      const payload = buildTripPlanEmailPayload({
        input: {
          fullName: 'Nadia Farouk',
          email: 'nadia@example.com',
          isDatesFlexible: true,
          adultsCount: 1,
          childrenCount: 1,
          preferredDestinations: ['cairo-giza', 'siwa-oasis', 'Alexandria'],
          interests: ['Desert Stargazing', 'Nile Sailing / Dahabiya'],
          accommodationPreference: 'Ultra Luxury 5★ Suites',
          budgetPerPerson: '$1,500 - $2,500',
          requestMode: 'custom',
        },
        computedDurationDays: 1,
        resolvedTravelStyle: 'Tailor Made',
        additionalNotes:
          'Accommodation Preference: Ultra Luxury 5★ Suites\n\nTraveler Type: Family with Children | Solo traveler with 1 child, interested in boutique ecolodges.',
        submissionId: 'abcdef12-3456-7890-abcd-ef1234567890',
      });

      expect(payload.inquiryCategory).toBe('Plan Your Journey');
      expect(payload.fields).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ label: 'Full Name', value: 'Nadia Farouk' }),
          expect.objectContaining({ label: 'Email Address', value: 'nadia@example.com' }),
          expect.objectContaining({ label: 'Reference ID', value: 'VOE-ABCDEF12' }),
        ])
      );
      expect(payload.journeyFields).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            label: 'Destinations',
            value: 'Cairo & Giza, Siwa Oasis, Alexandria',
          }),
          expect.objectContaining({ label: 'Travel Dates', value: 'Flexible Dates' }),
          expect.objectContaining({ label: 'Duration', value: '1 Day' }),
          expect.objectContaining({ label: 'Travelers', value: '1 Adult, 1 Child' }),
          expect.objectContaining({ label: 'Traveler Type', value: 'Family with Children' }),
          expect.objectContaining({
            label: 'Accommodation & Style',
            value: 'Ultra Luxury 5★ Suites',
          }),
          expect.objectContaining({ label: 'Budget Per Person', value: '$1,500 - $2,500' }),
          expect.objectContaining({
            label: 'Interests',
            value: 'Desert Stargazing, Nile Sailing / Dahabiya',
          }),
        ])
      );
      expect(payload.message).toBe('Solo traveler with 1 child, interested in boutique ecolodges.');
    });
  });

  describe('Hostinger SMTP Transport & Delivery', () => {
    it('configures Nodemailer for Hostinger SSL (465) and sends with SMTP_FROM, SMTP_TO, and visitor replyTo', async () => {
      const sendMailMock = vi.fn().mockResolvedValue({ messageId: '<hostinger-001@vibesofegypt.com>' });
      const createTransportSpy = vi
        .spyOn(nodemailer, 'createTransport')
        .mockReturnValue({ sendMail: sendMailMock } as unknown as nodemailer.Transporter);

      const payload = buildContactInquiryEmailPayload({
        input: {
          fullName: 'Elena Rossi',
          email: 'elena.rossi@example.it',
          phone: '+39 02 1234 5678',
          subject: 'Honeymoon Dahabiya',
          message: 'We want to book a private Dahabiya from Luxor to Aswan.',
          inquiryType: 'cruise',
        },
        resolvedInquiryType: 'cruise',
        targetTitle: 'Dahabiya Cleopatra: Exclusive Private Nile Sailing',
      });

      const result = await sendAdminInquiryNotification(payload, { allowInTest: true });

      expect(createTransportSpy).toHaveBeenCalledTimes(1);
      expect(createTransportSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          host: 'smtp.hostinger.com',
          port: 465,
          secure: true,
          auth: {
            user: 'info@vibesofegypt.com',
            pass: 'mock-hostinger-pass-123',
          },
        })
      );

      expect(sendMailMock).toHaveBeenCalledTimes(1);
      const sent = sendMailMock.mock.calls[0][0];
      expect(sent.from).toBe('Vibes of Egypt <info@vibesofegypt.com>');
      expect(sent.to).toBe('info@vibesofegypt.com');
      expect(sent.replyTo).toBe('elena.rossi@example.it');
      expect(sent.subject).toBe('[Vibes of Egypt] New Cruise Inquiry from Elena Rossi');
      expect(sent.html).toContain('Elena Rossi');
      expect(sent.html).toContain('Dahabiya Cleopatra: Exclusive Private Nile Sailing');
      expect(sent.text).toContain('Reply to Customer: elena.rossi@example.it');

      expect(result).toMatchObject({
        delivered: true,
        provider: 'smtp',
        recipient: 'info@vibesofegypt.com',
        messageId: '<hostinger-001@vibesofegypt.com>',
      });
    });

    it('strips accidental outer quotes from SMTP_FROM and SMTP_TO (Vercel UI safeguard)', async () => {
      process.env.SMTP_FROM = '"Vibes of Egypt <info@vibesofegypt.com>"';
      process.env.SMTP_TO = '"info@vibesofegypt.com"';

      const sendMailMock = vi.fn().mockResolvedValue({ messageId: '<unquoted@vibesofegypt.com>' });
      vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
        sendMail: sendMailMock,
      } as unknown as nodemailer.Transporter);

      const payload = buildContactInquiryEmailPayload({
        input: {
          fullName: 'Quote Test',
          email: 'quote@example.com',
          message: 'Testing outer quote stripping.',
          inquiryType: 'general',
        },
        resolvedInquiryType: 'general',
      });

      const result = await sendAdminInquiryNotification(payload, { allowInTest: true });
      expect(result.delivered).toBe(true);
      expect(sendMailMock.mock.calls[0][0].from).toBe('Vibes of Egypt <info@vibesofegypt.com>');
      expect(sendMailMock.mock.calls[0][0].to).toBe('info@vibesofegypt.com');
    });

    it('reuses cached transporter across multiple emails with identical SMTP config', async () => {
      const sendMailMock = vi.fn().mockResolvedValue({ messageId: '<cached@vibesofegypt.com>' });
      const createTransportSpy = vi
        .spyOn(nodemailer, 'createTransport')
        .mockReturnValue({ sendMail: sendMailMock } as unknown as nodemailer.Transporter);

      const payload = buildContactInquiryEmailPayload({
        input: {
          fullName: 'Guest One',
          email: 'guest1@example.com',
          message: 'First inquiry message.',
          inquiryType: 'general',
        },
        resolvedInquiryType: 'general',
      });

      await sendAdminInquiryNotification(payload, { allowInTest: true });
      await sendAdminInquiryNotification(payload, { allowInTest: true });

      expect(createTransportSpy).toHaveBeenCalledTimes(1);
      expect(sendMailMock).toHaveBeenCalledTimes(2);
    });

    it('handles SMTP authentication/network failures gracefully without throwing or leaking SMTP_PASS', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const sendMailMock = vi
        .fn()
        .mockRejectedValue(new Error('535 5.7.8 Error: authentication failed'));
      vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
        sendMail: sendMailMock,
      } as unknown as nodemailer.Transporter);

      const payload = buildContactInquiryEmailPayload({
        input: {
          fullName: 'Mark Taylor',
          email: 'mark@example.com',
          message: 'Testing SMTP error handling.',
          inquiryType: 'general',
        },
        resolvedInquiryType: 'general',
      });

      const result = await sendAdminInquiryNotification(payload, { allowInTest: true });

      expect(result.delivered).toBe(false);
      expect(result.provider).toBe('smtp');
      expect(result.error).toContain('535 5.7.8 Error: authentication failed');
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(warnSpy.mock.calls)).not.toContain('mock-hostinger-pass-123');
    });

    it.each([
      ['placeholder password', { SMTP_PASS: 'YOUR_EMAIL_PASSWORD_HERE' }],
      ['empty password', { SMTP_PASS: '' }],
      ['missing host', { SMTP_HOST: '' }],
      ['missing user', { SMTP_USER: '' }],
    ])('falls back to log-only when %s', async (_label, overrides) => {
      Object.assign(process.env, overrides);
      const createTransportSpy = vi.spyOn(nodemailer, 'createTransport');

      const payload = buildContactInquiryEmailPayload({
        input: {
          fullName: 'Safe Fallback',
          email: 'fallback@example.com',
          message: 'Should skip network delivery.',
          inquiryType: 'general',
        },
        resolvedInquiryType: 'general',
      });

      const result = await sendAdminInquiryNotification(payload, { allowInTest: true });

      expect(createTransportSpy).not.toHaveBeenCalled();
      expect(result.delivered).toBe(false);
      expect(result.provider).toBe('log-only');
    });

    it('skips SMTP network calls in NODE_ENV=test by default unless opted in', async () => {
      const createTransportSpy = vi.spyOn(nodemailer, 'createTransport');

      const payload = buildContactInquiryEmailPayload({
        input: {
          fullName: 'Test Guard',
          email: 'guard@example.com',
          message: 'Should not hit real SMTP during normal tests.',
          inquiryType: 'general',
        },
        resolvedInquiryType: 'general',
      });

      const result = await sendAdminInquiryNotification(payload);

      expect(createTransportSpy).not.toHaveBeenCalled();
      expect(result.delivered).toBe(false);
      expect(result.provider).toBe('log-only');
    });
  });
});
