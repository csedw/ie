// ============================================================
// @ie-compat/postcss — rem → px 转换
// ============================================================
// IE6-11 都不原生支持 rem 单位（IE9+ 支持但有些 Bugs）
// 降级策略：将 rem 值转换为 px 并插入为 fallback 声明

import type { Declaration, Result } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';

/**
 * 将 rem 值转换为 px
 *
 * Input:  font-size: 1.5rem;
 * Output: font-size: 24px; font-size: 1.5rem;
 *         (px 在前，现代浏览器会用后面的 rem 覆盖)
 */
export function transformRemToPx(
  decl: Declaration,
  _result: Result,
  _version: IeVersion,
  options: PostcssOptions,
): void {
  const rootFontSize = options.rootFontSize ?? 16;
  const remRe = /(\d*\.?\d+)\s*rem/gi;

  if (!remRe.test(decl.value)) return;

  // 重置 lastIndex
  remRe.lastIndex = 0;

  const newValue = decl.value.replace(remRe, (_match, numStr) => {
    const remValue = parseFloat(numStr);
    if (isNaN(remValue)) return _match;
    const pxValue = remValue * rootFontSize;
    // 保留最多 4 位小数，清理多余的 0
    return parseFloat(pxValue.toFixed(4)) + 'px';
  });

  // 把 px 版本放在前面，rem 原版放在后面（级联优先用 rem）
  decl.cloneBefore({ value: newValue });
}
