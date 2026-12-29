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
    outside,
    pointOf,
    readStatus,
    waitForMapIdle,
} from './fixtures';

const overlapStory = 'adversarial-overlapping-layers--default';
// Point 1 of points.geo.json, inside Kaski (35)
const point1: [number, number] = [84.00495855863869, 28.207069688178763];
// Inside Kaski, away from point 1
const kaski: [number, number] = [83.85, 28.4];

// Logged events starting with the given prefix, as one string
async function logged(page: Page, prefix: string) {
    const lines = (await events(page).textContent())?.split('\n') ?? [];
    return lines.filter((line) => line.startsWith(prefix)).join('\n');
}

test('a click goes through overlapping layers top down until a handler returns true', async ({ page }) => {
    await openStory(page, overlapStory);

    await clickAt(page, point1);
    await expect.poll(() => logged(page, 'click')).toBe('click point: 1\nclick fill: Kaski');

    await page.getByLabel('Points stop propagation').check();
    await clickAt(page, point1);
    await expect.poll(() => logged(page, 'click')).toBe(
        'click point: 1\nclick fill: Kaski\nclick point: 1',
    );

    // Clicking the district alone still reaches the fill
    await clickAt(page, kaski);
    await expect.poll(() => logged(page, 'click')).toBe(
        'click point: 1\nclick fill: Kaski\nclick point: 1\nclick fill: Kaski',
    );
});

test('a double click goes through overlapping layers top down until a handler returns true', async ({ page }) => {
    await openStory(page, overlapStory);

    const { x, y } = await pointOf(page, point1);
    await page.mouse.dblclick(x, y);
    await expect.poll(() => logged(page, 'dblclick')).toBe('dblclick point: 1\ndblclick fill: Kaski');

    await page.getByLabel('Points stop propagation').check();
    await page.mouse.dblclick(x, y);
    await expect.poll(() => logged(page, 'dblclick')).toBe(
        'dblclick point: 1\ndblclick fill: Kaski\ndblclick point: 1',
    );
});

test('hover moves between layers of different sources', async ({ page }) => {
    await openStory(page, overlapStory);

    await moveTo(page, kaski);
    await expect(events(page)).toHaveText('enter fill: Kaski');
    await expect.poll(() => readStatus(page)).toEqual({ regions: [35], points: [] });

    // The point is drawn above the district, so it takes over the hover
    await moveTo(page, point1);
    await expect(events(page)).toHaveText('enter fill: Kaski\nleave fill\nenter point: 1');
    await expect.poll(() => readStatus(page)).toEqual({ regions: [], points: [1] });

    await moveTo(page, kaski);
    await expect(events(page)).toHaveText(
        'enter fill: Kaski\nleave fill\nenter point: 1\nleave point\nenter fill: Kaski',
    );
    await expect.poll(() => readStatus(page)).toEqual({ regions: [35], points: [] });

    await moveTo(page, outside);
    await expect.poll(() => readStatus(page)).toEqual({ regions: [], points: [] });
    await expect(events(page)).toHaveText(
        'enter fill: Kaski\nleave fill\nenter point: 1\nleave point\nenter fill: Kaski\nleave fill',
    );
});

// Known bug: there is no mouseout handler, so leaving the map canvas keeps the hover
test.fail('leaving the map canvas ends the hover', async ({ page }) => {
    await openStory(page, overlapStory);

    await moveTo(page, dolpa);
    await expect.poll(() => readStatus(page)).toEqual({ regions: [21], points: [] });

    const box = await page.locator('.mapboxgl-canvas').boundingBox();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height + 40, { steps: 5 });
    await expect.poll(() => readStatus(page)).toEqual({ regions: [], points: [] });
    await expect(events(page)).toHaveText('enter fill: Dolpa\nleave fill');
});

// Known bug: an interactive layer that failed to be added makes every query,
// and so every click, return nothing
test.fail('a layer that could not be added does not block clicks on other layers', async ({ page }) => {
    await openStory(page, 'adversarial-overlapping-layers--missing-beneath');

    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click fill: Dolpa');
});

type LngLat = [number, number];

// Centers of the boxes in the Feature Ids story
const zero: LngLat = [81.1, 28.5];
const numericString: LngLat = [83.1, 28.5];
const string: LngLat = [85.1, 28.5];
const none: LngLat = [87.1, 28.5];

