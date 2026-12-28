const { test, expect } = require('@playwright/test');
const { createRequire } = require('node:module');
const path = require('node:path');
const requireBackend = createRequire(path.resolve(__dirname, '../../backend/package.json'));
const sharp = requireBackend('sharp');

const unique = (label, testInfo) => `${label} ${testInfo.project.name} ${Date.now()}`;
const idOf = record => record._id || record.id;

async function login(page) {
  await page.goto('/admin/login');
  await page.getByLabel('Username', { exact: true }).fill('e2e-admin');
  await page.getByLabel('Password', { exact: true }).fill(process.env.FORUM_E2E_PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

async function photo() {
  return {
    name: 'admin-workflow.png',
    mimeType: 'image/png',
    buffer: await sharp({ create: { width: 96, height: 96, channels: 3, background: '#5c9a81' } }).png().toBuffer(),
  };
}

async function searchRow(page, name) {
  await page.getByRole('searchbox').fill(name);
  const row = page.getByRole('row').filter({ has: page.getByText(name, { exact: true }) });
  await expect(row).toBeVisible();
  return row;
}

async function createForm(page, resource, singular) {
  await page.goto(`/admin/${resource}`);
  await page.getByRole('button', { name: `+ Add ${singular}`, exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

async function saveForm(page, singular) {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: singular ? `Create ${singular}` : 'Save changes', exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

async function deleteRow(page, name) {
  const row = await searchRow(page, name);
  await row.getByRole('button', { name: `Delete ${name}`, exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Delete this record?', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Delete record', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(`${name} was deleted.`, { exact: true })).toBeVisible();
}

async function publicList(request, resource, search) {
  const response = await request.get(`/api/v1/${resource}`, { params: { search } });
  expect(response.ok()).toBe(true);
  return (await response.json()).data;
}

async function authenticatedPatch(page, resource, body) {
  const csrf = await (await page.request.get('/api/v1/auth/csrf')).json();
  return page.request.patch(`/api/v1${resource}`, { data: body, headers: { 'X-CSRF-Token': csrf.data.csrfToken } });
}

// These workflows only depend on application-owned media. External demo pictures
// are not part of their assertions and must not delay an isolated browser run.
test.beforeEach(async ({ page }) => {
  await page.route('https://**', route => route.abort());
});

test('login leaves the public session reliably across repeated lazy route transitions', async ({ page }, testInfo) => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.goto('/members');
    // A public form establishes an anonymous CSRF session before admin login.
    // Reproduce that same cookie state without creating redundant applications.
    expect((await page.request.get('/api/v1/auth/csrf')).ok()).toBe(true);
    const dashboard = page.waitForResponse(response => response.url().endsWith('/api/v1/admin/dashboard') && response.status() === 200);
    await login(page);
    await dashboard;
    await expect(page.getByRole('heading', { name: 'Welcome, Browser Test Administrator.', exact: true })).toBeVisible();
    if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled();
  }
});

test('admin creates, edits and removes member and advisor profiles', async ({ page, request }, testInfo) => {
  await login(page);
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('navigation', { name: 'Admin navigation', exact: true }).getByRole('link', { name: 'Members', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/members$/);
    await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeVisible();
  }
  const memberName = unique('Admin CRUD Member', testInfo);
  let dialog = await createForm(page, 'members', 'member');
  await dialog.getByLabel('Full name', { exact: false }).fill(memberName);
  await dialog.getByLabel('Gender', { exact: false }).selectOption('female');
  await dialog.getByLabel('Department', { exact: false }).fill('Software Engineering');
  await dialog.getByLabel('Academic session', { exact: false }).fill('2023-24');
  await dialog.getByLabel('College', { exact: false }).fill('Test College');
  await dialog.getByLabel('Upazila', { exact: false }).fill('Raozan');
  await dialog.getByLabel('Email address', { exact: true }).fill(`admin-member-${testInfo.project.name}-${Date.now()}@example.test`);
  await saveForm(page, 'member');
  await expect(page.getByText(`${memberName} was created.`, { exact: true })).toBeVisible();
  let records = await publicList(request, 'members', memberName);
  expect(records).toHaveLength(1);
  expect(records[0].email).toBeUndefined();
  let row = await searchRow(page, memberName);
  await row.getByRole('button', { name: `Edit ${memberName}`, exact: true }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Department', { exact: false }).fill('Computer Science & Engineering');
  await dialog.getByRole('checkbox', { name: "Publish email address (with the person's consent)", exact: true }).check();
  await saveForm(page);
  records = await publicList(request, 'members', memberName);
  expect(records[0].department).toBe('Computer Science & Engineering');
  expect(records[0].email).toContain('@example.test');
  await deleteRow(page, memberName);
  expect(await publicList(request, 'members', memberName)).toHaveLength(0);

  const advisorName = unique('Admin CRUD Advisor', testInfo);
  dialog = await createForm(page, 'advisors', 'advisor');
  await dialog.getByLabel('Full name', { exact: false }).fill(advisorName);
  await dialog.getByLabel('Designation', { exact: false }).fill('Professor');
  await dialog.getByLabel('Department', { exact: true }).fill('Statistics');
  await dialog.getByLabel('Organization', { exact: true }).fill('SUST');
  await dialog.getByLabel('Biography', { exact: true }).fill('A test advisor profile created through the administration interface.');
  await saveForm(page, 'advisor');
  expect(await publicList(request, 'advisors', advisorName)).toHaveLength(1);
  row = await searchRow(page, advisorName);
  await row.getByRole('button', { name: `Edit ${advisorName}`, exact: true }).click();
  await page.getByRole('dialog').getByLabel('Designation', { exact: false }).fill('Associate Professor');
  await saveForm(page);
  expect((await publicList(request, 'advisors', advisorName))[0].designation).toBe('Associate Professor');
  await deleteRow(page, advisorName);
  expect(await publicList(request, 'advisors', advisorName)).toHaveLength(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2)).toBe(true);
});

test('admin manages sponsor and hero visibility using uploaded images', async ({ page, request }, testInfo) => {
  await login(page);
  const sponsorName = unique('Admin CRUD Sponsor', testInfo);
  let dialog = await createForm(page, 'sponsors', 'sponsor');
  await dialog.getByLabel('Representative name', { exact: false }).fill('Test Representative');
  await dialog.getByLabel('Company name', { exact: false }).fill(sponsorName);
  await dialog.getByLabel('Sponsor type', { exact: true }).fill('Community Partner');
  await dialog.getByLabel('Display order', { exact: true }).fill('2');
  await dialog.getByLabel('Upload company logo', { exact: true }).setInputFiles(await photo());
  await expect(dialog.getByLabel('Company logo', { exact: true })).toHaveValue(/\/uploads\//);
  await saveForm(page, 'sponsor');
  let records = await publicList(request, 'sponsors', sponsorName);
  expect(records).toHaveLength(1);
  for (const field of ['personName', 'personImage', 'email', 'position']) expect(records[0]).not.toHaveProperty(field);
  expect(records[0].companyLogo).toMatch(/\/uploads\//);
  expect((await request.get(records[0].companyLogo)).ok()).toBe(true);
  let row = await searchRow(page, sponsorName);
  await row.getByRole('button', { name: `Edit ${sponsorName}`, exact: true }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Sponsor type', { exact: true }).fill('Gold Sponsor');
  await dialog.getByRole('checkbox', { name: 'Active / visible on the public website', exact: true }).uncheck();
  await saveForm(page);
  expect(await publicList(request, 'sponsors', sponsorName)).toHaveLength(0);
  row = await searchRow(page, sponsorName);
  await expect(row.getByText('inactive', { exact: true })).toBeVisible();
  await deleteRow(page, sponsorName);

  const slideName = unique('Admin CRUD Slide', testInfo);
  dialog = await createForm(page, 'hero-slides', 'slide');
  await dialog.getByLabel('Slide title', { exact: false }).fill(slideName);
  await dialog.getByLabel('Location', { exact: true }).fill('Chattogram');
  await dialog.getByLabel('Display order', { exact: true }).fill('0');
  await dialog.getByLabel('Upload slide image', { exact: true }).setInputFiles(await photo());
  await expect(dialog.getByLabel('Slide image *', { exact: true })).toHaveValue(/\/uploads\//);
  await saveForm(page, 'slide');
  records = await publicList(request, 'hero-slides', slideName);
  expect(records).toHaveLength(1);
  row = await searchRow(page, slideName);
  await row.getByRole('button', { name: `Edit ${slideName}`, exact: true }).click();
  await page.getByRole('dialog').getByLabel('Location', { exact: true }).fill('SUST, Sylhet');
  await saveForm(page);
  expect((await publicList(request, 'hero-slides', slideName))[0].location).toBe('SUST, Sylhet');
  await deleteRow(page, slideName);
  expect(await publicList(request, 'hero-slides', slideName)).toHaveLength(0);
});

test('admin maintains committee assignments and switches the current committee', async ({ page, request }, testInfo) => {
  await login(page);
  const previousCurrent = (await (await request.get('/api/v1/committees/current')).json()).data;
  const number = (testInfo.project.name === 'mobile' ? 8000 : 7000) + (Date.now() % 1000);
  const suffix = number % 100 >= 11 && number % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[number % 10] || 'th');
  const committeeName = `${number}${suffix} Executive Committee`;
  const personName = unique('Committee Assignment', testInfo);
  let dialog = await createForm(page, 'committees', 'committee');
  await dialog.getByLabel('Committee number', { exact: false }).fill(String(number));
  await dialog.getByLabel('Tenure', { exact: false }).fill('2098-2099');
  await dialog.getByLabel('Start date', { exact: true }).fill('2098-01-01');
  await dialog.getByLabel('End date', { exact: true }).fill('2099-12-31');
  await saveForm(page, 'committee');
  let row = await searchRow(page, committeeName);
  await row.getByRole('link', { name: 'Members', exact: true }).click();
  await expect(page.getByRole('heading', { name: committeeName, exact: true })).toBeVisible();
  const committeeId = new URL(page.url()).pathname.split('/').at(-1);
  await page.getByRole('button', { name: '+ Add committee member', exact: true }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Full name', { exact: false }).fill(personName);
  await dialog.getByLabel('Gender', { exact: false }).selectOption('male');
  await dialog.getByLabel('Department', { exact: false }).fill('Statistics');
  await dialog.getByLabel('Academic session', { exact: false }).fill('2022-23');
  await dialog.getByLabel('Committee position', { exact: false }).fill('President');
  await dialog.getByRole('button', { name: 'Save assignment', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  let person = page.locator('article').filter({ has: page.getByRole('heading', { name: personName, exact: true }) });
  await expect(person).toBeVisible();
  await person.getByRole('button', { name: 'Edit assignment', exact: true }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Committee position', { exact: false }).fill('General Secretary');
  await dialog.getByRole('button', { name: 'Save assignment', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  person = page.locator('article').filter({ has: page.getByRole('heading', { name: personName, exact: true }) });
  await expect(person.getByText('General Secretary', { exact: true })).toBeVisible();
  const publicCommittee = (await (await request.get(`/api/v1/committees/${committeeId}`)).json()).data;
  expect(publicCommittee.members).toHaveLength(1);
  expect(publicCommittee.members[0].position).toBe('General Secretary');
  expect(publicCommittee.members[0].email).toBeUndefined();

  try {
    await page.goto('/admin/committees');
    row = await searchRow(page, committeeName);
    await row.getByRole('button', { name: 'Make current', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Make current', exact: true }).click();
    await expect(page.getByText(`${committeeName} is now the current committee.`, { exact: true })).toBeVisible();
    expect(idOf((await (await request.get('/api/v1/committees/current')).json()).data)).toBe(committeeId);
    await page.goto(`/admin/committees/${committeeId}`);
    person = page.locator('article').filter({ has: page.getByRole('heading', { name: personName, exact: true }) });
    await person.getByRole('button', { name: 'Remove', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Remove assignment', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'No committee members yet', exact: true })).toBeVisible();
  } finally {
    // Restore shared test fixture history even if an assertion fails after switching.
    if (previousCurrent) {
      const restore = await authenticatedPatch(page, `/admin/committees/${idOf(previousCurrent)}/make-current`, {});
      expect(restore.ok()).toBe(true);
    }
  }
  await page.goto('/admin/committees');
  await deleteRow(page, committeeName);
  expect((await request.get(`/api/v1/committees/${committeeId}`)).status()).toBe(404);
});
