// ============================================================
// @ie-compat/postcss — PostCSS 插件入口
// ============================================================

import type { Plugin, PluginCreator, Result, Declaration, RuleChild, ChildNode } from 'postcss';
import type { IeVersion, PostcssOptions, TransformName } from '@ie-compat/shared';
import {
  DEFAULT_IE_TARGET,
  CSS_TRANSFORM_MATRIX,
  ALL_IE_VERSIONS,
} from '@ie-compat/shared';

import { transformOpacity } from './transforms/opacity';
import { transformRgba } from './transforms/rgba';
import { transformRemToPx } from './transforms/rem-to-px';
import { transformFlexbox } from './transforms/flexbox';
import { transformGrid } from './transforms/grid';
import { transformGradient } from './transforms/gradient';
import { transformCalc } from './transforms/calc';
import { transformViewportUnits } from './transforms/viewport-units';
import { transformCustomProperties } from './transforms/custom-props';
import { transformIeHacks } from './transforms/ie-hacks';
import { injectMsPrefixes } from './prefixer';

// 所有转换函数签名: (decl: Declaration, result: Result, version: IeVersion) => void
type TransformFn = (decl: Declaration, result: Result, version: IeVersion, options: PostcssOptions) => void;

/** 转换注册表 */
const TRANSFORM_REGISTRY: Record<TransformName, TransformFn> = {
  opacity:          transformOpacity,
  rgba:             transformRgba,
  rem:              transformRemToPx,
  flexbox:          transformFlexbox,
  grid:             transformGrid,
  gradient:         transformGradient,
  calc:             transformCalc,
  viewportUnits:    transformViewportUnits,
  customProperties: transformCustomProperties,
  ieHacks:          transformIeHacks,
};

/** 默认全部开启的 transform 集合 */
const DEFAULT_TRANSFORMS: TransformName[] = [
  'opacity', 'rgba', 'rem', 'flexbox', 'grid',
  'gradient', 'calc', 'viewportUnits', 'customProperties', 'ieHacks',
];

/** 默认配置 */
const DEFAULT_OPTIONS: Required<PostcssOptions> = {
  ie: DEFAULT_IE_TARGET,
  browsers: '',
  split: false,
  splitOutputDir: 'ie-compat',
  transforms: {},
  rootFontSize: 16,
};

/**
 * 获取需要为目标 IE 版本执行的转换
 */
function getActiveTransforms(
  ieVersion: IeVersion,
  userTransforms: Partial<Record<TransformName, boolean | Record<string, unknown>>>,
): TransformName[] {
  const matrix = CSS_TRANSFORM_MATRIX[ieVersion];
  if (!matrix) return [];

  return DEFAULT_TRANSFORMS.filter((name) => {
    // 用户显式开关优先
    const userSetting = userTransforms[name];
    if (typeof userSetting === 'boolean') return userSetting;
    if (userSetting !== undefined) return true; // 传递了选项对象，视为开启

    // 回退到矩阵判断
    return matrix[name] === true;
  });
}

/**
 * ie-compat PostCSS 插件
 *
 * @example
 * // postcss.config.js
 * import { ieCompatPostcssPlugin } from '@ie-compat/postcss';
 * export default {
 *   plugins: [ieCompatPostcssPlugin({ ie: 9 })]
 * };
 */
const ieCompatPostcssPlugin: PluginCreator<PostcssOptions> = (opts?: PostcssOptions): Plugin => {
  const options: Required<PostcssOptions> = { ...DEFAULT_OPTIONS, ...opts };
  const ieVersion = options.ie;
  const activeTransforms = getActiveTransforms(ieVersion, options.transforms ?? {});

  return {
    postcssPlugin: 'ie-compat-postcss',

    Declaration(decl, { result }) {
      if (!result) return;

      // 按顺序执行每个活跃的转换
      for (const name of activeTransforms) {
        const transformFn = TRANSFORM_REGISTRY[name];
        if (transformFn) {
          transformFn(decl, result, ieVersion, options);
        }
      }
    },

    // Root 级别的处理：处理 @-ms- 前缀和自定义属性等全局规则
    Root(root, { result }) {
      if (!result) return;

      // 注入 -ms- 前缀
      if (activeTransforms.length > 0) {
        injectMsPrefixes(root, ieVersion, options);
      }
    },

    OnceExit(root, { result }) {
      if (!result) return;

      // 如果开启了 split 模式，拆分 CSS 为多个文件
      // 注意：实际的拆分在构建工具插件中完成（通过调用 splitter）
      // 这里只记录信息
      if (options.split) {
        result.messages.push({
          type: 'ie-compat-split',
          plugin: 'ie-compat-postcss',
          ieVersion,
          splitOutputDir: options.splitOutputDir,
        });
      }

      // 输出统计信息
      if (options.ie > 0) {
        const messages = result.messages.filter(
          (m) => m.type === 'warning' && m.plugin === 'ie-compat-postcss',
        );
        if (messages.length > 0) {
          result.warn(
            `[ie-compat] 为目标 IE${options.ie} 转换时产生了 ${messages.length} 条警告，请检查是否需要手动调整`,
            { plugin: 'ie-compat-postcss' } as any,
          );
        }
      }
    },
  };
};

ieCompatPostcssPlugin.postcss = true;

export { ieCompatPostcssPlugin };
export default ieCompatPostcssPlugin;
