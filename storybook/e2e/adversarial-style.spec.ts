import type { Page } from '@playwright/test';
import {
    test,
    expect,
    clickAt,
    dolpa,
    events,
    mustang,
    openStory,
    readStatus,
    waitForMapIdle,
} from './fixtures';

const raceStory = 'adversarial-style-race--default';
const regionLayers = ['region›fill', 'region›line'];

// The story buttons schedule their steps with timeouts, give them time to
// run and the map time to settle before asserting the final state
async function settle(page: Page) {
    await page.waitForTimeout(500);
    await waitForMapIdle(page);
}

test('switching back before the new style loads keeps sources and layers', async ({ page }) => {
    await openStory(page, raceStory);

    await page.getByRole('button', { name: 'Dark then Light' }).click();
    await settle(page);

    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Light',
        layers: regionLayers,
        sources: ['region'],
    });
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});

test('switching to an equal copy of the style keeps sources and layers', async ({ page }) => {
    await openStory(page, raceStory);

    await page.getByRole('button', { name: 'Light copy' }).click();
    await settle(page);

    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Light',
        layers: regionLayers,
        sources: ['region'],
    });
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});

test('mounting a source while a new style loads keeps the map working', async ({ page }) => {
    await openStory(page, raceStory);

    await page.getByRole('button', { name: 'Dark then points' }).click();
    await settle(page);

    await expect.poll(async () => (await readStatus(page))?.style).toBe('Dark');
    expect((await readStatus(page)).layers).toEqual(expect.arrayContaining(regionLayers));
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});

test('a source mounted while a new style loads gets its layers', async ({ page }) => {
    await openStory(page, raceStory);

    await page.getByRole('button', { name: 'Dark then points' }).click();
    await settle(page);

    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Dark',
        layers: [...regionLayers, 'points›circle'],
        sources: ['region', 'points'],
    });
});

test('sources mount and unmount after style switches', async ({ page }) => {
    await openStory(page, raceStory);
    const toggle = page.getByRole('button', { name: 'Toggle points' });

    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect.poll(async () => (await readStatus(page)).style).toBe('Dark');
    await toggle.click();
    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Dark',
        layers: [...regionLayers, 'points›circle'],
        sources: ['region', 'points'],
    });

    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Light',
        layers: [...regionLayers, 'points›circle'],
        sources: ['region', 'points'],
    });

    await toggle.click();
    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Light',
        layers: regionLayers,
        sources: ['region'],
    });
    await waitForMapIdle(page);
    await clickAt(page, mustang);
    await expect(events(page)).toHaveText('click: Mustang');
});

test('unmounting the map while a style loads, then mounting it again', async ({ page }) => {
    await openStory(page, raceStory);

    await page.getByRole('button', { name: 'Dark then unmount' }).click();
    await page.waitForTimeout(500);
    await expect(page.locator('.mapboxgl-canvas')).toHaveCount(0);

    await page.getByRole('button', { name: 'Toggle map' }).click();
    await expect(page.getByTestId('map-status')).toHaveAttribute('data-ready', 'true');
    await waitForMapIdle(page);
    // The map is created with the current mapStyle prop
    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Dark',
        layers: regionLayers,
        sources: ['region'],
    });
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});

const updatesStory = 'adversarial-style-switch-updates--default';
const updatesLayers = ['region›fill', 'points›circle'];

test('changing layer paint right after a style switch', async ({ page }) => {
    await openStory(page, updatesStory);

    await page.getByRole('button', { name: 'Dark then recolor' }).click();
    await page.waitForTimeout(500);
    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Dark',
        layers: updatesLayers,
        color: '#e0a030',
        weights: [1],
    });
});

test('changing MapState attributes right after a style switch', async ({ page }) => {
    await openStory(page, updatesStory);

    await page.getByRole('button', { name: 'Dark then update values' }).click();
    await page.waitForTimeout(500);
    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Dark',
        layers: updatesLayers,
        color: '#a9bedc',
        weights: [2],
    });
});

test('an animated layer during a style switch', async ({ page }) => {
    await openStory(page, updatesStory);

    await page.getByLabel('Animate').check();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await page.waitForTimeout(500);
    await expect.poll(async () => {
        const { style, layers: currentLayers } = await readStatus(page);
        return { style, layers: currentLayers };
    }).toEqual({ style: 'Dark', layers: updatesLayers });

    // The animation still runs after the switch
    const radius = () => page.evaluate(() => window.reMap!.getPaintProperty('points›circle', 'circle-radius'));
    const first = await radius();
    await expect.poll(radius).not.toBe(first);
});

const stateStory = 'adversarial-style-switch-state--default';

// Weights the story sets on the districts, by district id
const ids = Array.from({ length: 77 }, (_, index) => index + 1);
const initialWeights = Object.fromEntries(ids.map((id) => [id, (id * 37) % 101]));
const updatedWeights = Object.fromEntries(
    ids.slice(0, 40).map((id) => [id, 100 - ((id * 37) % 101)]),
);

async function switchStyle(page: Page, name: 'Light' | 'Dark') {
    await page.getByRole('button', { name, exact: true }).click();
    await expect.poll(async () => (await readStatus(page)).style).toBe(name);
}

