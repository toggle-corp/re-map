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

test('switching mapStyle keeps sources and layers interactive', async ({ page }) => {
    await openStory(page, 'basic-style-switch--default');

    const layers = ['region›fill', 'region›line'];
    await expect.poll(() => readStatus(page)).toEqual({ style: 'Light', layers, sources: ['region'] });

    await page.getByRole('button', { name: 'Dark' }).click();
    await expect.poll(() => readStatus(page)).toEqual({ style: 'Dark', layers, sources: ['region'] });
    await waitForMapIdle(page);
    await clickAt(page, dolpa);
    await expect(events(page)).toHaveText('click: Dolpa');

    await page.getByRole('button', { name: 'Light' }).click();
    await expect.poll(() => readStatus(page)).toEqual({ style: 'Light', layers, sources: ['region'] });
    await waitForMapIdle(page);
    await clickAt(page, mustang);
    await expect(events(page)).toHaveText('click: Dolpa\nclick: Mustang');
});
