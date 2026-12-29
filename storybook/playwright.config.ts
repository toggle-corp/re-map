import { defineConfig, devices } from '@playwright/test';

const port = 6007;

export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    retries: 0,
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        baseURL: `http://127.0.0.1:${port}`,
        viewport: { width: 1000, height: 800 },
        trace: 'retain-on-failure',
    },
    projects: [
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                viewport: { width: 1000, height: 800 },
                launchOptions: {
                    // Software WebGL, headless Chromium has no GPU
                    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
                },
            },
        },
    ],
    webServer: {
        // Always rebuild so the run never tests a stale storybook-static
        command: `pnpm run build && pnpm exec vite preview --outDir storybook-static --host 127.0.0.1 --port ${port} --strictPort`,
        url: `http://127.0.0.1:${port}/iframe.html`,
        timeout: 180_000,
        reuseExistingServer: false,
    },
});
