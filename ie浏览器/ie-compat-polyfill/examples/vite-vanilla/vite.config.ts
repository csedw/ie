// ============================================================
// 示例：Vite + Vanilla JS 项目使用 ie-compat-polyfill
// ============================================================

import { defineConfig } from 'vite';
import { ieCompatVitePlugin } from '@ie-compat/vite-plugin';

export default defineConfig({
  plugins: [
    // ★ 只需要加这一行！
    ieCompatVitePlugin({
      ie: 9,            // 目标 IE9+
      splitCSS: true,   // 拆分 CSS
    }),
  ],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
