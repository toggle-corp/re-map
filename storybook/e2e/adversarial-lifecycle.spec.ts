import type { Page } from '@playwright/test';
import {
    test,
    expect,
    clickAt,
    dolpa,
    events,
    moveTo,
    mustang,
    openStory,
    pointOf,
    readStatus,
    waitForMapIdle,
} from './fixtures';

const twoMapsStory = 'adversarial-two-maps--default';

async function waitForMap(page: Page, name: string) {
    await expect.poll(
        () => page.evaluate((key) => !!window.reMaps?.[key]?.loaded(), name),
    ).toBe(true);
}

// Page coordinates of a lng/lat on the given map of the Two Maps story
async function pointOnMap(page: Page, name: string, lngLat: [number, number]) {
    const box = await page.evaluate((key) => {
        const rect = window.reMaps![key].getCanvas().getBoundingClientRect();
        return { x: rect.x, y: rect.y };
    }, name);
    const point = await page.evaluate(
        ([key, lng, lat]) => {
            const { x, y } = window.reMaps![key as string].project([lng as number, lat as number]);
            return { x, y };
        },
        [name, ...lngLat],
    );
    return { x: box.x + point.x, y: box.y + point.y };
}

test('two maps on one page keep their interactions apart', async ({ page }) => {
    await page.goto(`/iframe.html?id=${twoMapsStory}&viewMode=story`);
    await waitForMap(page, 'a');
    await waitForMap(page, 'b');

    const a = await pointOnMap(page, 'a', dolpa);
    await page.mouse.click(a.x, a.y);
    await expect(events(page)).toHaveText('a enter: Dolpa\na click: Dolpa');

    const b = await pointOnMap(page, 'b', mustang);
    await page.mouse.click(b.x, b.y);
    await expect(events(page)).toHaveText(
        'a enter: Dolpa\na click: Dolpa\nb enter: Mustang\nb click: Mustang',
    );
});

test('unmounting one of two maps keeps the other working', async ({ page }) => {
    await page.goto(`/iframe.html?id=${twoMapsStory}&viewMode=story`);
    await waitForMap(page, 'a');
    await waitForMap(page, 'b');

    await page.getByRole('button', { name: 'Toggle first map' }).click();
    await expect(page.locator('.mapboxgl-canvas')).toHaveCount(1);

    const b = await pointOnMap(page, 'b', dolpa);
    await page.mouse.click(b.x, b.y);
    await expect(events(page)).toHaveText('b enter: Dolpa\nb click: Dolpa');

    await page.getByRole('button', { name: 'Toggle first map' }).click();
    await waitForMap(page, 'a');
    const a = await pointOnMap(page, 'a', mustang);
    await page.mouse.click(a.x, a.y);
    await expect(events(page)).toHaveText(
        'b enter: Dolpa\nb click: Dolpa\na enter: Mustang\na click: Mustang',
    );
});

const unmountStory = 'adversarial-map-unmount--default';

async function waitForReady(page: Page) {
    await expect(page.getByTestId('map-status')).toHaveAttribute('data-ready', 'true');
    await waitForMapIdle(page);
}

test('unmounting the map with an open popup, an image and feature state', async ({ page }) => {
    await openStory(page, unmountStory);
    await expect(events(page)).toHaveText('loaded: pin-url');

    await clickAt(page, dolpa);
    await expect(page.locator('.mapboxgl-popup')).toHaveText(/Dolpa/);
    await moveTo(page, mustang);

    await page.getByRole('button', { name: 'Toggle map' }).click();
    await expect(page.locator('.mapboxgl-canvas')).toHaveCount(0);
    await expect(page.locator('.mapboxgl-popup')).toHaveCount(0);
    await page.waitForTimeout(500);

    await page.getByRole('button', { name: 'Toggle map' }).click();
    await waitForReady(page);
    await clickAt(page, mustang);
    await expect(page.locator('.mapboxgl-popup')).toHaveText(/Mustang/);
    await expect(events(page)).toContainText('loaded: pin-url\nclick: Mustang');
});

// Known bug: map.remove() closes the popup, which calls onHide although the user did not close it
test.fail('unmounting the map does not call the popup onHide', async ({ page }) => {
    await openStory(page, unmountStory);
    await clickAt(page, dolpa);
    await expect(page.locator('.mapboxgl-popup')).toHaveText(/Dolpa/);

    await page.getByRole('button', { name: 'Toggle map' }).click();
    await expect(page.locator('.mapboxgl-canvas')).toHaveCount(0);
    await page.waitForTimeout(300);
    await expect(events(page)).toHaveText('loaded: pin-url\nclick: Dolpa');
});

test('a map unmounted before its style loads', async ({ page }) => {
    await openStory(page, unmountStory);

    await page.getByRole('button', { name: 'Toggle map' }).click();
    await expect(page.locator('.mapboxgl-canvas')).toHaveCount(0);
    for (let i = 0; i < 3; i += 1) {
        await page.getByRole('button', { name: 'Flash map' }).click();
    }
    await page.waitForTimeout(1000);
    await expect(page.locator('.mapboxgl-canvas')).toHaveCount(0);

    await page.getByRole('button', { name: 'Toggle map' }).click();
    await waitForReady(page);
    await clickAt(page, dolpa);
    await expect(page.locator('.mapboxgl-popup')).toHaveText(/Dolpa/);
});

