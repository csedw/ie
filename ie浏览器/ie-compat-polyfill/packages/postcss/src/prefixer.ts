// ============================================================
// @ie-compat/postcss — -ms- 前缀注入
// ============================================================
// 为 IE 所需的 CSS 属性添加 -ms- 前缀
// 这是一个轻量版的 autoprefixer（只针对 IE）

import type { Root, Rule, Declaration } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';

/** 需要 -ms- 前缀的属性映射（按 IE 版本） */
const MS_PREFIX_MAP: Record<string, string[]> = {
  // Flexbox (IE10-11 使用 2012 过渡语法)
  'display:flex':          ['-ms-flexbox'],
  'display:inline-flex':   ['-ms-inline-flexbox'],
  'flex-direction':        ['-ms-flex-direction'],
  'flex-wrap':             ['-ms-flex-wrap'],
  'flex-flow':             ['-ms-flex-flow'],
  'flex-grow':             ['-ms-flex-positive'],
  'flex-shrink':           ['-ms-flex-negative'],
  'flex-basis':            ['-ms-flex-preferred-size'],
  'flex':                  ['-ms-flex'],
  'order':                 ['-ms-flex-order'],
  'justify-content':       ['-ms-flex-pack'],
  'align-items':           ['-ms-flex-align'],
  'align-self':            ['-ms-flex-item-align'],
  'align-content':         ['-ms-flex-line-pack'],

  // Grid (IE10-11 使用旧版 -ms-grid 语法)
  'grid-template-columns': ['-ms-grid-columns'],
  'grid-template-rows':    ['-ms-grid-rows'],
  'grid-column':           ['-ms-grid-column'],
  'grid-column-span':      ['-ms-grid-column-span'],
  'grid-row':              ['-ms-grid-row'],
  'grid-row-span':         ['-ms-grid-row-span'],
  'grid-column-start':     ['-ms-grid-column'],
  'grid-column-end':       ['-ms-grid-column-span'],
  'grid-row-start':        ['-ms-grid-row'],
  'grid-row-end':          ['-ms-grid-row-span'],

  // Transform (IE9 用 -ms-transform)
  'transform':             ['-ms-transform'],
  'transform-origin':      ['-ms-transform-origin'],

  // 其他
  'user-select':           ['-ms-user-select'],
  'overflow-x':            ['-ms-overflow-x'],
  'overflow-y':            ['-ms-overflow-y'],
  'scroll-snap-type':      ['-ms-scroll-snap-type'],
  'scroll-snap-points-x':  ['-ms-scroll-snap-points-x'],
  'scroll-snap-points-y':  ['-ms-scroll-snap-points-y'],
  'hyphens':               ['-ms-hyphens'],
  'text-size-adjust':      ['-ms-text-size-adjust'],
  'touch-action':          ['-ms-touch-action'],
  'text-overflow':         ['-ms-text-overflow'],
  'word-break':            ['-ms-word-break'],
  'writing-mode':          ['-ms-writing-mode'],
};

/** 映射属性值也需转换的属性 */
const MS_VALUE_MAP: Record<string, Record<string, string>> = {
  display: {
    'flex': '-ms-flexbox',
    'inline-flex': '-ms-inline-flexbox',
    'grid': '-ms-grid',
    'inline-grid': '-ms-inline-grid',
  },
};

/** 需要 -ms- 值前缀的值映射 */
const MS_VALUE_PREFIX_MAP: Record<string, Record<string, string>> = {
  'justify-content': {
    'flex-start':       'start',
    'flex-end':         'end',
    'space-between':    'justify',
    'space-around':     'distribute',
    'space-evenly':     'distribute',
    'stretch':          'stretch',
    'center':           'center',
  },
  'align-items': {
    'flex-start':       'start',
    'flex-end':         'end',
  },
  'align-self': {
    'flex-start':       'start',
    'flex-end':         'end',
  },
  'align-content': {
    'flex-start':       'start',
    'flex-end':         'end',
    'space-between':    'justify',
    'space-around':     'distribute',
    'space-evenly':     'distribute',
  },
};

/**
 * 为指定的 IE 版本注入 -ms- 前缀
 */
export function injectMsPrefixes(
  root: Root,
  ieVersion: IeVersion,
  _options: PostcssOptions,
): void {
  // IE9: transform, overflow 等
  // IE10-11: flexbox, grid
  const needFlex = ieVersion >= 10;
  const needTransform = ieVersion >= 9 && ieVersion <= 9;
  const needGrid = ieVersion >= 10;

  root.walkRules((rule: Rule) => {
    rule.walkDecls((decl: Declaration) => {
      // 检查属性前缀映射
      const prefixes = MS_PREFIX_MAP[decl.prop];
      if (prefixes) {
        // 只对需要的版本添加前缀
        const isFlex = decl.prop.includes('flex');
        const isGrid = decl.prop.includes('grid');
        const isTransform = decl.prop === 'transform' || decl.prop === 'transform-origin';

        if (
          (isFlex && needFlex) ||
          (isGrid && needGrid) ||
          (isTransform && needTransform) ||
          (!isFlex && !isGrid && !isTransform) // 其他属性
        ) {
          for (const prefix of prefixes) {
            // 检查该前缀是否已存在
            const hasPrefix = rule.some(
              (node) =>
                node.type === 'decl' &&
                (node as Declaration).prop === prefix,
            );
            if (!hasPrefix) {
              decl.cloneBefore({ prop: prefix, value: decl.value });
            }
          }
        }
      }

      // 检查属性值前缀映射 (如 justify-content: flex-start → -ms-flex-pack: start)
      const valueMap = MS_VALUE_PREFIX_MAP[decl.prop];
      if (valueMap && needFlex) {
        const msValue = valueMap[decl.value];
        if (msValue) {
          const msProp = MS_PREFIX_MAP[decl.prop]?.[0];
          if (msProp) {
            const hasMsProp = rule.some(
              (node) =>
                node.type === 'decl' &&
                (node as Declaration).prop === msProp &&
                (node as Declaration).value === msValue,
            );
            if (!hasMsProp) {
              decl.cloneBefore({ prop: msProp, value: msValue });
            }
          }
        }
      }

      // 检查属性值替换映射 (如 display: flex → display: -ms-flexbox)
      if (needFlex) {
        const valueReplace = MS_VALUE_MAP[decl.prop];
        if (valueReplace) {
          const msValue = valueReplace[decl.value];
          if (msValue) {
            decl.cloneBefore({ prop: decl.prop, value: msValue });
          }
        }
      }
    });
  });
}
