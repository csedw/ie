// ============================================================
// @ie-compat/postcss — CSS 自定义属性 (var()) → 静态值
// ============================================================
// 所有 IE 版本（包括 IE11）都不支持 CSS 自定义属性
//
// 降级策略：将 var() 调用解析为静态值
//   1. 在同一样式表中查找对应的 --custom-property 声明
//   2. 替换 var() 为找到的值
//   3. 如果找不到，保留 var() 并发出警告

import type { Declaration, Result, Root } from 'postcss';
import type { IeVersion, PostcssOptions } from '@ie-compat/shared';

/**
 * 从样式表中收集所有自定义属性的定义
 * 返回 Map: --property-name → value
 */
function collectCustomProperties(root: Root): Map<string, string> {
  const props = new Map<string, string>();

  root.walkDecls((decl) => {
    if (decl.prop.startsWith('--')) {
      props.set(decl.prop, decl.value);
    }
  });

  return props;
}

/**
 * 解析 var() 函数调用
 */
function resolveVar(expression: string, customProps: Map<string, string>): string {
  // 匹配 var(--prop-name, fallback)
  const varRe = /var\(\s*(--[^),]+)\s*(?:,\s*([^)]+))?\s*\)/g;

  return expression.replace(varRe, (_match, propName, fallback) => {
    const resolved = customProps.get(propName.trim());
    if (resolved !== undefined) return resolved;
    if (fallback !== undefined) return fallback.trim();
    return _match; // 无法解析，保持原样
  });
}

/**
 * 转换 CSS 自定义属性
 *
 * 第一次遍历：收集所有 --* 声明
 * 第二次遍历：替换所有 var() 调用
 */
export function transformCustomProperties(
  decl: Declaration,
  _result: Result,
  _version: IeVersion,
  _options: PostcssOptions,
): void {
  // 如果这是一个 -- 声明，标记它
  if (decl.prop.startsWith('--')) {
    // 保留原始声明（在某些情况下有用）
    // 不需要额外操作
    return;
  }

  // 检查值中是否有 var() 调用
  if (!decl.value.includes('var(')) return;

  // 收集样式表中的所有自定义属性
  const root = decl.root();
  const customProps = collectCustomProperties(root);

  // 解析 var()
  const resolved = resolveVar(decl.value, customProps);

  if (resolved !== decl.value) {
    // 插入降级声明
    decl.cloneBefore({ value: resolved });
  }
}
