// ============================================================
// @ie-compat/shared — 常量定义
// ============================================================

import type { IeVersion, PolyfillGroup, FeatureEntry } from './types';

// ---- UA 检测正则 ----

/** IE11: Trident/7.0; rv:11.0 */
export const IE11_UA_RE = /Trident\/7\.0/;

/** IE10: MSIE 10.0; Trident/6.0 */
export const IE10_UA_RE = /MSIE 10\.0/;

/** IE9: MSIE 9.0; Trident/5.0 */
export const IE9_UA_RE = /MSIE 9\.0/;

/** IE8: MSIE 8.0; Trident/4.0 */
export const IE8_UA_RE = /MSIE 8\.0/;

/** IE7: MSIE 7.0 (Trident/3.1) */
export const IE7_UA_RE = /MSIE 7\.0/;

/** IE6: MSIE 6.0 */
export const IE6_UA_RE = /MSIE 6\.0/;

/** 通用 MSIE UA 检测 */
export const MSIE_RE = /MSIE\s(\d+\.\d+)/;

/** 通用 Trident UA 检测 */
export const TRIDENT_RE = /Trident\/(\d+\.\d+)/;

// ---- 版本名称常量 ----

/** IE 版本到名称的映射 */
export const IE_VERSION_NAMES: Record<IeVersion, string> = {
  0: '非IE',
  6: 'IE6',
  7: 'IE7',
  8: 'IE8',
  9: 'IE9',
  10: 'IE10',
  11: 'IE11',
};

/** 所有 IE 版本列表（从高到低） */
export const ALL_IE_VERSIONS: IeVersion[] = [11, 10, 9, 8, 7, 6];

// ---- Polyfill 版本矩阵 ----

/**
 * 每个 IE 版本需要加载的 polyfill 分组
 * 规则：只加载该版本不支持的分组
 */
export const POLYFILL_MATRIX: Record<IeVersion, PolyfillGroup[]> = {
  0: [],                                                                     // 非 IE
  6: ['html5', 'es5', 'es6', 'es7', 'dom', 'css3'],                         // IE6: 全部
  7: ['html5', 'es5', 'es6', 'es7', 'dom', 'css3'],                         // IE7: 全部
  8: ['html5', 'es5', 'es6', 'es7', 'dom', 'css3'],                         // IE8: 全部
  9: ['es5', 'es6', 'es7', 'dom', 'css3'],                                   // IE9: 不需要 html5shiv
  10: ['es6', 'es7', 'dom', 'css3'],                                         // IE10: ES5 基本原生
  11: ['es7', 'dom', 'css3'],                                                // IE11: 只需要 ES7+dom+css3
};

// ---- CSS 特性矩阵 ----

/**
 * 哪些 IE 版本需要哪个 CSS 转换
 * true = 需要转换
 */
export const CSS_TRANSFORM_MATRIX: Record<IeVersion, Record<string, boolean>> = {
  0: { opacity: false, rgba: false, rem: false, flexbox: false, grid: false, gradient: false, calc: false, viewportUnits: false, customProperties: false, ieHacks: false },
  6: { opacity: true,  rgba: true,  rem: true,  flexbox: true,  grid: true,  gradient: true,  calc: true,  viewportUnits: true,  customProperties: true,  ieHacks: true },
  7: { opacity: true,  rgba: true,  rem: true,  flexbox: true,  grid: true,  gradient: true,  calc: true,  viewportUnits: true,  customProperties: true,  ieHacks: true },
  8: { opacity: true,  rgba: true,  rem: true,  flexbox: true,  grid: true,  gradient: true,  calc: true,  viewportUnits: true,  customProperties: true,  ieHacks: true },
  9: { opacity: false, rgba: true,  rem: true,  flexbox: true,  grid: true,  gradient: true,  calc: true,  viewportUnits: true,  customProperties: true,  ieHacks: false },
  10:{ opacity: false, rgba: false, rem: true,  flexbox: true,  grid: true,  gradient: false, calc: false, viewportUnits: true,  customProperties: true,  ieHacks: false },
  11:{ opacity: false, rgba: false, rem: true,  flexbox: true,  grid: true,  gradient: false, calc: false, viewportUnits: true,  customProperties: true,  ieHacks: false },
};

// ---- JS 特性矩阵 ----

