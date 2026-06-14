// ============================================================
// @ie-compat/runtime — HTML5 Shiv (IE6-8)
// ============================================================
// 在 IE6-8 中创建 HTML5 语义元素，使它们可以被正确选择器和样式化
// 同时挂载基本样式（block 元素）

import { HTML5_ELEMENTS } from '@ie-compat/shared';

/**
 * HTML5 Shiv — 必须在 <body> 解析之前执行
 * 通过 createElement 让 IE6-8 识别 HTML5 标签
 */
export function html5shiv(): void {
  if (typeof document === 'undefined') return;

  // IE6-8 的 createElement 在创建不认识的元素后，
  // 该元素的子元素中相同类型的标签也会被正确解析
  const frag = document.createDocumentFragment
    ? document.createDocumentFragment()
    : null;

  for (const el of HTML5_ELEMENTS) {
    const elem = document.createElement(el);
    if (frag) {
      frag.appendChild(elem);
    }
  }

  // 注入默认样式：HTML5 元素设置为 block
  if (document.head) {
    const style = document.createElement('style');
    style.type = 'text/css';
    style.textContent = HTML5_ELEMENTS.join(',') +
      // 这里列出的是 HTML5 block 级元素
      '{display:block}' +
      // 有些 HTML5 元素不是 block 的，用单独规则修正
      'bdi,data,datalist,mark,meter,output,picture,progress,time{display:inline}';
    // 使用 insertBefore 确保在用户样式之前
    const firstStyle = document.head.querySelector('style,link');
    if (firstStyle) {
      document.head.insertBefore(style, firstStyle);
    } else {
      document.head.appendChild(style);
    }
  }
}

// 立即执行（当作为独立脚本引入时）
if (
  typeof window !== 'undefined' &&
  typeof navigator !== 'undefined' &&
  /MSIE [6-8]\./.test(navigator.userAgent)
) {
  html5shiv();
}
