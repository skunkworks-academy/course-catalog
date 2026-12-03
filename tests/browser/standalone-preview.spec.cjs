const {test, expect} = require('@playwright/test');

const localOrigin = 'http://127.0.0.1:4173';
const title = 'Website Infrastructure Essentials: DNS, Hosting and HTTP';
const previewUrl = 'https://www.skunkworksacademy.com/courses/website-hosting-investigation/';

test('discovers the standalone preview and opens its canonical document without enrolment claims', async ({context, page}) => {
  const navigationRequests = [];
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  // Keep the catalogue test local. The exact preview destination is a synthetic
  // document; www owns validation of the preserved course and its lessons.
  await context.route('**/*', async route => {
    const request = route.request();
    if (new URL(request.url()).origin === localOrigin) return route.continue();
    if (request.url() !== previewUrl) return route.abort('blockedbyclient');
    navigationRequests.push({navigation: request.isNavigationRequest(), resource: request.resourceType()});
    return route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!doctype html><html lang="en"><title>Synthetic standalone preview</title><h1>Standalone preview destination</h1></html>',
    });
  });

  await page.goto('/courses');
  const search = page.getByRole('searchbox', {name: 'Search the full catalogue'});
  const card = page.locator('article[data-course-id="WEB-INF-101"]');

  for (const query of ['WEB-INF-101', 'DNS', 'hosting', 'HTTP']) {
    await search.fill(query);
    await expect(card).toHaveCount(1);
    await expect(card).toBeVisible();
  }

  await search.fill('WEB-INF-101');
  await page.getByRole('combobox', {name: 'Delivery mode'}).selectOption('Self-Paced');
  await page.getByRole('combobox', {name: 'Level', exact: true}).selectOption('Beginner');
  await page.getByRole('combobox', {name: 'Course track'}).selectOption('Web Deployment');
  await expect(card).toBeVisible();
  await page.getByRole('combobox', {name: 'Level', exact: true}).selectOption('Advanced');
  await expect(card).toHaveCount(0);
  await page.getByRole('combobox', {name: 'Level', exact: true}).selectOption('Beginner');

  await expect(card.getByText('Public preview', {exact: true})).toBeVisible();
  await expect(card.getByRole('heading', {name: title, exact: true})).toBeVisible();
  await expect(card.getByText('Estimated 60–90 minutes', {exact: true})).toBeVisible();
  await expect(card).toContainText('Progress stays in this browser session.');
  await expect(card).toContainText('Learners are not authenticated');
  await expect(card).toContainText('evidence is not independently verified or synced to the learner portal');
  await expect(card.getByText('Published', {exact: true})).toHaveCount(0);
  await expect(card.getByRole('link', {name: /register|enrol|enquire/i})).toHaveCount(0);
  await expect(card.locator('a[href*="portal.skunkworksacademy.com"], a[href*="course-registration"]')).toHaveCount(0);

  const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(JSON.parse);
  const collection = schemas.find(schema => schema['@type'] === 'CollectionPage');
  const matchingItems = collection.mainEntity.itemListElement.filter(entry => entry.item.name === title);
  expect(matchingItems).toHaveLength(1);
  expect(matchingItems[0].item.url).toBe(previewUrl);

  const link = card.getByRole('link', {name: /^Open preview/});
  await expect(card.getByRole('link')).toHaveCount(1);
  await expect(link).toHaveText('Open preview');
  await expect(link).toHaveAttribute('href', previewUrl);
  await link.click();
  await expect(page).toHaveURL(previewUrl);
  await expect(page.getByRole('heading', {name: 'Standalone preview destination'})).toBeVisible();
  expect(navigationRequests).toEqual([{navigation: true, resource: 'document'}]);
  expect(pageErrors).toEqual([]);
});
