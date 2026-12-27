import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
/* الناتج في جذر المستودع لأن GitHub Pages ينشر من الجذر */
export default defineConfig({ base: './', plugins: [react()], build: { outDir: '../.site', emptyOutDir: true, chunkSizeWarningLimit: 900 } });
