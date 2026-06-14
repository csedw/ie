// ============================================================
// @ie-compat/postcss — Gradient 降级
// ============================================================
// IE6-9 不支持 CSS 渐变，需要用 IE 专有 filter 实现
// IE10+ 原生支持 linear-gradient 和 radial-gradient
//
// linear-gradient → filter: progid:DXImageTransform.Microsoft.gradient
// 限制：IE filter 只支持两种颜色的水平/垂直渐变
//
// 实现策略：
//   - 双色线性渐变 → 转换
//   - 多色或径向渐变 → 提取首尾颜色做近似降级
//   - 角度渐变 → 映射到水平/垂直

import type { Declaration, Result } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';

export function transformGradient(
  decl: Declaration,
  result: Result,
  version: IeVersion,
  _options: PostcssOptions,
): void {
  // IE10+ 原生支持
  if (version >= 10) return;

  const value = decl.value.toLowerCase();

  // 检查是否包含 gradient
  if (!value.includes('gradient') && !value.includes('linear-gradient') && !value.includes('radial-gradient')) {
    return;
  }

  // 解析 linear-gradient
  const linearMatch = value.match(
    /linear-gradient\(\s*(?:to\s+(top|bottom|left|right)|(\d+)deg|(?:from\s+)?)?\s*,?\s*(#[a-fA-F0-9]{3,8}|rgba?\([^)]+\))\s*,?\s*(#[a-fA-F0-9]{3,8}|rgba?\([^)]+\))/i,
  );

  if (linearMatch) {
    const direction = linearMatch[1] || '';
    const angle = linearMatch[2] ? parseInt(linearMatch[2], 10) : 0;
    const color1 = normalizeColor(linearMatch[3]);
    const color2 = normalizeColor(linearMatch[4]);

    if (color1 && color2) {
      // 确定渐变方向
      let gradientType = 0; // 0=水平, 1=垂直

      // to top → 垂直从下到上
      if (direction === 'top' || direction === 'bottom') gradientType = 1;
      // to left/to right → 水平
      else if (direction === 'left' || direction === 'right') gradientType = 0;
      // 角度：0deg=从下到上(垂直), 90deg=从左到右(水平)
      else if (linearMatch[2]) {
        if (angle % 180 === 0) gradientType = 1;  // 垂直
        else gradientType = 0;                       // 水平
      }

      decl.after({
        prop: 'filter',
        value: `progid:DXImageTransform.Microsoft.gradient(startColorstr=${color1}, endColorstr=${color2}, GradientType=${gradientType})`,
      });
    } else {
      result.warn(
        `[ie-compat] 无法解析 gradient 中的颜色。已保留原声明，IE6-9 将不显示渐变。`,
        { node: decl },
      );
    }
  } else if (value.includes('radial-gradient')) {
    // 径向渐变：提取颜色做简单的水平渐变降级
    const colorMatch = value.match(
      /radial-gradient\([^)]*?(#[a-fA-F0-9]{3,8}|rgba?\([^)]+\))\s*,?\s*(#[a-fA-F0-9]{3,8}|rgba?\([^)]+\))/i,
    );
    if (colorMatch) {
      const c1 = normalizeColor(colorMatch[1]);
      const c2 = normalizeColor(colorMatch[2]);
      if (c1 && c2) {
        decl.after({
          prop: 'filter',
          value: `progid:DXImageTransform.Microsoft.gradient(startColorstr=${c1}, endColorstr=${c2}, GradientType=1)`,
        });
      }
    }
    result.warn(
      `[ie-compat] radial-gradient 在 IE6-9 中不支持，已用近似线性渐变替代。`,
      { node: decl },
    );
  }
}

/**
 * 将颜色值标准化为 ARGB 十六进制格式
 */
function normalizeColor(color: string): string | null {
  color = color.trim();

  // #RGB → #RRGGBB
  if (/^#[0-9a-fA-F]{3}$/.test(color)) {
    const r = color[1];
    const g = color[2];
    const b = color[3];
    return '#FF' + r + r + g + g + b + b;
  }

  // #RRGGBB → #FFRRGGBB (添加不透明 alpha)
  if (/^#[0-9a-fA-F]{6}$/.test(color)) {
    return '#FF' + color.slice(1);
  }

  // #AARRGGBB → 保持不变
  if (/^#[0-9a-fA-F]{8}$/.test(color)) {
    return color;
  }

  // rgb(r, g, b) → #FFRRGGBB
  const rgbMatch = color.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10).toString(16).padStart(2, '0');
    const g = parseInt(rgbMatch[2], 10).toString(16).padStart(2, '0');
    const b = parseInt(rgbMatch[3], 10).toString(16).padStart(2, '0');
    return '#FF' + r + g + b;
  }

  // rgba(r, g, b, a)
  const rgbaMatch = color.match(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.]+)\s*\)/);
  if (rgbaMatch) {
    const r = parseInt(rgbaMatch[1], 10).toString(16).padStart(2, '0');
    const g = parseInt(rgbaMatch[2], 10).toString(16).padStart(2, '0');
    const b = parseInt(rgbaMatch[3], 10).toString(16).padStart(2, '0');
    const a = Math.round(parseFloat(rgbaMatch[4]) * 255).toString(16).padStart(2, '0');
    return '#' + a + r + g + b;
  }

  // 命名颜色 → 简单处理：返回白色
  return null;
}
