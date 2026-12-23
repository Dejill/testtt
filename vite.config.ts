import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/testtt/',
  plugins: [react()],
  build: {
    outDir: 'dist',
  },
});
