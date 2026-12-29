import { defineConfig } from 'vite';
export default defineConfig({
  server: { fs: { allow: ['..'] } },
  // cssMinify dimatikan: pengecil CSS bawaan Vite (lightningcss) butuh pustaka native yang bisa gagal terpasang di Linux, padahal hematnya hanya 1 KB
  build: { target: 'es2022', cssMinify: false, chunkSizeWarningLimit: 1500 },
});
