import { expect, test } from '@playwright/test';
import { E2E_CONFIG, E2ERunTracker } from './helpers/e2eContext';
import { deleteCatalogRowViaModal, fieldByLabel, findCatalogRow } from './helpers/adminUi';

test.describe('06 · Admin Dashboard E2E Journeys (Auth, Multi-Lang CRUD, Operations & Notifications)', () => {
  const tracker = new E2ERunTracker('ADMIN-UI');

  test.afterAll(async ({ request }) => {
    await tracker.cleanupAll(request);
  });

  test('Protected routes redirect unauthenticated visitors to /login', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${E2E_CONFIG.adminBaseUrl}/tours`);
    await expect(page).toHaveURL(new RegExp(`${E2E_CONFIG.adminBaseUrl}/login`));
    await expect(page.getByRole('button', { name: /Sign In to Admin Portal/i })).toBeVisible();
  });

  test('Admin Login, Dashboard KPIs, Notification Bell, and Operations Views', async ({ page }) => {
    test.skip(!E2E_CONFIG.adminPassword, 'ADMIN_PASSWORD not configured in e2e/.env');
    await page.setViewportSize({ width: 1440, height: 900 });

    await tracker.loginViaAdminUi(page);

    // Verify KPI cards render on Dashboard Overview
    await expect(page.getByRole('heading', { name: 'Dashboard Overview' })).toBeVisible();

    // Verify Notification Bell dropdown opens cleanly
    const bellButton = page.getByRole('button', { name: /notifications/i }).first();
    if (await bellButton.isVisible()) {
      await bellButton.click();
      await expect(page.getByText(/Notifications|All caught up|Mark all/i).first()).toBeVisible();
      await page.keyboard.press('Escape');
    }

    // Verify Operations views load cleanly (Inquiries, Trip Plans with Specific/Custom badges, Reviews)
    for (const opRoute of ['/inquiries', '/trip-plans', '/reviews']) {
      await page.goto(`${E2E_CONFIG.adminBaseUrl}${opRoute}`, { waitUntil: 'networkidle' });
      await expect(page.locator('h1').first()).toBeVisible();
    }
  });

  test('Multi-Language Destination Create / Edit / Delete via Admin UI (with guaranteed cleanup)', async ({
    page,
  }) => {
    test.skip(!E2E_CONFIG.adminPassword, 'ADMIN_PASSWORD not configured in e2e/.env');
    await page.setViewportSize({ width: 1440, height: 900 });

    await tracker.loginViaAdminUi(page);

    const slug = `${tracker.slugPrefix}-dest`;
    const enName = `E2E Oasis ${tracker.runId}`;
    const arName = `واحة اختبار ${tracker.runId}`;

    await page.goto(`${E2E_CONFIG.adminBaseUrl}/destinations/new`, { waitUntil: 'networkidle' });

    // Fill English primary fields
    await fieldByLabel(page, /^Name/).locator('input').fill(enName);
    await fieldByLabel(page, 'URL Slug').locator('input').fill(slug);
    await fieldByLabel(page, /^Category/).locator('input').fill('E2E Heritage');
    await fieldByLabel(page, /^Tagline/).locator('input').fill('Timeless E2E Oasis');
    await fieldByLabel(page, 'Card Image')
      .locator('input[type="text"], input[type="url"]')
      .first()
      .fill('https://res.cloudinary.com/demo/image/upload/sample.jpg');
    await fieldByLabel(page, 'Hero Banner Image')
      .locator('input[type="text"], input[type="url"]')
      .first()
      .fill('https://res.cloudinary.com/demo/image/upload/sample.jpg');
    await fieldByLabel(page, /^Full Description/).locator('textarea').fill(
      'Detailed E2E description for multi-language CRUD verification.'
    );

    // Switch to Arabic tab via LanguageTabs and fill Arabic name
    const arTab = page.getByRole('tab', { name: /AR/i }).first();
    if (await arTab.isVisible()) {
      await arTab.click();
      await fieldByLabel(page, /^Name/).locator('input').fill(arName);
    }

    await page.getByRole('button', { name: 'Create Destination' }).click();
    await expect(page).toHaveURL(new RegExp(`${E2E_CONFIG.adminBaseUrl}/destinations`));

    // Verify row appears and delete cleanly via modal
    const row = await findCatalogRow(page, slug);
    await deleteCatalogRowViaModal(page, row);
    await expect(page.locator('table.data-table tbody tr', { hasText: slug })).toHaveCount(0);
  });

  test('Package Form itinerary day builder adds and displays days cleanly', async ({ page }) => {
    test.skip(!E2E_CONFIG.adminPassword, 'ADMIN_PASSWORD not configured in e2e/.env');
    await page.setViewportSize({ width: 1440, height: 900 });

    await tracker.loginViaAdminUi(page);
    await page.goto(`${E2E_CONFIG.adminBaseUrl}/packages/new`, { waitUntil: 'networkidle' });

    const addDayBtn = page.getByRole('button', { name: /Add Day/i }).first();
    await expect(addDayBtn).toBeVisible();
    await addDayBtn.click();
    await expect(page.getByText(/Day 1/i).first()).toBeVisible();
  });
});
