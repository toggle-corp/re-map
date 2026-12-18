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
} from './fixtures';
import type { Page } from '@playwright/test';

// Whether the tip of the popup (anchored at its bottom center, 12px tooltip
// offset) is within 2px of the given page point
async function isPopupTipAt(page: Page, x: number, y: number) {
    const box = await page.locator('.mapboxgl-popup').boundingBox();
    return !!box
        && Math.abs(box.x + box.width / 2 - x) <= 2
        && Math.abs(box.y + box.height + 12 - y) <= 2;
}

// lng/lat of the last dragend event, rounded to 0.1 degree
async function lastDragEnd(page: Page) {
    const lines = (await events(page).textContent())?.split('\n') ?? [];
    const lngLat = lines[lines.length - 1].split(' ')[2];
    return lngLat.split(',').map((value) => Math.round(Number(value) * 10) / 10);
}

test('click on a district calls onClick with that feature', async ({ page }) => {
    await openStory(page, 'basic-with-click-interaction--default');

    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa (21)');

    await clickAt(page, mustang);
    await expect(events(page)).toHaveText('click: Dolpa (21)\nclick: Mustang (45)');

    // A click outside every district does not call onClick
    await clickAt(page, outside);
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa (21)\nclick: Mustang (45)\nclick: Dolpa (21)');
});

test('clickable layer shows a pointer cursor', async ({ page }) => {
    await openStory(page, 'basic-with-click-interaction--default');
    const canvas = page.locator('.mapboxgl-canvas');

    await moveTo(page, dolpa);
    await expect(canvas).toHaveCSS('cursor', 'pointer');

    await moveTo(page, outside);
    await expect(canvas).not.toHaveCSS('cursor', 'pointer');
});

test('hover calls onMouseEnter and onMouseLeave and toggles hovered state', async ({ page }) => {
    await openStory(page, 'basic-with-hover-interaction--default');

    await moveTo(page, dolpa);
    await expect(events(page)).toHaveText('enter: Dolpa');
    await expect.poll(() => readStatus(page)).toEqual({ hovered: [21] });

    // Moving to another feature of the same layer only enters the new one
    await moveTo(page, mustang);
    await expect(events(page)).toHaveText('enter: Dolpa\nenter: Mustang');
    await expect.poll(() => readStatus(page)).toEqual({ hovered: [45] });

    await moveTo(page, outside);
    await expect(events(page)).toHaveText('enter: Dolpa\nenter: Mustang\nleave');
    await expect.poll(() => readStatus(page)).toEqual({ hovered: [] });
});

test('hover popup shows the hovered district and follows the pointer', async ({ page }) => {
    await openStory(page, 'basic-with-hover-interaction-and-popup--default');
    const popup = page.locator('.mapboxgl-popup');

    const start = await moveTo(page, dolpa);
    await expect(popup).toHaveCount(1);
    await expect(popup).toHaveText('Dolpa');

    await page.mouse.move(start.x + 15, start.y + 10);
    await expect.poll(() => isPopupTipAt(page, start.x + 15, start.y + 10)).toBe(true);
    await page.mouse.move(start.x + 30, start.y + 20);
    await expect.poll(() => isPopupTipAt(page, start.x + 30, start.y + 20)).toBe(true);
    await expect(popup).toHaveText('Dolpa');

    await moveTo(page, mustang);
    await expect(popup).toHaveCount(1);
    await expect(popup).toHaveText('Mustang');

    await moveTo(page, outside);
    await expect(popup).toHaveCount(0);
});

// Known bug: a trackPointer popup is unpositioned until the next mousemove
test.fail('hover popup is at the pointer as soon as it opens', async ({ page }) => {
    await openStory(page, 'basic-with-hover-interaction-and-popup--default');

    const { x, y } = await moveTo(page, dolpa);
    await expect(page.locator('.mapboxgl-popup')).toHaveText('Dolpa');
    await expect.poll(() => isPopupTipAt(page, x, y)).toBe(true);
});

test('click popup opens one popup at the click and calls onHide on close', async ({ page }) => {
    await openStory(page, 'basic-with-click-interaction-and-popup--default');
    const popup = page.locator('.mapboxgl-popup');

    await clickAt(page, dolpa);
    await expect(popup).toHaveCount(1);
    await expect(popup.locator('.mapboxgl-popup-content')).toContainText('Dolpa');

    await clickAt(page, mustang);
    await expect(popup).toHaveCount(1);
    await expect(popup.locator('.mapboxgl-popup-content')).toContainText('Mustang');

    // The popup tip points at the clicked location
    const target = await pointOf(page, mustang);
    const tip = await popup.locator('.mapboxgl-popup-tip').boundingBox();
    expect(Math.abs((tip?.x ?? 0) + (tip?.width ?? 0) / 2 - target.x)).toBeLessThan(3);
    await expect(events(page)).toHaveText('click: Dolpa\nclick: Mustang');

    await popup.locator('.mapboxgl-popup-close-button').click();
    await expect(popup).toHaveCount(0);
    await expect(events(page)).toHaveText('click: Dolpa\nclick: Mustang\nhide');
});

test('drag moves a point and does not pan the map', async ({ page }) => {
    await openStory(page, 'basic-with-drag-interaction--default');
    const { center } = await readStatus(page);

    // Point 4 of points.geo.json
    const from = await pointOf(page, [81.659, 28.098]);
    const to = await pointOf(page, [82.5, 29.5]);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 10 });
    await page.mouse.up();

    await expect(events(page)).toHaveText(/^dragend: 4 \S+$/);
    expect(await lastDragEnd(page)).toEqual([82.5, 29.5]);
    expect((await readStatus(page)).center).toEqual(center);

    // The point is now rendered at its new place, so it can be dragged again
    const next = await pointOf(page, [83, 27.6]);
    await page.mouse.move(to.x, to.y);
    await page.mouse.down();
    await page.mouse.move(next.x, next.y, { steps: 10 });
    await page.mouse.up();

    await expect(events(page)).toHaveText(/^dragend: 4 \S+\ndragend: 4 \S+$/);
    expect(await lastDragEnd(page)).toEqual([83, 27.6]);
    expect((await readStatus(page)).center).toEqual(center);
});
