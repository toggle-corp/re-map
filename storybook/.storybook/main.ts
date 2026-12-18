import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';

// The re-map checkout the stories run against. Point REMAP_DIR at another
// checkout (e.g. a develop worktree) to run the same stories on its src/.
// mapbox-gl is taken from that checkout too, so it must have its deps installed.
const remapDir = path.resolve(
    process.env.REMAP_DIR ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'),
);
const remapEntry = path.join(remapDir, 'src/index.tsx');
const remapRequire = createRequire(path.join(remapDir, 'package.json'));
const mapboxDir = path.dirname(remapRequire.resolve('mapbox-gl/package.json'));
const mapboxEntry = remapRequire.resolve('mapbox-gl');

const config: StorybookConfig = {
    stories: ['../stories/**/*.stories.tsx'],
    framework: '@storybook/react-vite',
    core: {
        disableTelemetry: true,
    },
    viteFinal: (viteConfig) => mergeConfig(viteConfig, {
        resolve: {
            alias: [
                { find: /^@togglecorp\/re-map$/, replacement: remapEntry },
                { find: /^mapbox-gl$/, replacement: mapboxEntry },
                { find: /^mapbox-gl\//, replacement: `${mapboxDir}/` },
            ],
            dedupe: ['react', 'react-dom'],
        },
        server: {
            fs: { allow: [remapDir] },
        },
    }),
};

export default config;
