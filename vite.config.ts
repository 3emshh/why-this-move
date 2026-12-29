import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative addresses, so the build also runs in a folder, as on GitHub Pages.
  base: './',
  plugins: [react()],
  test: { environment: 'jsdom' },
});
