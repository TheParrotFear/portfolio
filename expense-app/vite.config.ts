import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' — щоб зібрану папку dist можна було відкрити з будь-якої адреси (Netlify Drop, GitHub Pages)
export default defineConfig({
  plugins: [react()],
  base: './',
  // Recharts важить ~500 КБ — для такого застосунку це нормально
  build: { chunkSizeWarningLimit: 900 },
});
