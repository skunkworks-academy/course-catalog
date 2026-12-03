const {test, expect} = require('@playwright/test');
const {readFile} = require('node:fs/promises');

const origin = 'http://127.0.0.1:4173';
const schema = 'skunkworks-academy/evidence-of-capability-record/v1';
const permissions = {
  id: 'SHP-UPA-101',
  path: '/courses/shopify-user-permissions',
  tasks: [
    'Role-to-task and sensitive-permission matrix',
    'Configured custom role with documented dependencies',
    'Positive and negative access test record',
    'Joiner, mover, leaver and collaborator workflow',
    'Completed access review and remediation register',
    'Capstone executive summary and residual-risk statement',
  ],
};
const operations = {
  id: 'SHP-OPS-201',
  path: '/courses/shopify/store-operations',
  tasks: [
    'End-to-end commerce workflow and control map',
    'Validated product-page approval checklist',
    'Collection, navigation and zero-result search test record',
    'Order-exception register and redacted support communication',
    'Conversion hypothesis, change record and rollback plan',
    'Weekly dashboard definition and store-readiness recommendation',
  ],
};
const storageKey = `skw-ecr-${permissions.id}`;

function recordFor(course, versioned = true) {
  return {
    ...(versioned ? {schema, courseId: course.id} : {}),
    candidateName: `Synthetic ${course.id} learner`,
    candidateEmail: 'learner@example.invalid',
    entries: course.tasks.map((task, index) => ({
      task,
      evidenceUrl: `https://example.invalid/${course.id}/${index}`,
      notes: `Synthetic ${course.id} note ${index}`,
      completed: index === 5,
    })),
  };
}

async function isolate(context, records = {}) {
  // Only local build assets and two exact synthetic access responses are allowed.
  const accessUrls = [permissions, operations].map(course => `https://portal.skunkworksacademy.com/api/course-access?courseId=${course.id}`);
  await context.route('**/*', async route => {
    const request = route.request();
    if (new URL(request.url()).origin === origin) return route.continue();
    if (!accessUrls.includes(request.url())) return route.abort('blockedbyclient');
    expect(request.method()).toBe('GET');
    expect(request.headers().authorization).toBeUndefined();
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: {'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', 'Cache-Control': 'no-store'},
      body: JSON.stringify({allowed: true}),
    });
  });
  await context.addInitScript(saved => {
    for (const [key, raw] of Object.entries(saved)) {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    }
  }, records);
}

async function download(page, buttonName, filename) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', {name: buttonName, exact: true}).click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe(filename);
  return readFile(await file.path());
}

async function exportedRecord(page, course = permissions) {
  const bytes = await download(page, 'Export capability record', `${course.id.toLowerCase()}-evidence-record.json`);
  return JSON.parse(bytes.toString('utf8'));
}

test.beforeEach(async ({page}) => {
  page.__restoreErrors = [];
  page.on('pageerror', error => page.__restoreErrors.push(error.message));
});

test.afterEach(async ({page}) => {
  expect(page.__restoreErrors).toEqual([]);
});

const rejectedRecords = [
  ['invalid JSON with original whitespace and Unicode', () => '  { broken: "café • evidence" }\r\n'],
  ['an empty stored string', () => ''],
  ['a null root', () => 'null'],
  ['an array root', () => '[]'],
  ['null entries', value => ({...value, entries: Array(6).fill(null)})],
  ['a different course with matching task count', value => ({...value, courseId: operations.id})],
  ['an unsupported schema version', value => ({...value, schema: schema.replace('/v1', '/v2')})],
  ['partial version metadata', value => { delete value.schema; return value; }],
  ['duplicate task identifiers', value => { value.entries[5] = {...value.entries[0]}; return value; }],
  ['an unknown task identifier', value => { value.entries[5].task = 'Unrecognised assessment'; return value; }],
  ['a missing task', value => ({...value, entries: value.entries.slice(0, 5)})],
  ['a non-boolean completion', value => { value.entries[5].completed = 'false'; return value; }],
  ['non-string evidence', value => { value.entries[0].evidenceUrl = {url: 'https://example.invalid'}; return value; }],
  ['non-string notes', value => { value.entries[0].notes = ['Synthetic note']; return value; }],
  ['non-string candidate details', value => ({...value, candidateName: {name: 'Synthetic'}})],
];

