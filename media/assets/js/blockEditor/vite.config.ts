import path from 'node:path';
import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react-swc';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// PHP loads the bundle as a classic <script> tag (back/Core/AcymController.php), so the build has to
// be a single self-contained IIFE under a stable name — not the default ES-module output with hashed
// chunks. It is written straight into the generated media/js tree so that a plain `npm run build` is
// enough to refresh a real install; emptyOutDir MUST stay false, that folder holds every other
// AcyMailing library.
const BUNDLE_OUT_DIR = path.resolve(__dirname, '../../../js/libraries');

export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: '',
  // AcymController.php hardcodes localhost:5173 in dev. Without strictPort, a busy port makes Vite
  // fall back to 5174 in silence and the editor simply never loads, with nothing to say why.
  server: { port: 5173, strictPort: true },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: BUNDLE_OUT_DIR,
    emptyOutDir: false,
    lib: {
      entry: path.resolve(__dirname, 'src/main.tsx'),
      formats: ['iife'],
      name: 'AcymBlockEditor',
      fileName: () => 'editor.min.js',
    },
  },
  // React gates its dev-only warnings on this and lib-mode builds do not substitute it by themselves.
  // Scoped to `build` so the dev server keeps the warnings and react-refresh keeps working.
  define: command === 'build' ? { 'process.env.NODE_ENV': JSON.stringify('production') } : {},
}));