/** JS 特性的最低原生支持版本表 (0 = 永不原生支持) */
export const JS_FEATURE_MATRIX: Record<string, FeatureEntry> = {
  'Object.keys':               { nativeSince: 9,  fallback: 'polyfill' },
  'Array.isArray':             { nativeSince: 9,  fallback: 'polyfill' },
  'Array.prototype.forEach':   { nativeSince: 9,  fallback: 'polyfill' },
  'Array.prototype.map':       { nativeSince: 9,  fallback: 'polyfill' },
  'Array.prototype.filter':    { nativeSince: 9,  fallback: 'polyfill' },
  'Array.prototype.reduce':    { nativeSince: 9,  fallback: 'polyfill' },
  'Array.prototype.indexOf':   { nativeSince: 9,  fallback: 'polyfill' },
  'Function.prototype.bind':   { nativeSince: 9,  fallback: 'polyfill' },
  'String.prototype.trim':     { nativeSince: 9,  fallback: 'polyfill' },
  'Date.now':                  { nativeSince: 9,  fallback: 'polyfill' },
  'JSON':                      { nativeSince: 8,  fallback: 'polyfill' },
  'Promise':                   { nativeSince: 0,  fallback: 'polyfill', note: '所有IE都不原生支持Promise' },
  'Symbol':                    { nativeSince: 0,  fallback: 'polyfill', note: '所有IE都不原生支持Symbol' },
  'Map':                       { nativeSince: 0,  fallback: 'polyfill', note: 'IE11支持但不完整' },
  'Set':                       { nativeSince: 0,  fallback: 'polyfill', note: 'IE11支持但不完整' },
  'Proxy':                     { nativeSince: 0,  fallback: 'none',      note: '无法polyfill' },
  'class':                     { nativeSince: 0,  fallback: 'transform', note: 'Babel编译' },
  'arrow functions':           { nativeSince: 0,  fallback: 'transform', note: 'Babel编译' },
  'const/let':                 { nativeSince: 11, fallback: 'transform', note: 'Babel编译，IE11部分原生支持' },
  'template literals':         { nativeSince: 0,  fallback: 'transform', note: 'Babel编译' },
  'destructuring':             { nativeSince: 0,  fallback: 'transform', note: 'Babel编译' },
  'async/await':               { nativeSince: 0,  fallback: 'transform', note: 'Babel编译' },
  'fetch':                     { nativeSince: 0,  fallback: 'polyfill', note: '所有IE都不支持fetch' },
  'URL':                       { nativeSince: 0,  fallback: 'polyfill', note: '所有IE都不支持URL API' },
  'classList':                 { nativeSince: 10, fallback: 'polyfill' },
  'querySelector':             { nativeSince: 8,  fallback: 'polyfill' },
  'addEventListener':          { nativeSince: 9,  fallback: 'polyfill', note: 'IE6-8用attachEvent' },
  'requestAnimationFrame':     { nativeSince: 10, fallback: 'polyfill' },
  'Element.closest':           { nativeSince: 0,  fallback: 'polyfill', note: '所有IE都不支持' },
  'Element.matches':           { nativeSince: 0,  fallback: 'polyfill', note: 'IE9+用msMatchesSelector' },
};

// ---- HTML5 元素列表 (IE6-8 需要创建) ----

export const HTML5_ELEMENTS = [
  'abbr', 'article', 'aside', 'audio', 'bdi', 'canvas', 'data',
  'datalist', 'details', 'dialog', 'figcaption', 'figure', 'footer',
  'header', 'hgroup', 'main', 'mark', 'meter', 'nav', 'output',
  'picture', 'progress', 'section', 'summary', 'template', 'time', 'video',
];

// ---- 条件注释模板 ----

/** IE 条件注释类型 */
export type ConditionalCommentType = 'if' | 'if lt' | 'if lte' | 'if gt' | 'if gte';

/** 生成 IE 条件注释 */
export function wrapConditionalComment(
  content: string,
  version: IeVersion,
  type: ConditionalCommentType = 'if',
): string {
  const versionStr = version === 0 ? 'IE' : `IE ${version}`;
  let cond = '';
  switch (type) {
    case 'if':       cond = versionStr; break;
    case 'if lt':    cond = `lt IE ${version}`; break;
    case 'if lte':   cond = `lte IE ${version}`; break;
    case 'if gt':    cond = `gt IE ${version}`; break;
    case 'if gte':   cond = `gte IE ${version}`; break;
  }
  return `<!--[if ${cond}]>${content}<![endif]-->`;
}

// ---- 默认配置 ----

/** 默认选项（目标 IE11） */
export const DEFAULT_IE_TARGET: IeVersion = 11;

/** 默认 polyfill chunk 文件名 */
export const POLYFILL_CHUNK_NAMES: Record<PolyfillGroup, string> = {
  html5:  'polyfill-html5.js',
  es5:    'polyfill-es5.js',
  es6:    'polyfill-es6.js',
  es7:    'polyfill-es7.js',
  dom:    'polyfill-dom.js',
  css3:   'polyfill-css3.js',
};