for (const [name, alter] of rejectedRecords) {
  test(`protects and exports the original for ${name}`, async ({context, page}) => {
    const altered = alter(recordFor(permissions));
    const raw = typeof altered === 'string' ? altered : JSON.stringify(altered);
    await isolate(context, {[storageKey]: raw});
    await page.goto(permissions.path);
    await expect(page.locator('.evidenceRecord [role="status"]')).toContainText('could not be restored safely');
    await expect(page.getByRole('button', {name: 'Save in this browser', exact: true})).toBeDisabled();
    await expect(page.locator(`#${permissions.id}-candidate-name`)).toHaveValue('');
    await expect(page.locator('.evidenceRecord textarea')).toHaveCount(6);
    for (let index = 0; index < 6; index++) {
      await expect(page.locator(`#${permissions.id}-notes-${index}`)).toHaveValue('');
      await expect(page.locator(`#${permissions.id}-url-${index}`)).toHaveValue('');
      await expect(page.locator('.evidenceRecord input[type="checkbox"]').nth(index)).not.toBeChecked();
    }
    const bytes = await download(page, 'Download original saved data', 'shp-upa-101-saved-data-recovery.txt');
    expect(bytes.equals(Buffer.from(raw, 'utf8'))).toBe(true);
    expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe(raw);
    await expect(page.getByRole('button', {name: 'Save in this browser', exact: true})).toBeDisabled();
    await expect(page.locator('label[for="SHP-UPA-101-url-5"]')).toHaveText('6. Executive summary and residual-risk statement');
  });
}

for (const versioned of [false, true]) {
  test(`restores ${versioned ? 'v1' : 'metadata-free'} records by stable task identity`, async ({context, page}) => {
    const original = recordFor(permissions, versioned);
    const reversed = {...original, entries: [...original.entries].reverse()};
    const raw = JSON.stringify(reversed);
    await isolate(context, {[storageKey]: raw});
    await page.goto(permissions.path);
    await expect(page.locator('.evidenceRecord [role="status"]')).toContainText('Saved record restored');
    for (const [index, entry] of original.entries.entries()) {
      await expect(page.locator(`#${permissions.id}-url-${index}`)).toHaveValue(entry.evidenceUrl);
      await expect(page.locator(`#${permissions.id}-notes-${index}`)).toHaveValue(entry.notes);
    }
    const exported = await exportedRecord(page);
    expect(exported.entries).toEqual(original.entries);
    expect(exported.completion).toEqual({completedTasks: 1, totalTasks: 6});
    expect(exported.schema).toBe(schema);
    expect(exported.courseId).toBe(permissions.id);
    expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe(raw);
    await page.getByRole('button', {name: 'Save in this browser', exact: true}).click();
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).entries, storageKey)).toEqual(original.entries);
  });
}

test('only replaces rejected saved data after the explicit replacement action', async ({context, page}) => {
  const raw = '{ preserved original with unfinished syntax';
  await isolate(context, {[storageKey]: raw});
  await page.goto(permissions.path);
  await expect(page.getByRole('button', {name: 'Save in this browser', exact: true})).toBeDisabled();
  await page.locator('#SHP-UPA-101-candidate-name').fill('Synthetic replacement learner');
  await page.locator('#SHP-UPA-101-notes-5').fill('New synthetic work');
  const current = await exportedRecord(page);
  expect(current.entries[5].notes).toBe('New synthetic work');
  expect(current.entries[5].task).toBe(permissions.tasks[5]);
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe(raw);
  await page.getByRole('button', {name: 'Replace saved data with this record', exact: true}).click();
  await expect(page.locator('.evidenceRecord [role="status"]')).toContainText('Saved locally');
  await expect(page.getByRole('button', {name: 'Save in this browser', exact: true})).toBeEnabled();
  await expect(page.getByRole('button', {name: 'Download original saved data', exact: true})).toHaveCount(0);
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
  expect(saved.candidateName).toBe('Synthetic replacement learner');
  expect(saved.entries[5].notes).toBe('New synthetic work');
  await page.reload();
  await expect(page.locator('#SHP-UPA-101-notes-5')).toHaveValue('New synthetic work');
});

test('does not replace a rejected source that changed while the form was open', async ({context, page}) => {
  await isolate(context, {[storageKey]: '{ first rejected original'});
  await page.goto(permissions.path);
  await expect(page.getByRole('button', {name: 'Save in this browser', exact: true})).toBeDisabled();
  const latest = JSON.stringify(recordFor(permissions));
  await page.evaluate(({key, raw}) => localStorage.setItem(key, raw), {key: storageKey, raw: latest});
  await page.getByRole('button', {name: 'Replace saved data with this record', exact: true}).click();
  await expect(page.locator('.evidenceRecord [role="status"]')).toContainText('saved data changed');
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe(latest);
  const bytes = await download(page, 'Download original saved data', 'shp-upa-101-saved-data-recovery.txt');
  expect(bytes.equals(Buffer.from(latest, 'utf8'))).toBe(true);
});

