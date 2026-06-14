# ie-compat-polyfill

> 🔌 一键适配 IE6-11 的构建工具插件 + 运行时 polyfill 套装

[![npm version](https://img.shields.io/npm/v/ie-compat-polyfill.svg)](https://npmjs.com/package/ie-compat-polyfill)
[![license MIT](https://img.shields.io/npm/l/ie-compat-polyfill.svg)](LICENSE)

## 是什么？

一个 monorepo 工具集，帮助你用现代 CSS/JS 写代码，构建时自动生成 IE6-11 兼容产物。

**写一份现代代码，覆盖所有 IE 版本。**

## 快速开始

### Webpack

```bash
npm install @ie-compat/webpack-plugin
```

```js
// webpack.config.js
const { IeCompatWebpackPlugin } = require('@ie-compat/webpack-plugin');

module.exports = {
  plugins: [
    new IeCompatWebpackPlugin({ ie: 9 }) // 最低支持 IE9
  ]
};
```

### Vite

```bash
npm install @ie-compat/vite-plugin
```

```ts
// vite.config.ts
import { ieCompatVitePlugin } from '@ie-compat/vite-plugin';

export default defineConfig({
  plugins: [
    ieCompatVitePlugin({ ie: 9 })
  ]
});
```

## 它做了什么？

### 构建时（自动，无需手动操作）

| 类别 | 转换内容 | 示例 |
|------|---------|------|
| CSS | `opacity` → `filter` | `opacity: 0.5` → `filter: alpha(opacity=50)` |
| CSS | `rgba()` → hex + filter | `rgba(255,0,0,0.5)` → `#ff7f7f` + gradient filter |
| CSS | `rem` → `px` fallback | `1.5rem` → `24px` (同时保留 rem) |
| CSS | `flexbox` → `table` 降级 | `display: flex` → `display: table` (IE9-) |
| CSS | `grid` → `float` 降级 | `display: grid` → `display: table` (IE9-) |
| CSS | `linear-gradient` → filter | `linear-gradient(...)` → `progid:...` (IE9-) |
| CSS | `calc()` 静态解析 | `calc(100px + 20px)` → `120px` (IE9-) |
| CSS | `vw/vh` → `px` | `50vw` → `512px` (IE9-) |
| CSS | CSS 变量 `var()` → 静态值 | `var(--primary)` → `#ff0000` |
| CSS | `-ms-` 前缀自动添加 | `display: flex` → `display: -ms-flexbox` (IE10-11) |
| CSS | hasLayout hacks | `inline-block` → `*display: inline; *zoom: 1` (IE6-7) |
| JS | ES6+ → ES5 | 箭头函数、async/await、类 → ES5 |
| JS | core-js polyfill 按需注入 | `Promise`、`fetch`、`Symbol`、`Map` 等 |
| JS | IE 安全转换 | for-of, template literal, destructure → 安全写法 |

### 运行时（浏览器中自动执行）

1. **检测 IE 版本** — ~500 字节内联脚本，0ms 阻塞
2. **按需加载 polyfill** — IE8 加载 6 个 chunk，IE11 只加载 2 个，非 IE 加载 0 个
3. **CSS 条件注释** — 拆分 `ie6.css` ~ `ie11.css`，每个版本只加载需要的修复

## 包结构

| 包名 | 用途 |
|------|------|
| `@ie-compat/webpack-plugin` | 🎯 **推荐入口** — Webpack 一站式插件 |
| `@ie-compat/vite-plugin` | 🎯 **推荐入口** — Vite 一站式插件 |
| `@ie-compat/postcss` | PostCSS 插件（单独使用） |
| `@ie-compat/babel` | Babel preset（单独使用） |
| `@ie-compat/runtime` | 浏览器运行时检测 & polyfill 加载 |
| `@ie-compat/shared` | 内部共享类型和常量 |

## 配置选项

```ts
{
  ie: 9,              // 最低目标 IE 版本 (6-11)
  polyfill: 'usage',  // 'usage' | 'entry' | false
  splitCSS: true,     // 拆分为 per-IE-version CSS
  html5shiv: true,    // 注入 html5shiv (IE6-8)
  debug: false,       // 开启调试日志
  postcss: {          // 覆写 PostCSS 选项
    rootFontSize: 16,
    transforms: {
      flexbox: true,
      grid: true,
      // ...
    }
  },
  babel: {            // 覆写 Babel 选项
    polyfill: 'usage',
    corejs: 3,
  }
}
```

## 浏览器支持

| 特性 | IE6 | IE7 | IE8 | IE9 | IE10 | IE11 |
|------|-----|-----|-----|-----|------|------|
| ES5 API | 🔧 | 🔧 | 🔧 | ✅ | ✅ | ✅ |
| ES6 API | 🔧 | 🔧 | 🔧 | 🔧 | 🔧 | 🔧 |
| ES6 语法 | 🔄 | 🔄 | 🔄 | 🔄 | 🔄 | 🔄 |
| async/await | 🔄 | 🔄 | 🔄 | 🔄 | 🔄 | 🔄 |
| CSS opacity | 🔧 | 🔧 | 🔧 | ✅ | ✅ | ✅ |
| CSS rgba | 🔧 | 🔧 | 🔧 | 🔧 | ✅ | ✅ |
| CSS flexbox | 🔧 | 🔧 | 🔧 | 🔧 | 🔧 | 🔧 |
| CSS grid | 🔧 | 🔧 | 🔧 | 🔧 | 🔧 | 🔧 |
| CSS 渐变 | 🔧 | 🔧 | 🔧 | 🔧 | ✅ | ✅ |
| CSS 变量 | 🔧 | 🔧 | 🔧 | 🔧 | 🔧 | 🔧 |
| css 动画 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| HTML5 元素 | 🔧 | 🔧 | 🔧 | ✅ | ✅ | ✅ |
| border-radius | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| box-shadow | ❌ | ❌ | 🔧 | ✅ | ✅ | ✅ |
| @media 查询 | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |

> 🔧 = polyfill/降级  ✅ = 原生支持  🔄 = Babel 编译  ❌ = 无法支持

## License

MIT
