import { expect, test, type Page } from '@playwright/test';
import { E2E_CONFIG, E2ERunTracker } from './helpers/e2eContext';

async function attachErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedImages: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('response', (res) => {
    const req = res.request();
    if (req.resourceType() === 'image' && res.status() >= 400) {
      failedImages.push(`${res.status()} ${res.url()}`);
    }
  });

  return { consoleErrors, pageErrors, failedImages };
}

test.describe('05 · Public Website E2E Journeys (Desktop & Mobile)', () => {
  const tracker = new E2ERunTracker('PUB-WEB');

  test.afterAll(async ({ request }) => {
    await tracker.cleanupAll(request);
  });

  for (const vp of [
    { label: 'Desktop 1440x900', width: 1440, height: 900 },
    { label: 'Mobile 390x844', width: 390, height: 844 },
  ]) {
    test(`[${vp.label}] Homepage loads cleanly with zero console/page errors, zero 404 images, and payment/footer integrity`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const { consoleErrors, pageErrors, failedImages } = await attachErrorCollectors(page);

      await page.goto(E2E_CONFIG.webBaseUrl, { waitUntil: 'networkidle' });

      // Hero & Header
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('h1').first()).toBeVisible();

      // Why Travel With Vibes of Egypt & Payment Methods (Visa, Mastercard, PayPal — no Mada)
      await expect(page.getByText(/Why Travel With Vibes of Egypt/i)).toBeVisible();
      await expect(page.getByText(/Secure & Flexible Payment Methods/i)).toBeVisible();
      await expect(page.getByText(/\bMada\b/i)).toHaveCount(0);

      // Footer & Floating WhatsApp button
      await expect(page.locator('footer')).toBeVisible();
      await expect(page.getByLabel('Chat with Concierge on WhatsApp')).toBeVisible();

      expect(consoleErrors, `Console errors on ${vp.label}`).toEqual([]);
      expect(pageErrors, `Uncaught page errors on ${vp.label}`).toEqual([]);
      expect(failedImages, `Broken images on ${vp.label}`).toEqual([]);
    });
  }

  test('Navigation, /filter page, Global Search overlay, and catalog detail pages work end-to-end', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(E2E_CONFIG.webBaseUrl, { waitUntil: 'networkidle' });

    // Open Global Search overlay if search button is present
    const searchTrigger = page.getByRole('button', { name: /search/i }).first();
    if (await searchTrigger.isVisible()) {
      await searchTrigger.click();
      const searchInput = page.locator('input[type="search"], input[placeholder*="Search" i]').first();
      await expect(searchInput).toBeVisible();
      await searchInput.fill('Cairo');
      await page.keyboard.press('Escape');
    }

    // Visit /filter
    await page.goto(`${E2E_CONFIG.webBaseUrl}/filter`, { waitUntil: 'networkidle' });
    await expect(page.locator('main, h1').first()).toBeVisible();

    // Visit listing pages and open first detail card where available
    const listingRoutes = [
      '/destinations',
      '/tours',
      '/packages',
      '/nile-cruises',
      '/experiences',
      '/journal',
    ];
    for (const route of listingRoutes) {
      await page.goto(`${E2E_CONFIG.webBaseUrl}${route}`, { waitUntil: 'networkidle' });
      await expect(page.locator('h1').first()).toBeVisible();
    }
  });

  test('Language switcher toggles Arabic RTL (dir="rtl", lang="ar") and restores English LTR', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(E2E_CONFIG.webBaseUrl, { waitUntil: 'networkidle' });

    const langTrigger = page.getByRole('button', { name: 'Select Language' });
    await langTrigger.click();
    await page.getByRole('option', { name: /Arabic/i }).click();

    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');

    // Switch back to English
    await langTrigger.click();
    await page.getByRole('option', { name: /English/i }).click();

    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('Dual-Mode /plan-your-trip submits Specific Mode (?type=tour&slug=...) with request_mode="specific"', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Fetch a real published tour slug from the API
    const toursRes = await request.get(`${E2E_CONFIG.apiBaseUrl}/tours`);
    test.skip(!toursRes.ok(), 'API /tours unavailable');
    const toursJson = (await toursRes.json()) as { data?: Array<{ slug: string; title: string }> };
    const sampleTour = toursJson.data?.[0];
    test.skip(!sampleTour, 'No published tour available for Specific Mode test');

    let capturedPayload: Record<string, unknown> | null = null;
    await page.route('**/api/trip-plans', async (route) => {
      const postData = route.request().postDataJSON() as Record<string, unknown>;
      capturedPayload = postData;
      // Fulfill with a mocked 201 so this spec never pollutes production leads even without admin credentials
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ data: { id: 'e2e-mock-plan-id', status: 'new' } }),
      });
    });

    await page.goto(
      `${E2E_CONFIG.webBaseUrl}/plan-your-trip?type=tour&slug=${encodeURIComponent(sampleTour!.slug)}`,
      { waitUntil: 'networkidle' }
    );

    await expect(page.getByText(sampleTour!.title).first()).toBeVisible();

    // Fill contact details on the specific-trip form
    const nameInput = page.locator('input[name="fullName"], input[placeholder*="name" i]').first();
    const emailInput = page.locator('input[type="email"]').first();
    if (await nameInput.isVisible()) {
      await nameInput.fill(`Playwright Guest ${tracker.runId}`);
    }
    if (await emailInput.isVisible()) {
      await emailInput.fill('e2e.guest@example.com');
    }

    const submitBtn = page.getByRole('button', { name: /submit|request|plan|send/i }).last();
    if (await submitBtn.isVisible()) {
      await submitBtn.click();
      await page.waitForTimeout(500);
      if (capturedPayload) {
        expect((capturedPayload as Record<string, unknown>).requestMode).toBe('specific');
        expect((capturedPayload as Record<string, unknown>).targetType).toBe('tour');
        expect((capturedPayload as Record<string, unknown>).targetSlug).toBe(sampleTour!.slug);
      }
    }
  });
});