test('preserves recovery data when the browser cannot create a download', async ({context, page}) => {
  const raw = '{ synthetic rejected data';
  await isolate(context, {[storageKey]: raw});
  await page.goto(permissions.path);
  await expect(page.getByRole('button', {name: 'Save in this browser', exact: true})).toBeDisabled();
  await page.evaluate(() => {
    URL.createObjectURL = () => { throw new Error('Synthetic download failure'); };
  });
  await page.getByRole('button', {name: 'Download original saved data', exact: true}).click();
  await expect(page.locator('.evidenceRecord [role="status"]')).toContainText('could not be downloaded');
  await expect(page.getByRole('button', {name: 'Save in this browser', exact: true})).toBeDisabled();
  await expect(page.getByRole('button', {name: 'Download original saved data', exact: true})).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe(raw);
  await page.locator('#SHP-UPA-101-notes-0').fill('Synthetic work remains on this page');
  await page.getByRole('button', {name: 'Export capability record', exact: true}).click();
  await expect(page.locator('.evidenceRecord [role="status"]')).toContainText('could not export');
  await expect(page.locator('#SHP-UPA-101-notes-0')).toHaveValue('Synthetic work remains on this page');
});

test('preserves both the original and new entries when replacement storage fails', async ({context, page}) => {
  const raw = '{ original rejected data before a quota failure';
  await isolate(context, {[storageKey]: raw});
  await page.goto(permissions.path);
  await expect(page.getByRole('button', {name: 'Save in this browser', exact: true})).toBeDisabled();
  await page.locator('#SHP-UPA-101-notes-0').fill('Synthetic replacement work');
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(name, value) {
      if (name === key) throw new DOMException('Synthetic quota restriction', 'QuotaExceededError');
      return original.call(this, name, value);
    };
  }, storageKey);
  await page.getByRole('button', {name: 'Replace saved data with this record', exact: true}).click();
  await expect(page.locator('.evidenceRecord [role="status"]')).toContainText('could not save your record');
  await expect(page.getByRole('button', {name: 'Save in this browser', exact: true})).toBeDisabled();
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe(raw);
  const bytes = await download(page, 'Download original saved data', 'shp-upa-101-saved-data-recovery.txt');
  expect(bytes.equals(Buffer.from(raw, 'utf8'))).toBe(true);
  expect((await exportedRecord(page)).entries[0].notes).toBe('Synthetic replacement work');
});

test('protects unreadable storage while keeping new evidence export usable', async ({context, page}) => {
  await isolate(context);
  const raw = JSON.stringify(recordFor(permissions));
  await context.addInitScript(({key, raw}) => {
    localStorage.setItem(key, raw);
    const original = Storage.prototype.getItem;
    window.__readProtectedEvidence = () => original.call(localStorage, key);
    Storage.prototype.getItem = function(name) {
      if (name === key) throw new DOMException('Synthetic read restriction', 'SecurityError');
      return original.call(this, name);
    };
  }, {key: storageKey, raw});
  await page.goto(permissions.path);
  await expect(page.locator('.evidenceRecord [role="status"]')).toContainText('could not read your saved data');
  await expect(page.getByRole('button', {name: 'Save in this browser', exact: true})).toBeDisabled();
  await expect(page.getByRole('button', {name: 'Download original saved data', exact: true})).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Replace saved data with this record', exact: true})).toHaveCount(0);
  await page.locator('#SHP-UPA-101-notes-0').fill('Synthetic work despite blocked storage');
  expect((await exportedRecord(page)).entries[0].notes).toBe('Synthetic work despite blocked storage');
  expect(await page.evaluate(() => window.__readProtectedEvidence())).toBe(raw);
});

test('keeps permissions and store-operations evidence in separate course records', async ({context, page}) => {
  const permissionsRecord = recordFor(permissions);
  const operationsRecord = recordFor(operations);
  const operationsKey = `skw-ecr-${operations.id}`;
  await isolate(context, {[storageKey]: JSON.stringify(permissionsRecord), [operationsKey]: JSON.stringify(operationsRecord)});
  await page.goto(permissions.path);
  await expect(page.locator('#SHP-UPA-101-candidate-name')).toHaveValue(permissionsRecord.candidateName);
  await page.locator('#SHP-UPA-101-notes-0').fill('Updated synthetic permissions note');
  await page.getByRole('button', {name: 'Save in this browser', exact: true}).click();
  await page.goto(operations.path);
  await expect(page.locator('#SHP-OPS-201-candidate-name')).toHaveValue(operationsRecord.candidateName);
  await expect(page.locator('#SHP-OPS-201-notes-0')).toHaveValue(operationsRecord.entries[0].notes);
  await page.locator('#SHP-OPS-201-notes-1').fill('Updated synthetic operations note');
  await page.getByRole('button', {name: 'Save in this browser', exact: true}).click();
  const exported = await exportedRecord(page, operations);
  expect(exported.courseId).toBe(operations.id);
  expect(exported.entries.map(entry => entry.task)).toEqual(operations.tasks);
  await page.goto(permissions.path);
  await expect(page.locator('#SHP-UPA-101-notes-0')).toHaveValue('Updated synthetic permissions note');
  await expect(page.locator('#SHP-UPA-101-notes-1')).toHaveValue(permissionsRecord.entries[1].notes);
  const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), operationsKey);
  expect(stored.entries[1].notes).toBe('Updated synthetic operations note');
  expect(stored.courseId).toBe(operations.id);
});