test('hover sets feature state on ids 0 and "7"', async ({ page }) => {
    await openStory(page, 'adversarial-feature-ids--default');

    await moveTo(page, zero);
    await expect(events(page)).toHaveText('enter: zero (0)');
    await expect.poll(() => readStatus(page)).toEqual({ hovered: [0] });

    // GeoJSON ids that are numeric strings become numbers
    await moveTo(page, numericString);
    await expect(events(page)).toHaveText('enter: zero (0)\nenter: numeric-string (7)');
    await expect.poll(() => readStatus(page)).toEqual({ hovered: [7] });

    await moveTo(page, outside);
    await expect(events(page)).toHaveText('enter: zero (0)\nenter: numeric-string (7)\nleave');
    await expect.poll(() => readStatus(page)).toEqual({ hovered: [] });
});

test('hover and click work on a feature without a usable id', async ({ page }) => {
    await openStory(page, 'adversarial-feature-ids--default');

    await moveTo(page, zero);
    await expect.poll(() => readStatus(page)).toEqual({ hovered: [0] });

    // A non numeric string id is dropped, so the feature has no id
    await moveTo(page, string);
    await expect(events(page)).toHaveText('enter: zero (0)\nenter: string (undefined)');
    await expect.poll(() => readStatus(page)).toEqual({ hovered: [] });

    await clickAt(page, string);
    await expect(events(page)).toHaveText('enter: zero (0)\nenter: string (undefined)\nclick: string');

    await moveTo(page, zero);
    await expect(events(page)).toHaveText(
        'enter: zero (0)\nenter: string (undefined)\nclick: string\nenter: zero (0)',
    );
    await expect.poll(() => readStatus(page)).toEqual({ hovered: [0] });
});

// Known bug: features without ids compare equal, so moving between them is not a new hover
test.fail('hover moves between two features without ids', async ({ page }) => {
    await openStory(page, 'adversarial-feature-ids--default');

    await moveTo(page, string);
    await expect(events(page)).toHaveText('enter: string (undefined)');

    await moveTo(page, none);
    await expect(events(page)).toHaveText('enter: string (undefined)\nenter: none (undefined)');
});

test('hover sets feature state on promoted string ids', async ({ page }) => {
    await openStory(page, 'adversarial-feature-ids--promote-id');

    await moveTo(page, zero);
    await expect(events(page)).toHaveText('enter: zero ("code-zero")');
    await expect.poll(() => readStatus(page)).toEqual({ hovered: ['code-zero'] });

    await moveTo(page, string);
    await expect(events(page)).toHaveText('enter: zero ("code-zero")\nenter: string ("code-string")');
    await expect.poll(() => readStatus(page)).toEqual({ hovered: ['code-string'] });

    await moveTo(page, none);
    await expect(events(page)).toHaveText(
        'enter: zero ("code-zero")\nenter: string ("code-string")\nenter: none ("code-none")',
    );
    await expect.poll(() => readStatus(page)).toEqual({ hovered: ['code-none'] });

    await clickAt(page, none);
    await expect(events(page)).toContainText('click: none');

    await moveTo(page, outside);
    await expect.poll(() => readStatus(page)).toEqual({ hovered: [] });
});

const unmanagedStory = 'adversarial-unmanaged-source--default';

test('click and hover work on an unmanaged layer from the style', async ({ page }) => {
    await openStory(page, unmanagedStory);

    await moveTo(page, dolpa);
    await expect.poll(async () => (await readStatus(page)).hovered).toEqual([21]);
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');

    await moveTo(page, outside);
    await expect.poll(async () => (await readStatus(page)).hovered).toEqual([]);
});

test('an unmanaged layer keeps the filter from the style', async ({ page }) => {
    await openStory(page, unmanagedStory);

    // Only the 10 districts of Karnali pass the style's filter
    await expect.poll(async () => (await readStatus(page)).rendered).toBe(10);
    await clickAt(page, mustang);
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});

test('an unmanaged layer stays interactive after a style switch', async ({ page }) => {
    await openStory(page, unmanagedStory);

    await page.getByRole('button', { name: 'Dark' }).click();
    await expect.poll(async () => (await readStatus(page)).style).toBe('Dark');
    await waitForMapIdle(page);

    await moveTo(page, dolpa);
    await expect.poll(async () => (await readStatus(page)).hovered).toEqual([21]);
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});

test('unmounting an unmanaged source leaves the style source and layer alone', async ({ page }) => {
    await openStory(page, unmanagedStory);

    await page.getByRole('button', { name: 'Toggle source' }).click();
    await page.waitForTimeout(300);
    const status = await readStatus(page);
    expect(status.sources).toEqual(['style-region']);
    expect(status.layers).toEqual(['background', 'style-fill']);

    await page.getByRole('button', { name: 'Toggle source' }).click();
    await waitForMapIdle(page);
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');
});
