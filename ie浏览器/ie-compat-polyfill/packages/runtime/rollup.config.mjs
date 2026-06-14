// ============================================================
// @ie-compat/runtime — Rollup 构建配置
// ============================================================
// 构建输出：
//   1. dist/index.js / dist/index.mjs — 主入口（供构建工具引用）
//   2. dist/polyfill-es5.js — ES5 polyfill 独立chunk
//   3. dist/polyfill-es6.js — ES6 polyfill 独立chunk
//   4. dist/polyfill-es7.js — ES7 polyfill 独立chunk
//   5. dist/polyfill-dom.js — Web API polyfill 独立chunk
//   6. dist/polyfill-css3.js — CSS3 运行时shim
//   7. dist/polyfill-html5.js — HTML5 shiv

import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import { defineConfig } from 'rollup';

const commonPlugins = [
  typescript({
    tsconfig: './tsconfig.json',
    declaration: true,
    declarationDir: './dist',
  }),
  terser({
    compress: {
      drop_console: false,
      drop_debugger: true,
    },
    format: {
      comments: false,
    },
  }),
];

export default defineConfig([
  // 主入口
  {
    input: 'src/index.ts',
    output: [
      {
        file: 'dist/index.js',
        format: 'cjs',
        sourcemap: true,
      },
      {
        file: 'dist/index.mjs',
        format: 'es',
        sourcemap: true,
      },
    ],
    plugins: commonPlugins,
    external: ['@ie-compat/shared', 'core-js', 'whatwg-fetch', 'url-polyfill'],
  },

  // Polyfill chunks (供浏览器运行时加载)
  {
    input: 'src/polyfills/es5.ts',
    output: { file: 'dist/polyfill-es5.js', format: 'iife' },
    plugins: commonPlugins,
  },
  {
    input: 'src/polyfills/es6.ts',
    output: { file: 'dist/polyfill-es6.js', format: 'iife' },
    plugins: commonPlugins,
  },
  {
    input: 'src/polyfills/es7.ts',
    output: { file: 'dist/polyfill-es7.js', format: 'iife' },
    plugins: commonPlugins,
  },
  {
    input: 'src/polyfills/web.ts',
    output: { file: 'dist/polyfill-dom.js', format: 'iife' },
    plugins: commonPlugins,
  },
  {
    input: 'src/shims/html5shiv.ts',
    output: { file: 'dist/polyfill-html5.js', format: 'iife' },
    plugins: commonPlugins,
  },
]);
