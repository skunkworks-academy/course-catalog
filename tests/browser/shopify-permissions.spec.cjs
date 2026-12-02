const {test, expect} = require('@playwright/test');
const {readFile} = require('node:fs/promises');

const origin = 'http://127.0.0.1:4173';
const coursePath = '/courses/shopify-user-permissions';
const accessUrl = 'https://portal.skunkworksacademy.com/api/course-access?courseId=SHP-UPA-101';
const storageKey = 'skw-ecr-SHP-UPA-101';
const legacyTask = 'Capstone executive summary and residual-risk statement';
const legacyFragments = ['module-7--capstone-secure-the-store-operating-model', 'capstone-scenario', 'deliverables'];
const tasks = [
  'Role-to-task and sensitive-permission matrix',
  'Configured custom role with documented dependencies',
  'Positive and negative access test record',
  'Joiner, mover, leaver and collaborator workflow',
  'Completed access review and remediation register',
  legacyTask,
];

// These are isolated client acceptance tests. No live identity, entitlement,
// learner record, provider request or production API response is used.
async function mockAccess(context, scenario) {
  const requests = [];
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin) return route.continue();
    if (url.href !== accessUrl) return route.abort('blockedbyclient');
    requests.push({method: request.method(), authorization: request.headers().authorization});
    if (scenario.wait) await scenario.wait;
    if (scenario.abort) return route.abort('failed');
    return route.fulfill({
      status: scenario.status ?? 200,
      contentType: 'application/json',
      headers: {'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', 'Cache-Control': 'no-store'},
      body: scenario.body ?? JSON.stringify(scenario.json ?? {allowed: true}),
    });
  });
  return requests;
}

function verifySyntheticRequests(requests) {
  expect(requests.length).toBeGreaterThan(0);
  for (const request of requests) expect(request).toEqual({method: 'GET', authorization: undefined});
}

async function readExport(page) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', {name: 'Export capability record'}).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('shp-upa-101-evidence-record.json');
  return JSON.parse(await readFile(await download.path(), 'utf8'));
}

test.beforeEach(async ({page}) => {
  page.on('pageerror', error => {
    page.__acceptanceErrors ??= [];
    page.__acceptanceErrors.push(error.message);
  });
});

test.afterEach(async ({page}) => {
  expect(page.__acceptanceErrors ?? []).toEqual([]);
});

const deniedCases = [
  ['missing sign-in', {status: 401}],
  ['forbidden access', {status: 403}],
  ['missing enrolment', {status: 404}],
  ['explicit denial', {json: {allowed: false}}],
  ['non-boolean permission', {json: {allowed: 'true'}}],
  ['unavailable service', {status: 503}],
  ['invalid JSON', {body: '{not-json'}],
  ['network failure', {abort: true}],
];

for (const [name, scenario] of deniedCases) {
  test(`keeps learning content locked for ${name}`, async ({context, page}) => {
    const requests = await mockAccess(context, scenario);
    await page.goto(`${coursePath}?source=acceptance#capstone-scenario`);
    await expect(page.getByRole('heading', {name: 'Shopify User Permissions — learner access required'})).toBeVisible();
    await expect(page.getByRole('heading', {name: /^Assessment [1-6] —/})).toHaveCount(0);
    await expect(page.locator('.evidenceRecord')).toHaveCount(0);
    await expect(page.getByRole('button', {name: 'Export capability record'})).toHaveCount(0);
    const signIn = new URL(await page.getByRole('link', {name: 'Sign in to continue'}).getAttribute('href'));
    const enrol = new URL(await page.getByRole('link', {name: 'Register or enrol'}).getAttribute('href'));
    expect(signIn.origin).toBe('https://portal.skunkworksacademy.com');
    expect(signIn.searchParams.get('returnUrl')).toBe(page.url());
    expect(enrol.searchParams.get('courseId')).toBe('SHP-UPA-101');
    expect(enrol.searchParams.get('returnUrl')).toBe(page.url());
    verifySyntheticRequests(requests);
  });
}

test('renders six independent assessments and the preserved rubric', async ({context, page}) => {
  const requests = await mockAccess(context, {});
  await page.goto(coursePath);
  const assessments = page.getByRole('heading', {name: /^Assessment [1-6] —/});
  await expect(assessments).toHaveCount(6);
  expect((await assessments.allTextContents()).map(text => text.replace(/\u200b/g, '').trim())).toEqual([
    'Assessment 1 — Least-privilege design (25%)',
    'Assessment 2 — Sensitive-access control (20%)',
    'Assessment 3 — Practical role verification (20%)',
    'Assessment 4 — Lifecycle governance (15%)',
    'Assessment 5 — Evidence quality (10%)',
    'Assessment 6 — Communication and residual risk (10%)',
  ]);
  expect(await page.locator('.theme-doc-markdown').innerText()).not.toMatch(/\bcapstone\b/i);
  for (const id of legacyFragments) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
  await expect(page.locator('label[for="SHP-UPA-101-url-5"]')).toHaveText('6. Executive summary and residual-risk statement');
  const widths = await page.evaluate(() => ({document: document.documentElement.scrollWidth, viewport: innerWidth}));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport + 1);
  verifySyntheticRequests(requests);
});

