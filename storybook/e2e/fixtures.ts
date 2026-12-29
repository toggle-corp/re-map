import { test as base, expect, type Page } from '@playwright/test';

export { expect };

type LngLat = [number, number];

// Interior points of districts in nepal.geo.json, far from their borders
export const dolpa: LngLat = [83.032, 29.202];
export const mustang: LngLat = [83.942, 29.067];
// South of the Nepal border, inside the map but outside every district
export const outside: LngLat = [81.0, 26.6];

export const test = base.extend<{ pageErrors: string[] }>({
    pageErrors: [
        async ({ page, baseURL }, use) => {
            const errors: string[] = [];
            page.on('pageerror', (error) => errors.push(error.message));
            // Keep the run offline, mapbox-gl may try to reach its API
            await page.route('**/*', (route) => (
                route.request().url().startsWith(baseURL ?? '')
                    ? route.continue()
                    : route.abort()
            ));
            await use(errors);
            expect(errors, 'uncaught errors on the page').toEqual([]);
        },
        { auto: true },
    ],
});

export async function waitForMapIdle(page: Page) {
    await expect.poll(() => page.evaluate(() => !!window.reMap?.loaded())).toBe(true);
}

export async function openStory(page: Page, id: string) {
    await page.goto(`/iframe.html?id=${id}&viewMode=story`);
    await expect(page.getByTestId('map-status')).toHaveAttribute('data-ready', 'true');
    await waitForMapIdle(page);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function readStatus(page: Page): Promise<any> {
    const text = await page.getByTestId('map-status').textContent();
    return text ? JSON.parse(text) : undefined;
}

export function events(page: Page) {
    return page.getByTestId('events');
}

// Page coordinates of a lng/lat on the map canvas
export async function pointOf(page: Page, lngLat: LngLat) {
    const box = await page.locator('.mapboxgl-canvas').boundingBox();
    if (!box) {
        throw new Error('Map canvas not found');
    }
    const point = await page.evaluate(
        ([lng, lat]) => {
            const { x, y } = window.reMap!.project([lng, lat]);
            return { x, y };
        },
        lngLat,
    );
    return { x: box.x + point.x, y: box.y + point.y };
}

export async function moveTo(page: Page, lngLat: LngLat) {
    const { x, y } = await pointOf(page, lngLat);
    await page.mouse.move(x, y);
    return { x, y };
}

export async function clickAt(page: Page, lngLat: LngLat) {
    const { x, y } = await pointOf(page, lngLat);
    await page.mouse.click(x, y);
}
