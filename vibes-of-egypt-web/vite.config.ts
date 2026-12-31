import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Removes legacy local mock JPEGs (`dist/images/destinations` and `dist/images/tours`, ~6.53 MB)
 * from production builds when live API + Cloudinary mode is active (`VITE_USE_MOCK_DATA !== 'true'`),
 * while keeping `dist/images/brand` logos and preserving offline mock development.
 */
function pruneUnusedMockImages(): Plugin {
  let outDir = 'dist';
  return {
    name: 'prune-unused-mock-images',
    apply: 'build',
    configResolved(resolved) {
      outDir = resolved.build.outDir;
    },
    closeBundle() {
      if (String(process.env.VITE_USE_MOCK_DATA || 'false').toLowerCase() === 'true') {
        return;
      }
      for (const subdir of ['destinations', 'tours']) {
        const target = path.resolve(import.meta.dirname, outDir, 'images', subdir);
        if (fs.existsSync(target)) {
          fs.rmSync(target, { recursive: true, force: true });
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), pruneUnusedMockImages()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  optimizeDeps: {
    // Pre-bundle lucide-react & react-router-dom in dev so Vite doesn't transform 2,000+ icon modules per load
    include: ['react', 'react-dom', 'react-router-dom', 'lucide-react'],
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  server: {
    host: process.env.HOST || '127.0.0.1',
    port: 3000,
    strictPort: true,
  },
});
