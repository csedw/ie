// ============================================================
// @ie-compat/postcss — Grid 降级
// ============================================================
// IE10-11: 使用 -ms-grid 旧版语法（由 prefixer.ts 处理）
// IE9及以下: 降级为 float/table 布局
//
// 简单 grid 降级策略：
//   grid-template-columns: repeat(3, 1fr) → 子元素 width: 33.33%; float: left;
//   grid-gap → margin/padding
//
// 复杂 grid 布局（auto-fit, minmax 等）发出警告

import type { Declaration, Result } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';

export function transformGrid(
  decl: Declaration,
  result: Result,
  version: IeVersion,
  _options: PostcssOptions,
): void {
  // IE10-11 由 prefixer.ts 处理 -ms-grid
  if (version >= 10) return;

  const parent = decl.parent;

  switch (decl.prop) {
    case 'display': {
      const value = decl.value.toLowerCase().trim();
      if (value === 'grid') {
        // IE9: grid → table 降级（比 float 更可靠）
        decl.cloneBefore({ prop: 'display', value: 'table' });
        decl.cloneBefore({ prop: 'width', value: '100%' });

        if (parent && parent.type === 'rule') {
          result.warn(
            `[ie-compat] 将 CSS Grid 降级为 table 布局 (IE9)。` +
            `子元素需手动添加 display: table-cell。推荐为 IE 单独写简化布局。`,
            { node: decl },
          );
        }
      } else if (value === 'inline-grid') {
        decl.cloneBefore({ prop: 'display', value: 'inline-table' });
        result.warn(
          `[ie-compat] inline-grid 降级为 inline-table (IE9)。`,
          { node: decl },
        );
      }
      break;
    }

    case 'grid-template-columns': {
      // 尝试生成 float 宽度
      const cols = decl.value
        .split(/\s+/)
        .filter((s) => s.trim());

      if (cols.length > 0 && parent && parent.type === 'rule') {
        const percentages = cols.map((col) => {
          if (col.endsWith('fr')) {
            const num = parseFloat(col);
            return (100 / parseFloat(decl.value) || 100 / cols.length);
          }
          if (col.includes('%') || col.includes('px')) return col;
          if (col === 'auto') return 'auto';
          // 等分处理
          return (100 / cols.length).toFixed(2) + '%';
        });

        result.warn(
          `[ie-compat] grid-template-columns 降级为 float 布局建议。` +
          `建议列宽: ${percentages.join(', ')}`,
          { node: decl },
        );
      }
      break;
    }

    case 'grid-gap':
    case 'gap': {
      // 降级为 margin
      const values = decl.value.split(/\s+/);
      if (values.length >= 1) {
        result.warn(
          `[ie-compat] grid-gap 在 IE9 中无法直接支持，请为子元素添加 margin 替代。`,
          { node: decl },
        );
      }
      break;
    }

    default:
      break;
  }
}
