// ============================================================
// @ie-compat/shared — 共享类型定义
// ============================================================

/** IE 版本枚举：6-11 表示具体版本，0 表示非 IE 浏览器 */
export type IeVersion = 0 | 6 | 7 | 8 | 9 | 10 | 11;

/** Polyfill 分组标识 */
export type PolyfillGroup = 'es5' | 'es6' | 'es7' | 'dom' | 'css3' | 'html5';

/** CSS 转换名称 */
export type TransformName =
  | 'opacity'
  | 'rgba'
  | 'rem'
  | 'flexbox'
  | 'grid'
  | 'gradient'
  | 'calc'
  | 'viewportUnits'
  | 'customProperties'
  | 'ieHacks';

/** 构建目标描述 */
export interface BuildTarget {
  /** 最低 IE 版本 */
  ie: IeVersion;
  /** 浏览器列表查询字符串 */
  query: string;
}

/** 运行时全局状态 */
export interface IeCompatGlobal {
  /** 检测到的 IE 版本 (0 = 非IE) */
  version: IeVersion;
  /** 已加载的 polyfill 分组 */
  loaded: Record<PolyfillGroup, boolean>;
  /** 是否在调试模式 */
  debug?: boolean;
}

/** 运行时自动加载配置 */
export interface RuntimeConfig {
  /** IE 版本（不提供则自动检测） */
  target?: IeVersion;
  /** Polyfill chunks 的基础路径 */
  publicPath?: string;
  /** 是否开启调试日志 */
  debug?: boolean;
}

/** PostCSS 插件的选项 */
export interface PostcssOptions {
  /** 最低 IE 版本 */
  ie?: IeVersion;
  /** 浏览器列表查询（会覆盖 ie） */
  browsers?: string;
  /** 是否拆分为按 IE 版本的条件注释样式表 */
  split?: boolean;
  /** 拆分文件的输出目录 */
  splitOutputDir?: string;
  /** 开关具体的转换 */
  transforms?: Partial<Record<TransformName, boolean | Record<string, unknown>>>;
  /** rem 转 px 的根字号 */
  rootFontSize?: number;
}

/** Babel 预设的选项 */
export interface BabelOptions {
  /** 最低 IE 版本 */
  ie?: IeVersion;
  /** 浏览器列表目标 */
  targets?: string | string[];
  /** polyfill 注入模式 */
  polyfill?: 'usage' | 'entry' | false;
  /** core-js 主版本号 */
  corejs?: 2 | 3;
  /** 模块系统 */
  modules?: 'auto' | 'amd' | 'umd' | 'commonjs' | false;
  /** IE 特定的安全转换 */
  safeTransforms?: {
    classes?: boolean;
    forOf?: boolean;
    templates?: boolean;
    destructuring?: boolean;
  };
}

/** Webpack 插件的选项 */
export interface WebpackPluginOptions {
  /** 最低 IE 版本（默认 11） */
  ie?: IeVersion;
  /** polyfill 注入模式（默认 'usage'） */
  polyfill?: 'usage' | 'entry' | false;
  /** 拆分为按 IE 版本的条件注释样式表（默认 true） */
  splitCSS?: boolean;
  /** polyfill chunk 的输出目录 */
  outputPath?: string;
  /** 是否注入 html5shiv（默认 true） */
  html5shiv?: boolean;
  /** polyfill chunk 的 publicPath（默认 'auto'） */
  publicPath?: string | 'auto';
  /** 是否开启调试日志 */
  debug?: boolean;
  /** 覆写 PostCSS 选项 */
  postcss?: PostcssOptions;
  /** 覆写 Babel 选项 */
  babel?: BabelOptions;
}

/** Vite 插件的选项 */
export interface VitePluginOptions {
  /** 最低 IE 版本（默认 11） */
  ie?: IeVersion;
  /** polyfill 注入模式（默认 'usage'） */
  polyfill?: 'usage' | 'entry' | false;
  /** 拆分为按 IE 版本的条件注释样式表（默认 true） */
  splitCSS?: boolean;
  /** 是否注入 html5shiv（默认 true） */
  html5shiv?: boolean;
  /** 是否开启调试日志 */
  debug?: boolean;
  /** 覆写 PostCSS 选项 */
  postcss?: PostcssOptions;
  /** 覆写 Babel 选项 */
  babel?: BabelOptions;
}

/** 日志级别 */
export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

/** 日志接口（构建插件使用） */
export interface Logger {
  info(msg: string): void;
  warn(msg: string): void;
  error(msg: string): void;
  debug(msg: string): void;
}

/** IE 版本对应的特性支持矩阵条目 */
export interface FeatureEntry {
  /** 该版本开始原生支持，0 表示永不支持 */
  nativeSince: IeVersion;
  /** 降级方式 */
  fallback: 'polyfill' | 'transform' | 'none';
  /** 降级说明 */
  note?: string;
}
