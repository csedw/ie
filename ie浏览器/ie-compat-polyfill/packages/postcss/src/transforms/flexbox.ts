// ============================================================
// @ie-compat/postcss — Flexbox 降级
// ============================================================
// IE6-9 不支持 flexbox，需要降级为 table 或 inline-block 布局
// IE10-11 支持 2012 过渡语法（带 -ms- 前缀），由 prefixer.ts 处理
//
// 降级策略（IE9及以下）：
//   display: flex → display: table → 子元素 table-cell
//   flex-direction: row → 正常 table 布局
//   flex-direction: column → 拆成独立 block 元素（失去弹性）
//   justify-content → text-align
//   align-items → vertical-align
//   flex-wrap → 无法自动转换，发出警告

import type { Declaration, Result } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';

export function transformFlexbox(
  decl: Declaration,
  result: Result,
  version: IeVersion,
  _options: PostcssOptions,
): void {
  // IE10-11 由 prefixer.scss 处理 -ms- 前缀
  // 这里只处理 IE9 及以下
  if (version > 9) return;

  const parent = decl.parent;

  switch (decl.prop) {
    case 'display': {
      const value = decl.value.toLowerCase().trim();

      if (value === 'flex') {
        // 转换为 table 布局
        decl.cloneBefore({ prop: 'display', value: 'table' });
        decl.cloneBefore({ prop: 'width', value: '100%' });

        // 标记父容器
        if (parent && parent.type === 'rule') {
          // 对所有直接子元素附加 table-cell 规则
          const selector = parent.selector;
          if (selector) {
            result.warn(
              `[ie-compat] 将 "${selector}" 的 flex 布局降级为 table 布局。` +
              `flex 子元素需手动添加 display: table-cell。复杂的 flex 布局可能需要手动调整。`,
              { node: decl },
            );
          }
        }
      } else if (value === 'inline-flex') {
        decl.cloneBefore({ prop: 'display', value: 'inline-table' });
        decl.cloneBefore({ prop: 'width', value: 'auto' });

        if (parent && parent.type === 'rule') {
          result.warn(
            `[ie-compat] 将 inline-flex 降级为 inline-table，子元素需手动处理。`,
            { node: decl },
          );
        }
      }
      break;
    }

    case 'flex-direction': {
      if (decl.value === 'column' || decl.value === 'column-reverse') {
        if (parent && parent.type === 'rule') {
          result.warn(
            `[ie-compat] flex-direction: ${decl.value} 在 IE9 table 降级中无法完美模拟，` +
            `子元素将被堆叠为 block 元素。建议手动检查布局。`,
            { node: decl },
          );
        }
      }
      break;
    }

    case 'justify-content': {
      // 降级为 text-align
      const alignMap: Record<string, string> = {
        'flex-start':    'left',
        'flex-end':      'right',
        'center':        'center',
        'space-between': 'justify', // IE 不完全支持 text-align: justify
        'space-around':  'center',   // 降级为居中
      };
      const fallback = alignMap[decl.value] || 'left';
      decl.cloneBefore({ prop: 'text-align', value: fallback });
      break;
    }

    case 'align-items': {
      // 降级为 vertical-align
      const valignMap: Record<string, string> = {
        'flex-start': 'top',
        'flex-end':   'bottom',
        'center':     'middle',
        'stretch':    'middle',
        'baseline':   'baseline',
      };
      const fallback = valignMap[decl.value] || 'middle';
      decl.cloneBefore({ prop: 'vertical-align', value: fallback });
      break;
    }

    case 'flex-wrap': {
      if (decl.value === 'wrap' || decl.value === 'wrap-reverse') {
        result.warn(
          `[ie-compat] flex-wrap 无法在 IE9 table 布局中自动降级。` +
          `所有子元素将保持在一行内。请考虑在 IE 下修改布局策略。`,
          { node: decl },
        );
      }
      break;
    }

    default:
      // flex-grow, flex-shrink, flex-basis, flex, order, align-self, align-content
      // 在 table 降级中难以处理，忽略但发出温和提醒
      break;
  }
}
