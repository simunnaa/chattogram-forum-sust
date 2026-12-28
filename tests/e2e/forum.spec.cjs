const { test, expect } = require('@playwright/test');
const { createRequire } = require('node:module');
const path = require('node:path');
const requireBackend = createRequire(path.resolve(__dirname, '../../backend/package.json'));
const sharp = requireBackend('sharp');

const unique = (label, testInfo) => `${label} ${testInfo.project.name} ${Date.now()}`;
async function login(page) {
  await page.goto('/admin/login');
  await page.getByLabel('Username', { exact: true }).fill('e2e-admin');
  await page.getByLabel('Password', { exact: true }).fill(process.env.FORUM_E2E_PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function photo() {
  return { name: 'test-profile.png', mimeType: 'image/png', buffer: await sharp({ create: { width: 96, height: 96, channels: 3, background: '#7fb59c' } }).png().toBuffer() };
}
async function fillApplication(page, name, email, alumni = false) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Full name', { exact: false }).fill(name);
  await dialog.getByLabel('Department', { exact: false }).fill('Software Engineering');
  await dialog.getByLabel('Academic session', { exact: false }).fill('2023-24');
  await dialog.getByLabel('Email address', { exact: false }).first().fill(email);
  await dialog.getByLabel('Phone number (optional)', { exact: true }).fill('+1-202-555-0100');
  await dialog.getByLabel('Gender', { exact: false }).selectOption('male');
  if (alumni) {
    await dialog.getByLabel('Profession', { exact: false }).fill('Software Engineer');
    await dialog.getByLabel('Country', { exact: false }).fill('Bangladesh');
  } else {
    await dialog.getByLabel('College', { exact: false }).fill('Test College');
    await dialog.getByLabel('Upazila', { exact: false }).fill('Raozan');
  }
  await dialog.getByLabel(/Profile photo \(optional\)/).setInputFiles(await photo());
  await dialog.getByRole('checkbox', { name: /I confirm these details/ }).check();
  await dialog.getByRole('button', { name: 'Submit for Review' }).click();
  await expect(dialog.getByRole('heading', { name: 'Application received' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
}
async function review(page, endpoint, name) {
  await page.goto(endpoint);
  await page.getByRole('searchbox').fill(name);
  const card = page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Approve', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Approve application', exact: true }).click();
  await expect(page.getByText(`${name}'s application was approved.`, { exact: true })).toBeVisible();
}

test('public routes open directly with responsive layouts', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const route of ['/', '/about', '/advisors', '/executive-committee', '/members', '/events-notices', '/alumni', '/gallery', '/contact', '/developer', '/privacy']) {
    await page.goto(route);
    await expect(page.locator('main').first()).toBeVisible();
    await expect(page.getByText('This page could not be opened', { exact: true })).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), { message: `${route} should fit ${testInfo.project.name}` }).toBe(true);
  }
  expect(errors).toEqual([]);
  await page.goto('/a-page-that-does-not-exist');
  await expect(page.getByRole('heading', { name: 'We could not find that page' })).toBeVisible();
});

test('admin access is guarded and login failures are visible', async ({ page, request }) => {
  await page.goto('/admin/members');
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect((await request.get('/api/v1/admin/members')).status()).toBe(401);
  await page.getByLabel('Username', { exact: true }).fill('e2e-admin');
  await page.getByLabel('Password', { exact: true }).fill('incorrect-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(/invalid|incorrect|credentials/i);
});

test('member application persists privately, is approved, and appears publicly', async ({ page, request }, testInfo) => {
  const name = unique('Membership Browser', testInfo);
  const email = `member-${testInfo.project.name}-${Date.now()}@example.test`;
  await page.goto('/members/apply');
  await fillApplication(page, name, email);
  const before = await (await request.get('/api/v1/members', { params: { search: name } })).json();
  expect(before.data).toHaveLength(0);
  await login(page);
  await review(page, '/admin/member-applications', name);
  const after = await (await request.get('/api/v1/members', { params: { search: name } })).json();
  expect(after.data).toHaveLength(1);
  expect(after.data[0].email).toBeUndefined();
  expect(after.data[0].phone).toBeUndefined();
  expect(after.data[0].image).toMatch(/^\/uploads\//);
  expect((await request.get(after.data[0].image)).ok()).toBe(true);
  await page.goto('/members');
  await page.getByRole('searchbox').fill(name);
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('adminToken'))).toBeNull();
});

test('alumni profile can be submitted and approved without a public account', async ({ page, request }, testInfo) => {
  const name = unique('Alumni Browser', testInfo);
  const email = `alumni-${testInfo.project.name}-${Date.now()}@example.test`;
  await page.goto('/alumni');
  await page.getByRole('button', { name: /submit.*profile|add.*profile/i }).first().click();
  await fillApplication(page, name, email, true);
  expect((await (await request.get('/api/v1/alumni', { params: { search: name } })).json()).data).toHaveLength(0);
  await login(page);
  await review(page, '/admin/alumni-applications', name);
  await page.goto('/alumni');
  await page.getByRole('searchbox').fill(name);
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  const profile = (await (await request.get('/api/v1/alumni', { params: { search: name } })).json()).data[0];
  expect(profile.email).toBeUndefined();
  expect(profile.phone).toBeUndefined();
});