test('remounting the map in quick succession leaves one working map', async ({ page }) => {
    await openStory(page, unmountStory);

    const remount = page.getByRole('button', { name: 'Remount' });
    await remount.click();
    await remount.click();
    await remount.click();
    await expect(page.locator('.mapboxgl-canvas')).toHaveCount(1);
    await waitForReady(page);

    await clickAt(page, dolpa);
    await expect(page.locator('.mapboxgl-popup')).toHaveText(/Dolpa/);
    await expect(page.locator('.mapboxgl-popup')).toHaveCount(1);
});

const boundsStory = 'adversarial-map-bounds-edge-cases--default';

// Whether the visible bounds [west, south, east, north] contain Nepal
function containsNepal([west, south, east, north]: number[]) {
    return west <= 80.09 && south <= 26.4 && east >= 88.17 && north >= 30.42;
}

// Waits until the camera stops moving and returns its zoom
async function settledZoom(page: Page) {
    let last: number | undefined;
    await expect.poll(async () => {
        const moving = await page.evaluate(() => window.reMap!.isMoving());
        const { zoom } = await readStatus(page);
        const settled = !moving && zoom === last;
        last = zoom;
        return settled;
    }, { intervals: [400] }).toBe(true);
    return last as number;
}

test('changing MapBounds mid flight ends at the last bounds', async ({ page }) => {
    await openStory(page, boundsStory);
    const nepalZoom = await settledZoom(page);
    expect(containsNepal((await readStatus(page)).bounds)).toBe(true);

    await page.getByRole('button', { name: 'Kathmandu then Nepal' }).click();
    await page.waitForTimeout(300);
    expect(await settledZoom(page)).toBe(nepalZoom);
    expect(containsNepal((await readStatus(page)).bounds)).toBe(true);
});

test('resizing the container fits MapBounds again', async ({ page }) => {
    await openStory(page, boundsStory);
    const wideZoom = await settledZoom(page);

    await page.getByRole('button', { name: 'Toggle narrow' }).click();
    await expect(page.locator('.mapboxgl-canvas')).toHaveCSS('width', '400px');
    await page.waitForTimeout(500);
    const narrowZoom = await settledZoom(page);
    expect(narrowZoom).toBeLessThan(wideZoom);
    expect(containsNepal((await readStatus(page)).bounds)).toBe(true);

    await page.getByRole('button', { name: 'Toggle narrow' }).click();
    await page.waitForTimeout(500);
    expect(await settledZoom(page)).toBe(wideZoom);
});

test('a map created in a hidden container fits MapBounds once shown', async ({ page }) => {
    await page.goto('/iframe.html?id=adversarial-map-bounds-edge-cases--hidden-container&viewMode=story');
    await page.waitForTimeout(500);

    await page.getByRole('button', { name: 'Show' }).click();
    await expect.poll(() => page.locator('.mapboxgl-canvas').boundingBox())
        .toMatchObject({ width: 800, height: 500 });
    await waitForMapIdle(page);
    // Fitting Nepal into the 400x300 fallback size gives a zoom near 5
    expect(await settledZoom(page)).toBeGreaterThan(6);
    expect(containsNepal((await readStatus(page)).bounds)).toBe(true);
});

test('the world at a low zoom is a flat mercator map, as with mapbox-gl v1', async ({ page }) => {
    await openStory(page, 'adversarial-world-view--default');

    const { projection, zoom, width } = await readStatus(page);
    expect(projection).toBe('mercator');
    expect(zoom).toBe(1.5);
    // 800px at zoom 1.5 spans 800 / (512 * 2^1.5) of 360 degrees
    expect(width).toBeCloseTo((800 / (512 * 2 ** 1.5)) * 360, 1);

    // 40 degrees of longitude is as wide at the equator as at 52.5N
    const a = await pointOf(page, [0, 0]);
    const b = await pointOf(page, [40, 0]);
    const c = await pointOf(page, [0, 52.5]);
    const d = await pointOf(page, [40, 52.5]);
    expect(b.x - a.x).toBeCloseTo((40 / 360) * 512 * 2 ** 1.5, 0);
    expect(d.x - c.x).toBeCloseTo(b.x - a.x, 0);

    await clickAt(page, [-45, 5]);
    await clickAt(page, [25, 5]);
    await clickAt(page, [85, 32.5]);
    await clickAt(page, [20, 52.5]);
    await expect(events(page)).toHaveText('click: west\nclick: middle\nclick: east\nclick: north');
});

test('cluster markers and unclustered points add up to all points', async ({ page }) => {
    await openStory(page, 'adversarial-cluster-markers--default');

    await expect.poll(async () => {
        const { markers, clustered, unclustered } = await readStatus(page);
        return markers > 0 && clustered + unclustered === 17;
    }).toBe(true);

    // Markers are rebuilt after zooming in and out
    await page.evaluate(() => window.reMap!.jumpTo({ center: [85.32, 27.72], zoom: 12 }));
    await page.evaluate(() => window.reMap!.jumpTo({ center: [84.0, 28.2], zoom: 4 }));
    await waitForMapIdle(page);
    await expect.poll(async () => {
        const { markers, clustered, unclustered } = await readStatus(page);
        return markers > 0 && clustered + unclustered === 17;
    }).toBe(true);
});
