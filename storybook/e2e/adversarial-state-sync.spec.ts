import {
    test,
    expect,
    dolpa,
    events,
    mustang,
    openStory,
    pointOf,
    readStatus,
} from './fixtures';

test('a popup stays open and calls the latest onHide when its props change', async ({ page }) => {
    await openStory(page, 'adversarial-state-sync--popup');
    const popup = page.locator('.mapboxgl-popup');
    await expect(popup).toContainText('Content 1');

    await page.getByRole('button', { name: 'Update' }).click();
    await expect(popup).toHaveCount(1);
    await expect(popup).toContainText('Content 2');
    await expect(events(page)).toBeEmpty();

    await popup.locator('.mapboxgl-popup-close-button').click();
    await expect(popup).toHaveCount(0);
    await expect(events(page)).toHaveText('hide 2');
});

test('a hidden popup is removed and shown again at the latest coordinates', async ({ page }) => {
    await openStory(page, 'adversarial-state-sync--popup');
    const popup = page.locator('.mapboxgl-popup');
    const toggle = page.getByRole('button', { name: 'Toggle hidden' });

    // Distance in pixels between the popup tip and a lng/lat
    const tipOffset = async (lngLat: [number, number]) => {
        const target = await pointOf(page, lngLat);
        const tip = await popup.locator('.mapboxgl-popup-tip').boundingBox();
        return Math.abs((tip?.x ?? 0) + (tip?.width ?? 0) / 2 - target.x);
    };
    await expect(popup).toHaveCount(1);
    await expect.poll(() => tipOffset(dolpa)).toBeLessThan(3);

    await toggle.click();
    await expect(popup).toHaveCount(0);

    await page.getByRole('button', { name: 'Move to Mustang' }).click();
    await toggle.click();
    await expect(popup).toHaveCount(1);
    await expect(popup).toContainText('Content 1');
    await expect.poll(() => tipOffset(mustang)).toBeLessThan(3);
    await expect(events(page)).toBeEmpty();
});

test('a url image is not loaded again when onLoad changes', async ({ page }) => {
    await openStory(page, 'adversarial-state-sync--image');
    await expect(events(page)).toHaveText('loaded 1');

    await page.getByRole('button', { name: 'Update 1' }).click();
    await page.getByRole('button', { name: 'Update 2' }).click();
    await expect(page.getByRole('button', { name: 'Update 3' })).toBeVisible();
    // Time for another load to finish
    await page.waitForTimeout(500);
    await expect(events(page)).toHaveText('loaded 1');
    expect((await readStatus(page)).image).toBe(true);
});

test('a url image that loads after a style switch is added once', async ({ page }) => {
    const { promise: released, resolve: release } = Promise.withResolvers<void>();
    await page.route('**/pin*.png', async (route) => {
        await released;
        await route.continue();
    });
    await page.goto('/iframe.html?id=adversarial-state-sync--image&viewMode=story');
    await expect.poll(() => readStatus(page)).toEqual({ style: 'Light', image: false });

    await page.getByRole('button', { name: 'Dark' }).click();
    await expect.poll(() => readStatus(page)).toEqual({ style: 'Dark', image: false });
    release();

    await expect.poll(() => readStatus(page)).toEqual({ style: 'Dark', image: true });
    // Time for a stale load to finish
    await page.waitForTimeout(500);
    await expect(events(page)).toHaveText('loaded 1');
});

test('unmounting MapState clears its latest attributes', async ({ page }) => {
    await openStory(page, 'adversarial-state-sync--state');
    await expect.poll(() => readStatus(page)).toEqual([{ weight: 10 }, { weight: 20 }, {}]);

    await page.getByRole('button', { name: 'Update values' }).click();
    await expect.poll(() => readStatus(page)).toEqual([{}, { weight: 200 }, { weight: 300 }]);

    await page.getByRole('button', { name: 'Toggle state' }).click();
    await expect.poll(() => readStatus(page)).toEqual([{}, {}, {}]);
});

test('changing the MapState key moves only the latest attributes', async ({ page }) => {
    await openStory(page, 'adversarial-state-sync--state');
    await page.getByRole('button', { name: 'Update values' }).click();
    await expect.poll(() => readStatus(page)).toEqual([{}, { weight: 200 }, { weight: 300 }]);

    await page.getByRole('button', { name: 'Rename key' }).click();
    await expect.poll(() => readStatus(page)).toEqual([{}, { size: 200 }, { size: 300 }]);
});

test('unmounting the map stops observing its container', async ({ page }) => {
    await page.addInitScript(() => {
        const observed = new Set<Element>();
        const { observe, unobserve } = ResizeObserver.prototype;
        ResizeObserver.prototype.observe = function patched(element, options) {
            // Set by re-map, mapbox-gl observes the container on its own
            if ((element as HTMLElement).dataset.resizeHandlerKey) {
                observed.add(element);
            }
            observe.call(this, element, options);
        };
        ResizeObserver.prototype.unobserve = function patched(element) {
            observed.delete(element);
            unobserve.call(this, element);
        };
        window.observedContainers = observed;
    });
    const countObserved = () => page.evaluate(() => window.observedContainers?.size);

    await openStory(page, 'adversarial-map-unmount--default');
    expect(await countObserved()).toBe(1);

    await page.getByRole('button', { name: 'Toggle map' }).click();
    await expect(page.locator('.mapboxgl-canvas')).toHaveCount(0);
    await expect.poll(countObserved).toBe(0);
});
