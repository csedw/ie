// ============================================================
// @ie-compat/runtime — IE 版本检测
// ============================================================
// 此文件会被构建为内联脚本注入到 HTML <head> 中。
// 大小目标：<500 字节

import type { IeVersion, IeCompatGlobal } from '@ie-compat/shared';

/**
 * 基于 navigator.userAgent 检测 IE 版本
 * 返回 6-11 表示 IE 版本，0 表示非 IE 浏览器
 *
 * 检测逻辑：
 * - IE11:  "Trident/7.0; rv:11.0" （不再有 MSIE 标记）
 * - IE10:  "MSIE 10.0; Trident/6.0"
 * - IE9:   "MSIE 9.0; Trident/5.0"
 * - IE8:   "MSIE 8.0; Trident/4.0"
 * - IE7:   "MSIE 7.0"
 * - IE6:   "MSIE 6.0"
 */
export function detectIE(): IeVersion {
  // 在 SSR / Worker 等没有 navigator 的环境中返回 0
  if (typeof navigator === 'undefined') return 0;

  const ua = navigator.userAgent;

  // IE11: Trident/7.0 且没有 MSIE
  if (/Trident\/7\./.test(ua)) return 11;
  if (/Trident\/6\./.test(ua)) return 10;
  if (/Trident\/5\./.test(ua)) return 9;
  if (/Trident\/4\./.test(ua)) return 8;

  // IE6-7: 只有 MSIE 标记
  const msie = ua.match(/MSIE\s(\d+)\./);
  if (msie) {
    const v = parseInt(msie[1], 10);
    if (v >= 6 && v <= 11) return v as IeVersion;
  }

  // IE11 兼容模式下也可能出现 MSIE 7.0 + Trident/7.0 的组合
  // 这种情况已被上面的 Trident/7 捕获

  return 0;
}

/**
 * 在 window 上设置全局 IE 兼容状态
 */
export function initIeCompatGlobal(debug?: boolean): IeCompatGlobal {
  const version = detectIE();
  const global: IeCompatGlobal = {
    version,
    loaded: { es5: false, es6: false, es7: false, dom: false, css3: false, html5: false },
    debug,
  };

  // 挂载到全局
  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).__IE_COMPAT__ = global;
  }

  return global;
}

/**
 * 获取已初始化的 IE 兼容全局状态（从 window 读取）
 */
export function getIeCompatGlobal(): IeCompatGlobal | null {
  if (typeof window === 'undefined') return null;
  return ((window as unknown as Record<string, unknown>).__IE_COMPAT__ as IeCompatGlobal) ?? null;
}

/**
 * 生成压缩版的内联检测脚本源码
 * 此函数用于构建插件将检测脚本注入 HTML
 */
export function generateInlineDetectScript(): string {
  // 手动压缩版 — 去掉 import、类型标注、多余空白
  return (
    '(function(){if(typeof navigator==="undefined")return;' +
    'var ua=navigator.userAgent;var ie=0;' +
    'if(/Trident\\/7\\./.test(ua))ie=11;' +
    'else if(/Trident\\/6\\./.test(ua))ie=10;' +
    'else if(/Trident\\/5\\./.test(ua))ie=9;' +
    'else if(/Trident\\/4\\./.test(ua))ie=8;' +
    'else{var m=ua.match(/MSIE\\s(\\d+)\\./);if(m)ie=parseInt(m[1],10);}' +
    'window.__IE_COMPAT__={version:ie,loaded:{es5:!1,es6:!1,es7:!1,dom:!1,css3:!1,html5:!1},debug:!1};' +
    // HTML5 shiv for IE6-8: create HTML5 elements before body parsing
    'if(ie&&ie<=8){' +
    'var el="abbr,article,aside,audio,bdi,canvas,data,datalist,details,dialog,figcaption,figure,footer,header,hgroup,main,mark,meter,nav,output,picture,progress,section,summary,template,time,video";' +
    'var arr=el.split(",");for(var i=0;i<arr.length;i++)document.createElement(arr[i]);' +
    '}' +
    '})();'
  );
}
