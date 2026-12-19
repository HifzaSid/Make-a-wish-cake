import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base keeps every asset working on GitHub Pages project sites.
// The build goes into docs/ so GitHub Pages can serve it from a branch
// without running a build step.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
});
