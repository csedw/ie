// ============================================================
// @ie-compat/postcss — IE 特有 Hacks
// ============================================================
// 对 IE6-8 添加 hasLayout 触发和其他兼容 hack
//
// 主要处理：
//   1. display: inline-block → IE6-7 需要 *display: inline; *zoom: 1;
//   2. 对 float 元素添加 display: inline (IE6 双倍 margin bug)
//   3. min-height / min-width → IE6 用 height/width 替代
//   4. overflow: visible → IE6-7 需要 zoom: 1 触发 hasLayout

import type { Declaration, Result } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';

export function transformIeHacks(
  decl: Declaration,
  _result: Result,
  version: IeVersion,
  _options: PostcssOptions,
): void {
  if (version > 8) return;

  const value = decl.value.toLowerCase();

  switch (decl.prop) {
    case 'display': {
      // IE6-7 inline-block hack
      if (value === 'inline-block' && version <= 7) {
        decl.after({ prop: '*display', value: 'inline' });
        decl.after({ prop: '*zoom', value: '1' });
      }
      // IE8 inline-block 原生支持，但有时需要 hasLayout
      if (value === 'inline-block' && version === 8) {
        decl.after({ prop: 'zoom', value: '1' });
      }
      break;
    }

    case 'min-height': {
      if (version <= 6) {
        // IE6 不识别 min-height，用 height 替代
        decl.cloneBefore({ prop: 'height', value: decl.value });
        // _height hack：内容溢出时自动撑开
        decl.after({ prop: '_height', value: 'auto' });
      }
      break;
    }

    case 'min-width': {
      if (version <= 6) {
        decl.cloneBefore({ prop: 'width', value: decl.value });
      }
      break;
    }

    case 'overflow': {
      if (version <= 7) {
        // 触发 hasLayout，修复 overflow:hidden 失效问题
        decl.after({ prop: 'zoom', value: '1' });
      }
      break;
    }

    case 'float': {
      if (version <= 6) {
        // IE6 双倍 margin bug：对 float 方向同向的 margin 会翻倍
        // 通过添加 display: inline 修复
        decl.after({ prop: '_display', value: 'inline' });
      }
      break;
    }

    case 'position': {
      if (value === 'fixed' && version <= 6) {
        // IE6 不支持 position: fixed
        // 发出警告，无法自动修复
        _result.warn(
          `[ie-compat] IE6 不支持 position: fixed，已降级为 position: absolute。请使用 JS 模拟 fixed 或手动处理。`,
          { node: decl },
        );
        decl.cloneBefore({ prop: 'position', value: 'absolute' });
      }
      break;
    }

    default:
      break;
  }
}