test('honours a historical deep link after delayed access approval', async ({context, page}) => {
  let release;
  const wait = new Promise(resolve => { release = resolve; });
  await mockAccess(context, {wait});
  await page.goto(`${coursePath}#capstone-scenario`, {waitUntil: 'domcontentloaded'});
  await expect(page.locator('.accessGate')).toBeVisible();
  await expect(page.getByRole('heading', {name: 'Module 7 — Independent competency assessments'})).toHaveCount(0);
  release();
  const heading = page.getByRole('heading', {name: 'Module 7 — Independent competency assessments'});
  await expect(heading).toBeVisible();
  await expect.poll(() => heading.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    return bounds.top >= 0 && bounds.top < innerHeight;
  })).toBe(true);
  for (const id of legacyFragments.filter(value => value !== 'capstone-scenario')) {
    await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
    await expect.poll(() => heading.evaluate(element => element.getBoundingClientRect().top >= innerHeight)).toBe(true);
    await page.evaluate(fragment => {
      window.location.hash = fragment;
    }, id);
    await expect.poll(() => heading.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      return bounds.top >= 0 && bounds.top < innerHeight;
    })).toBe(true);
  }
});

test('preserves historical evidence through restore, save and export', async ({context, page}) => {
  await mockAccess(context, {});
  const record = {
    candidateName: 'Synthetic acceptance learner',
    candidateEmail: 'learner@example.invalid',
    entries: tasks.map((task, index) => ({task, evidenceUrl: `https://example.invalid/evidence/${index}`, notes: `Synthetic note ${index}`, completed: index === 5})),
  };
  await context.addInitScript(({key, value}) => localStorage.setItem(key, JSON.stringify(value)), {key: storageKey, value: record});
  await page.goto(coursePath);
  await expect(page.locator('#SHP-UPA-101-candidate-name')).toHaveValue(record.candidateName);
  await expect(page.locator('#SHP-UPA-101-candidate-email')).toHaveValue(record.candidateEmail);
  await expect(page.locator('#SHP-UPA-101-url-5')).toHaveValue(record.entries[5].evidenceUrl);
  await expect(page.locator('#SHP-UPA-101-notes-5')).toHaveValue(record.entries[5].notes);
  await expect(page.getByRole('checkbox').last()).toBeChecked();
  await page.locator('#SHP-UPA-101-notes-5').fill('Updated synthetic note');
  await page.getByRole('button', {name: 'Save in this browser'}).click();
  await expect(page.locator('.evidenceRecord [role="status"]')).toContainText('Saved locally');
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
  const exported = await readExport(page);
  const expectedEntries = record.entries.map((entry, index) => index === 5 ? {...entry, notes: 'Updated synthetic note'} : entry);
  for (const result of [saved, exported]) {
    expect(result.courseId).toBe('SHP-UPA-101');
    expect(result.candidateName).toBe(record.candidateName);
    expect(result.candidateEmail).toBe(record.candidateEmail);
    expect(result.entries).toEqual(expectedEntries);
    expect(result.completion).toEqual({completedTasks: 1, totalTasks: 6});
  }
});

test('keeps evidence export usable when browser storage rejects a save', async ({context, page}) => {
  await mockAccess(context, {});
  await context.addInitScript(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(name, value) {
      if (name === key) throw new DOMException('Synthetic storage quota failure', 'QuotaExceededError');
      return original.call(this, name, value);
    };
  }, storageKey);
  await page.goto(coursePath);
  await page.locator('#SHP-UPA-101-notes-5').fill('Synthetic unsaved work');
  await page.getByRole('button', {name: 'Save in this browser'}).click();
  await expect(page.locator('.evidenceRecord [role="status"]')).toContainText('This browser could not save your record.');
  await expect(page.locator('#SHP-UPA-101-notes-5')).toHaveValue('Synthetic unsaved work');
  const exported = await readExport(page);
  expect(exported.entries[5].notes).toBe('Synthetic unsaved work');
  expect(exported.entries[5].task).toBe(legacyTask);
});

test('scores knowledge checks and clears stale feedback when answers change', async ({context, page}) => {
  await mockAccess(context, {});
  await page.goto(coursePath);
  const score = page.getByRole('button', {name: 'Score assessment'});
  await expect(score).toBeDisabled();
  const questions = page.locator('.knowledgeCheck fieldset');
  await expect(questions).toHaveCount(5);
  for (let index = 0; index < 5; index++) await questions.nth(index).getByRole('radio').first().check();
  await score.click();
  await expect(page.locator('.scoreBanner')).toContainText('0% — Not yet competent');
  const answers = [1, 2, 2, 1, 1];
  for (const [index, answer] of answers.entries()) await questions.nth(index).getByRole('radio').nth(answer).check();
  await expect(page.locator('.scoreBanner')).toHaveCount(0);
  await score.click();
  await expect(page.locator('.scoreBanner')).toContainText('100% — Pass');
  await questions.first().getByRole('radio').first().check();
  await expect(page.locator('.scoreBanner')).toHaveCount(0);
});
