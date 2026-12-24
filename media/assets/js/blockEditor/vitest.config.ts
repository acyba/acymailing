import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Kept apart from `vite.config.ts` so the production lib build stays a build config and nothing else.
//
// `jsdom` is a requirement, not a convenience: `documents/editor/EditorContext.tsx` builds its
// Zustand store at import time and reads `#editor_settings` / `#acym_opened_email` off the page, and
// every Reader block reaches that module transitively through `editor/blocks/shared.ts`. Without a
// DOM the import alone throws.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
