// ============================================================
// @ie-compat/postcss — opacity → filter 转换
// ============================================================
// IE6-8 不支持 opacity 属性，需要用 filter: alpha(opacity=xx) 替代
// IE8 需要用 -ms-filter 而不是 filter
// IE9+ 原生支持 opacity

import type { Declaration, Result } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';

/**
 * 将 opacity 声明转换为 IE6-8 兼容写法
 *
 * Input:  opacity: 0.5;
 * Output: opacity: 0.5; filter: alpha(opacity=50);
 */
export function transformOpacity(
  decl: Declaration,
  _result: Result,
  _version: IeVersion,
  _options: PostcssOptions,
): void {
  if (decl.prop !== 'opacity') return;

  const value = parseFloat(decl.value);
  if (isNaN(value)) return;

  // 计算 alpha 值 (0-100)
  const alphaValue = Math.round(value * 100);

  // IE8 使用 -ms-filter，IE6-7 使用 filter
  // 同时写两个以确保覆盖
  decl.after({
    prop: 'filter',
    value: `alpha(opacity=${alphaValue})`,
  });

  // IE8 的 -ms-filter 需要引号
  decl.after({
    prop: '-ms-filter',
    value: `"progid:DXImageTransform.Microsoft.Alpha(Opacity=${alphaValue})"`,
  });
}