test('MapState keeps the latest values across style switches', async ({ page }) => {
    await openStory(page, stateStory);
    await expect.poll(async () => (await readStatus(page)).weights).toEqual(initialWeights);

    await page.getByRole('button', { name: 'Update values' }).click();
    await expect.poll(async () => (await readStatus(page)).weights).toEqual(updatedWeights);

    await switchStyle(page, 'Dark');
    await expect.poll(async () => (await readStatus(page)).weights).toEqual(updatedWeights);
    await switchStyle(page, 'Light');
    await expect.poll(async () => (await readStatus(page)).weights).toEqual(updatedWeights);
});

test('MapImage images and the icons using them come back after style switches', async ({ page }) => {
    await openStory(page, stateStory);
    await expect.poll(async () => {
        const { images, icons } = await readStatus(page);
        return { images, icons };
    }).toEqual({ images: [true, true], icons: 17 });

    for (const name of ['Dark', 'Light'] as const) {
        await switchStyle(page, name);
        await expect.poll(async () => {
            const { images, icons } = await readStatus(page);
            return { images, icons };
        }).toEqual({ images: [true, true], icons: 17 });
    }
    await expect(events(page)).toContainText('loaded: pin-url');
});

test('a layer added beneath another keeps its place after style switches', async ({ page }) => {
    await openStory(page, stateStory);
    const layers = ['region›fill', 'points›circle', 'region›line', 'points›icons'];
    await expect.poll(async () => (await readStatus(page)).layers).toEqual(layers);

    await switchStyle(page, 'Dark');
    await expect.poll(async () => (await readStatus(page)).layers).toEqual(layers);
    await switchStyle(page, 'Light');
    await expect.poll(async () => (await readStatus(page)).layers).toEqual(layers);
});

// Known bug: MapOrder only orders when the ordering changes, layers re-added by
// a style switch stay unordered
test.fail('MapOrder keeps the ordering after a style switch', async ({ page }) => {
    await openStory(page, stateStory);
    const reversed = ['points›icons', 'points›circle', 'region›line', 'region›fill'];

    await page.getByRole('button', { name: 'Reverse order' }).click();
    await expect.poll(async () => (await readStatus(page)).layers).toEqual(reversed);

    await switchStyle(page, 'Dark');
    await page.waitForTimeout(300);
    await expect.poll(async () => (await readStatus(page)).layers).toEqual(reversed);
});

test('style URLs and objects can replace each other', async ({ page }) => {
    await openStory(page, 'adversarial-style-inputs--urls');
    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Light URL',
        layers: ['region›fill'],
    });

    await page.getByRole('button', { name: 'Dark URL' }).click();
    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Dark URL',
        layers: ['region›fill'],
    });
    await waitForMapIdle(page);
    await clickAt(page, dolpa);

    await page.getByRole('button', { name: 'Light object' }).click();
    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Light',
        layers: ['region›fill'],
    });

    await page.getByRole('button', { name: 'Light URL' }).click();
    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Light URL',
        layers: ['region›fill'],
    });
    await waitForMapIdle(page);
    await clickAt(page, mustang);
    await expect(events(page)).toHaveText('click: Dolpa\nclick: Mustang');
});

test('a mapStyle given after the first render', async ({ page }) => {
    await openStory(page, 'adversarial-style-inputs--late-style');

    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Light',
        layers: ['region›fill'],
    });
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});

test('unsetting mapStyle and setting it back keeps the layers interactive', async ({ page }) => {
    await openStory(page, 'adversarial-style-inputs--unset-style');

    await page.getByRole('button', { name: 'Unset' }).click();
    await page.getByRole('button', { name: 'Light' }).click();
    await waitForMapIdle(page);

    await expect.poll(() => readStatus(page)).toEqual({
        style: 'Light',
        layers: ['region›fill'],
    });
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});

test('an equal inline mapStyle does not reload the style on re-render', async ({ page }) => {
    await openStory(page, 'adversarial-style-inputs--inline-style');
    await page.evaluate(() => {
        window.reMap!.on('style.load', () => {
            window.styleLoads = (window.styleLoads ?? 0) + 1;
        });
    });

    await page.getByRole('button', { name: 'Render 1' }).click();
    await page.getByRole('button', { name: 'Render 2' }).click();
    await expect(page.getByRole('button', { name: 'Render 3' })).toBeVisible();
    // Time for a reload to finish
    await page.waitForTimeout(500);

    expect(await page.evaluate(() => window.styleLoads ?? 0)).toBe(0);
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});

test('mapOptions.config applies to every style switched to', async ({ page }) => {
    await page.goto('/iframe.html?id=adversarial-style-inputs--config&viewMode=story');
    const version = await page.getByTestId('mapbox-version').textContent();
    test.skip(!version?.startsWith('3.'), 'style config needs mapbox-gl v3');
    await openStory(page, 'adversarial-style-inputs--config');

    await expect.poll(async () => (await readStatus(page)).background).toBe('#ff0000');
    await expect.poll(async () => (await readStatus(page)).layers).toEqual(['region›fill']);

    await page.getByRole('button', { name: 'Second' }).click();
    await page.waitForTimeout(300);
    await waitForMapIdle(page);
    await expect.poll(async () => (await readStatus(page)).background).toBe('#ff0000');
    await expect.poll(async () => (await readStatus(page)).layers).toEqual(['region›fill']);

    await page.getByRole('button', { name: 'First' }).click();
    await page.waitForTimeout(300);
    await waitForMapIdle(page);
    await expect.poll(async () => (await readStatus(page)).background).toBe('#ff0000');
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});
