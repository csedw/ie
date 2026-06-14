// ============================================================
// @ie-compat/postcss — rgba() → hex + filter 转换
// ============================================================
// IE6-8 不支持 rgba()，IE9 只支持部分场景
// 降级策略：
//   1. 提取 RGB 分量生成 #rrggbb 作为纯色底色
//   2. 添加 filter: progid:DXImageTransform.Microsoft.gradient 实现半透明效果
//
// Input:  background: rgba(255, 0, 0, 0.5);
// Output: background: #ff0000;
//         filter: progid:DXImageTransform.Microsoft.gradient(
//           startColorstr=#80ff0000, endColorstr=#80ff0000
//         );

import type { Declaration, Result } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';
import valueParser from 'postcss-value-parser';

/**
 * 将整数转为两位十六进制字符串
 */
function toHex(n: number): string {
  const hex = Math.max(0, Math.min(255, n)).toString(16);
  return hex.length === 1 ? '0' + hex : hex;
}

/**
 * 将 alpha (0-1) 转为 ARGB 十六进制 (00-FF)
 */
function alphaToHex(a: number): string {
  const hex = Math.round(a * 255).toString(16);
  return hex.length === 1 ? '0' + hex : hex;
}

/**
 * 解析为小数的 rgba 函数值
 * 返回 [r, g, b, a] 或 null
 */
function parseRgba(value: string): [number, number, number, number] | null {
  const re = /rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.]+)\s*\)/i;
  const m = value.match(re);
  if (!m) return null;
  return [
    parseInt(m[1], 10),
    parseInt(m[2], 10),
    parseInt(m[3], 10),
    parseFloat(m[4]),
  ];
}

/**
 * 转换 rgba 声明
 */
export function transformRgba(
  decl: Declaration,
  _result: Result,
  _version: IeVersion,
  _options: PostcssOptions,
): void {
  const parsed = valueParser(decl.value);

  let hasRgba = false;
  let modified = false;

  parsed.walk((node) => {
    if (node.type !== 'function' || node.value !== 'rgba') return;

    const args = node.nodes;
    if (!args || args.length < 4) return;

    // 提取参数值
    const r = parseInt(getNodeValue(args[0]), 10);
    const g = parseInt(getNodeValue(args[1]), 10);
    const b = parseInt(getNodeValue(args[2]), 10);
    const a = parseFloat(getNodeValue(args[3]));

    if (isNaN(r) || isNaN(g) || isNaN(b) || isNaN(a)) return;
    if (a >= 1) {
      // alpha = 1，直接转换为 rgb()
      node.value = 'rgb';
      node.nodes = node.nodes.slice(0, 3);
      hasRgba = true;
      modified = true;
      return;
    }
    if (a <= 0) {
      // alpha = 0，使用 transparent
      // 保持 rgba 不变，在背景色上单独处理
      return;
    }

    hasRgba = true;
    modified = true;

    // 生成 IE 兼容的纯色底色 (#rrggbb)
    // 计算底色：在白色背景上混合 → 对于不支持半透明的 IE 这是最佳降级
    const bgR = Math.round(r * a + 255 * (1 - a));
    const bgG = Math.round(g * a + 255 * (1 - a));
    const bgB = Math.round(b * a + 255 * (1 - a));
    const fallbackHex = '#' + toHex(bgR) + toHex(bgG) + toHex(bgB);

    // 同时在原声明前插入纯色降级
    decl.before({
      prop: decl.prop,
      value: decl.value.replace(/rgba\([^)]+\)/i, fallbackHex),
      raws: { ...decl.raws },
    });

    // 生成 IE gradient filter 实现半透明
    const argbHex = '#' + alphaToHex(a) + toHex(r) + toHex(g) + toHex(b);

    decl.after({
      prop: 'filter',
      value: `progid:DXImageTransform.Microsoft.gradient(startColorstr=${argbHex}, endColorstr=${argbHex})`,
    });
  });

  if (modified && hasRgba) {
    decl.value = valueParser.stringify(parsed);
  }
}

/** 从 valueParser 节点获取字符串值 */
function getNodeValue(node: valueParser.Node): string {
  if (node.type === 'word') return node.value;
  if (node.type === 'string') return node.value;
  return valueParser.stringify(node);
}
