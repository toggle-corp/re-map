import {
    test,
    expect,
    events,
    openStory,
    readStatus,
} from './fixtures';

test('map renders, loads and shows its controls', async ({ page }) => {
    await openStory(page, 'basic-simple-map--default');

    await expect.poll(() => readStatus(page)).toEqual({ loaded: true, style: 'Light' });
    const canvas = page.locator('.mapboxgl-canvas');
    await expect(canvas).toBeVisible();
    expect(await canvas.boundingBox()).toMatchObject({ width: 800, height: 500 });
    await expect(page.locator('.mapboxgl-ctrl-zoom-in')).toBeVisible();
    await expect(page.locator('.mapboxgl-ctrl-scale')).toBeVisible();
});

test('MapBounds fits the map to the given bounds', async ({ page }) => {
    await openStory(page, 'basic-fit-bounds--default');

    // Bounds are [west, south, east, north]
    await expect.poll(async () => {
        const [west, south, east, north] = (await readStatus(page)).bounds;
        return west <= 80.09 && south <= 26.4 && east >= 88.17 && north >= 30.42;
    }).toBe(true);
    const { zoom: nepalZoom } = await readStatus(page);

    await page.getByRole('button', { name: 'Kathmandu valley' }).click();
    await expect.poll(async () => {
        const [west, south, east, north] = (await readStatus(page)).bounds;
        return west >= 85 && south >= 27.4 && east <= 85.75 && north <= 28;
    }).toBe(true);
    expect((await readStatus(page)).zoom).toBeGreaterThan(nepalZoom + 2);

    await page.getByRole('button', { name: 'Nepal' }).click();
    await expect.poll(async () => (await readStatus(page)).zoom).toBe(nepalZoom);
});

test('MapCenter flies to the given center', async ({ page }) => {
    await openStory(page, 'basic-fly-to-location--default');

    await expect.poll(() => readStatus(page)).toEqual({ center: [85.32, 27.72], zoom: 6 });

    await page.getByRole('button', { name: 'Pokhara' }).click();
    await expect.poll(() => readStatus(page)).toEqual({ center: [83.99, 28.21], zoom: 6 });
});

test('MapSource adds a GeoJSON source with fill and line layers', async ({ page }) => {
    await openStory(page, 'source-geojson-source--default');

    await expect.poll(() => readStatus(page)).toEqual({
        layers: ['region›fill', 'region›line'],
        sourceType: 'geojson',
        features: 77,
    });
});

test('MapLayer renders a circle layer', async ({ page }) => {
    await openStory(page, 'type-bubble-map--default');

    await expect.poll(() => readStatus(page)).toEqual({
        layers: ['points›circle'],
        rendered: 17,
    });
});

test('MapState sets and updates feature state', async ({ page }) => {
    await openStory(page, 'type-choropleth-map--default');

    await expect.poll(async () => (await readStatus(page)).count).toBe(77);
    expect((await readStatus(page)).weights).toMatchObject({ 1: 37, 2: 74, 77: 21 });

    await page.getByRole('button', { name: 'Update values' }).click();
    await expect.poll(async () => (await readStatus(page)).count).toBe(40);
    const { weights } = await readStatus(page);
    expect(weights).toMatchObject({ 1: 63, 2: 26, 40: 34 });
    expect(weights[41]).toBeUndefined();
    expect(weights[77]).toBeUndefined();
});

// Known bug: MapOrder orders once after a timeout, so layers mounted later stay unordered
test.fixme('MapOrder applies the initial ordering', async ({ page }) => {
    await openStory(page, 'basic-layer-order--default');

    await expect.poll(async () => (await readStatus(page)).layers)
        .toEqual(['points›circle', 'region›fill', 'region›line']);
});

test('MapOrder reorders layers bottom to top when ordering changes', async ({ page }) => {
    await openStory(page, 'basic-layer-order--default');

    await page.getByRole('button', { name: 'Points above' }).click();
    await expect.poll(async () => (await readStatus(page)).layers)
        .toEqual(['region›line', 'region›fill', 'points›circle']);

    await page.getByRole('button', { name: 'Points below' }).click();
    await expect.poll(async () => (await readStatus(page)).layers)
        .toEqual(['points›circle', 'region›fill', 'region›line']);
});

test('MapImage adds url and inline images usable by a symbol layer', async ({ page }) => {
    await openStory(page, 'basic-map-image--default');

    await expect(events(page)).toContainText('loaded: pin-url');
    await expect(events(page)).toContainText('loaded: pin-inline');
    await expect.poll(() => readStatus(page)).toEqual({
        images: { 'pin-url': true, 'pin-inline': true },
        rendered: 17,
    });
});
