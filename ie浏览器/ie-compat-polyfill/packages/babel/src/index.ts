// ============================================================
// @ie-compat/babel — Babel Preset
// ============================================================
// 封装了 @babel/preset-env + core-js + 自定义 IE 安全转换插件
// 使用方式 (babel.config.js):
//   module.exports = { presets: [['@ie-compat/babel', { ie: 9 }]] };

import type { BabelOptions, IeVersion } from '@ie-compat/shared';
import { DEFAULT_IE_TARGET, ALL_IE_VERSIONS } from '@ie-compat/shared';

/**
 * 将 IE 版本号转换为 browserslist 查询字符串
 */
function ieVersionToBrowserslist(ie: IeVersion): string[] {
  if (ie <= 0) return [];
  // 覆盖该 IE 版本到最新 IE11
  const versions: string[] = [];
  for (const v of ALL_IE_VERSIONS) {
    if (v >= ie) {
      versions.push(`ie ${v}`);
    }
  }
  // 同时添加一个合理的非 IE 浏览器范围
  versions.push('> 0.5%', 'last 2 versions', 'not dead');
  return versions;
}

/**
 * 为指定的 IE 版本生成 targets 配置
 */
function buildTargets(ie: IeVersion, userTargets?: string | string[]): Record<string, string> | string {
  if (userTargets) {
    if (typeof userTargets === 'string') return userTargets;
    // 合并用户 targets
    return userTargets.join(', ');
  }
  return ieVersionToBrowserslist(ie).join(', ');
}

/**
 * IE 兼容 Babel 预设
 */
export function ieCompatBabelPreset(
  _api: unknown,
  userOptions: BabelOptions = {},
): { presets: unknown[][]; plugins: unknown[][] } {
  const ieVersion = userOptions.ie ?? DEFAULT_IE_TARGET;
  const polyfillMode = userOptions.polyfill ?? 'usage';
  const corejsVersion = userOptions.corejs ?? 3;
  const modules = userOptions.modules ?? false;
  const safeTransforms = userOptions.safeTransforms ?? {};

  const targets = buildTargets(ieVersion, userOptions.targets);

  // ---- Presets ----
  const presets: unknown[][] = [];

  // @babel/preset-env with IE targets
  const presetEnvOpts: Record<string, unknown> = {
    targets,
    modules: modules === false ? false : modules,
    bugfixes: true,
    // 在 polyfill 注入模式下不启用 shippedProposals
    shippedProposals: true,
  };

  // 配置 core-js polyfill 注入
  if (polyfillMode && polyfillMode !== false) {
    presetEnvOpts.useBuiltIns = polyfillMode;
    presetEnvOpts.corejs = corejsVersion;
  }

  // 对于 IE6-8，强制使用更激进的编译策略
  if (ieVersion <= 8) {
    presetEnvOpts.forceAllTransforms = true;
  }

  presets.push(['@babel/preset-env', presetEnvOpts]);

  // ---- Plugins ----
  const plugins: unknown[][] = [];

  // 运行时辅助函数导入方式
  plugins.push(['@babel/plugin-transform-runtime', {
    corejs: polyfillMode ? corejsVersion : false,
    helpers: true,
    regenerator: ieVersion <= 10, // IE10- 需要 regenerator
    useESModules: modules === false,
  }]);

  // IE 安全转换

  // for-of → for 循环 (IE8 需要完整降级)
  if (safeTransforms.forOf !== false && ieVersion <= 8) {
    plugins.push(['@babel/plugin-transform-for-of', { assumeArray: false, allowArrayLike: true }]);
  }

  // 模板字符串 → 字符串拼接 (所有IE不支持)
  if (safeTransforms.templates !== false) {
    plugins.push(['@babel/plugin-transform-template-literals', { loose: true }]);
  }

  // 类 → 构造函数 (所有IE不支持)
  if (safeTransforms.classes !== false) {
    plugins.push(['@babel/plugin-transform-classes', { loose: false }]);
  }

  // 解构 → 单独赋值 (IE8 有 bug)
  if (safeTransforms.destructuring !== false) {
    plugins.push(['@babel/plugin-transform-destructuring', { loose: true }]);
  }

  // 箭头函数 → function (所有IE不支持)
  plugins.push(['@babel/plugin-transform-arrow-functions']);

  // const/let → var (IE10以下)
  if (ieVersion <= 10) {
    plugins.push(['@babel/plugin-transform-block-scoping', { throwIfClosureRequired: false }]);
  }

  // 对于 commonjs 模块的用户，处理 module.exports
  if (modules === 'commonjs' || modules === 'auto') {
    plugins.push(['@babel/plugin-transform-modules-commonjs', { strictMode: false }]);
  }

  return { presets, plugins };
}

// CommonJS 兼容导出
export default ieCompatBabelPreset;
