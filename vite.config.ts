import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // đường dẫn tương đối: chạy được ở mọi tên repo trên GitHub Pages
  plugins: [react(), tailwindcss()],
});
