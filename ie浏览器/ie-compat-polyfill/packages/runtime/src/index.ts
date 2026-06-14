// ============================================================
// @ie-compat/runtime — 浏览器运行时入口
// ============================================================

// 检测和全局状态
export { detectIE, initIeCompatGlobal, getIeCompatGlobal, generateInlineDetectScript } from './detect';

// Polyfill 加载器
export { auto, load, loadPolyfill, getRequiredGroups } from './loader';

// Shim
export { html5shiv } from './shims/html5shiv';

// 类型重导出
export type { IeVersion, PolyfillGroup, RuntimeConfig, IeCompatGlobal } from '@ie-compat/shared';