test('contact form saves a private inbox message and read status', async ({ page, request }, testInfo) => {
  const name = unique('Contact Browser', testInfo);
  await page.goto('/contact');
  await page.getByLabel('Full Name', { exact: false }).fill(name);
  await page.getByLabel('Email Address', { exact: false }).fill(`contact-${Date.now()}@example.test`);
  await page.getByLabel('Subject', { exact: false }).selectOption('Website Feedback');
  await page.getByPlaceholder('Write your message here...').fill('This is an automated browser test of the Forum inbox.');
  await page.getByRole('checkbox', { name: /I agree to the privacy notice/ }).check();
  await page.getByRole('button', { name: /send message/i }).click();
  await expect(page.getByText(/Your message has been sent to the Forum/)).toBeVisible();
  expect((await request.get('/api/v1/contact')).status()).toBe(404);
  await login(page);
  await page.goto('/admin/contact');
  await page.getByRole('searchbox').fill(name);
  await expect(page.getByText(name, { exact: false }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Mark as read', exact: true }).first().click();
  await expect(page.getByText('Message marked as read.', { exact: true })).toBeVisible();
});

test('admin publishes an event and uploads a gallery photo reflected on Home', async ({ page, request }, testInfo) => {
  await login(page);
  const eventTitle = unique('Community Test Event', testInfo);
  const galleryTitle = unique('Community Test Photograph', testInfo);
  const committees = (await (await request.get('/api/v1/committees')).json()).data;
  await page.goto('/admin/events-notices');
  await page.getByRole('button', { name: '+ Add content item', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Title', { exact: false }).fill(eventTitle);
  await dialog.getByLabel('Executive committee', { exact: false }).selectOption(committees[0].id);
  await dialog.getByLabel('Description', { exact: false }).fill('A verified browser-test event created through the administrator form.');
  await dialog.getByLabel('Date (Bangladesh time)', { exact: false }).fill('2099-12-01');
  await dialog.getByRole('checkbox', { name: 'Feature this item' }).check();
  await dialog.getByRole('checkbox', { name: 'Published', exact: true }).check();
  await dialog.getByRole('button', { name: 'Create content item' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(`${eventTitle} was created.`, { exact: true })).toBeVisible();
  await page.goto('/admin/gallery');
  await page.getByRole('button', { name: '+ Add gallery item' }).click();
  await dialog.getByLabel('Title', { exact: false }).fill(galleryTitle);
  await dialog.getByLabel('Category', { exact: false }).fill('Events');
  await dialog.getByLabel('Date', { exact: false }).fill('2099-12-01');
  await dialog.getByLabel('Upload photo', { exact: true }).setInputFiles(await photo());
  await expect(dialog.getByLabel('Photo *', { exact: true })).toHaveValue(/\/uploads\//);
  await dialog.getByRole('button', { name: 'Create gallery item' }).click();
  await expect(dialog).toHaveCount(0);
  await page.goto('/');
  await expect(page.getByText(eventTitle, { exact: true }).first()).toBeVisible();
  await expect(page.getByText(galleryTitle, { exact: true }).first()).toBeVisible();
});

test('legacy committee links include all content types and gallery keyboard navigation works', async ({ page, request }) => {
  await page.goto('/events-notices?committee=1');
  await expect(page.getByText('11th Executive Committee', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: /Read full details/ }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const response = await (await request.get('/api/v1/events-notices?committee=1&limit=100')).json();
  expect(new Set(response.data.map(item => item.type))).toEqual(new Set(['event', 'notice', 'activity']));
  const photos = (await (await request.get('/api/v1/gallery?limit=2')).json()).data;
  await page.goto(`/gallery?photo=${photos[0].id}`);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page).not.toHaveURL(new RegExp(`photo=${photos[0].id}`));
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('all admin screens load and lists handle server errors and empty searches', async ({ page }) => {
  await login(page);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const route of ['members', 'advisors', 'committees', 'events-notices', 'alumni-applications', 'alumni', 'member-applications', 'gallery', 'sponsors', 'hero-slides', 'contact', 'profile']) {
    await page.goto(`/admin/${route}`);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.getByText('This page could not be opened', { exact: true })).toHaveCount(0);
  }
  expect(errors).toEqual([]);
  await page.route('**/api/v1/members?*', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, error: { code: 'TEST_UNAVAILABLE', message: 'The directory is temporarily unavailable.' } }) }));
  await page.goto('/members');
  await expect(page.getByText('The directory is temporarily unavailable.', { exact: true })).toBeVisible();
  await page.unroute('**/api/v1/members?*');
  await page.getByRole('button', { name: /try again|retry/i }).click();
  await page.getByRole('searchbox').fill('NoMatchingMemberDefinitely123456');
  await expect(page.getByText(/no members found/i)).toBeVisible();
});
