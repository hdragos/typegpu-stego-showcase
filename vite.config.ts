import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative asset paths, so the build works wherever it's served from, including the
  // /typegpu-stego-showcase/ folder GitHub Pages gives this repository.
  base: './',
  plugins: [react()],
  build: {
    rolldownOptions: {
      // Two pages: the app, and the About page, which is plain HTML, so search engines
      // that don't run JavaScript can read it. Vite finds them from the project's root.
      input: ['index.html', 'about.html'],
    },
  },
});
