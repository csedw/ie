// ============================================================
// @ie-compat/postcss — calc() 静态解析
// ============================================================
// IE6-9 不支持 calc() 表达式
// IE10-11 原生支持 calc()
//
// 降级策略：在构建时静态计算 calc() 表达式的值
// 前提：calc 中的变量都是编译时可确定的
// 如果包含 CSS 自定义属性（var()），跳过并发出警告

import type { Declaration, Result } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';

/**
 * 将 calc() 转换为静态值
 *
 * Input:  width: calc(100% - 20px);
 * Output: width: calc(100% - 20px); /* fallback: width: auto; （无法静态计算百分比） * /
 */
export function transformCalc(
  decl: Declaration,
  result: Result,
  version: IeVersion,
  _options: PostcssOptions,
): void {
  // IE10+ 原生支持
  if (version >= 10) return;

  const value = decl.value;
  if (!value.includes('calc(')) return;

  // 提取所有 calc() 表达式
  const calcRe = /calc\(([^)]+)\)/gi;
  let hasPercent = false;
  let hasVar = false;

  calcRe.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = calcRe.exec(value)) !== null) {
    const expression = match[1].trim();

    // 检查是否包含百分比
    if (expression.includes('%')) {
      hasPercent = true;
    }

    // 检查是否包含 var()
    if (expression.includes('var(')) {
      hasVar = true;
    }

    // 尝试计算纯数值表达式
    try {
      const resolved = evaluateExpression(expression, hasPercent);
      if (resolved !== null) {
        // 插入降级声明
        const fallbackValue = value.replace(match[0], resolved);
        decl.cloneBefore({ value: fallbackValue });
      }
    } catch {
      // 无法计算
    }
  }

  if (hasPercent) {
    result.warn(
      `[ie-compat] calc() 包含百分比值，无法在构建时完全解析。` +
      `IE9 及以下将使用原始值（可能不正确）。建议为 IE 提供固定值。`,
      { node: decl },
    );
  }

  if (hasVar) {
    result.warn(
      `[ie-compat] calc() 包含 var() 变量，无法静态解析。` +
      `IE 将使用原始值。`,
      { node: decl },
    );
  }
}

/**
 * 尝试计算简单的数学表达式
 */
function evaluateExpression(expr: string, hasPercent: boolean): string | null {
  // 只处理纯数值的表达式
  // 例如: calc(20px + 10px) → 30px
  // 例如: calc(100% - 30px) → 无法处理

  // 归一化空格
  const normalized = expr.replace(/\s+/g, '');

  // 如果包含百分比，无法在构建时静态解析
  if (hasPercent) return null;

  // 尝试匹配: 数值 + 单位 + 运算符 + 数值 + 单位
  const re = /^([+-]?\d*\.?\d+)(px|em|rem|vh|vw|vmin|vmax|%)\s*([+\-*\/])\s*([+-]?\d*\.?\d+)(px|em|rem|vh|vw|vmin|vmax|%)$/;
  const m = normalized.match(re);

  if (!m) return null;

  const val1 = parseFloat(m[1]);
  const unit1 = m[2];
  const op = m[3];
  const val2 = parseFloat(m[4]);
  const unit2 = m[5];

  // 单位不同无法直接计算
  if (unit1 !== unit2) return null;

  let result: number;
  switch (op) {
    case '+': result = val1 + val2; break;
    case '-': result = val1 - val2; break;
    case '*': result = val1 * val2; break;
    case '/': if (val2 === 0) return null; result = val1 / val2; break;
    default: return null;
  }

  return result + unit1;
}
