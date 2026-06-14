// ============================================================
// @ie-compat/postcss — 视口单位 (vw/vh/vmin/vmax) → px 转换
// ============================================================
// IE6-10 不支持 vw/vh/vmin/vmax
// IE11 部分支持（不支持 vmin/vmax）
//
// 降级策略：生成 px fallback
//   1. 如果有明确的 root font-size → 基于假设的视口尺寸计算 px
//   2. 默认假设视口宽度 1024px, 高度 768px（桌面端常见值）
//   3. vw → width-based px, vh → height-based px
//
// 同时会在运行时通过 JS 更新实际的 vw/vh 值（见 runtime/css3.ts）

import type { Declaration, Result } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';

/** 默认假设视口尺寸 */
const DEFAULT_VIEWPORT = { width: 1024, height: 768 };

export function transformViewportUnits(
  decl: Declaration,
  result: Result,
  version: IeVersion,
  _options: PostcssOptions,
): void {
  // IE11 原生支持 vw/vh
  if (version >= 11) return;

  const value = decl.value;
  const hasViewportUnit = /(\d*\.?\d+)\s*(vw|vh|vmin|vmax)/i.test(value);
  if (!hasViewportUnit) return;

  const vpRe = /(\d*\.?\d+)\s*(vw|vh|vmin|vmax)/gi;
  let match: RegExpExecArray | null;

  let pxValue = value;

  while ((match = vpRe.exec(value)) !== null) {
    const num = parseFloat(match[1]);
    const unit = match[2].toLowerCase();

    let px: number;
    switch (unit) {
      case 'vw':   px = (num / 100) * DEFAULT_VIEWPORT.width; break;
      case 'vh':   px = (num / 100) * DEFAULT_VIEWPORT.height; break;
      case 'vmin': px = (num / 100) * Math.min(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height); break;
      case 'vmax': px = (num / 100) * Math.max(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height); break;
      default: px = num;
    }

    pxValue = pxValue.replace(match[0], parseFloat(px.toFixed(4)) + 'px');
  }

  // 插入 px fallback
  decl.cloneBefore({ value: pxValue });

  result.warn(
    `[ie-compat] 视口单位已转为 px 静态值（基于 ${DEFAULT_VIEWPORT.width}x${DEFAULT_VIEWPORT.height} 视口）。` +
    `运行时将通过 JS 更新实际值。`,
    { node: decl },
  );
}
