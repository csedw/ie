// ============================================================
// @ie-compat/runtime — Web API Polyfills
// ============================================================
// 为 IE 提供现代浏览器 Web API

// Fetch API (所有IE都不支持)
import 'whatwg-fetch';

// URL / URLSearchParams API
import 'url-polyfill';

// DOM API polyfills — 内联实现以便 tree-shaking

// ---- Element.prototype.classList (IE9 及以下) ----
if (
  typeof document !== 'undefined' &&
  !('classList' in document.documentElement)
) {
  // 使用简化版 classList polyfill
  // 完整实现已在 core-js 中，这里做运行时降级
  const { prototype } = DOMTokenList;
  // 检查是否已有原生支持
  if (!prototype || typeof prototype.add !== 'function') {
    // 降级处理：至少支持 className 字符串操作
    Object.defineProperty(HTMLElement.prototype, 'classList', {
      get: function (this: HTMLElement) {
        return new DOMTokenList(this);
      },
      configurable: true,
    });
  }
}

// ---- Element.prototype.closest (所有IE都不支持) ----
if (
  typeof Element !== 'undefined' &&
  !Element.prototype.closest
) {
  Element.prototype.closest = function (this: Element, selector: string): Element | null {
    let el: Element | null = this;
    do {
      if (el!.matches(selector)) return el;
      el = el!.parentElement || (el!.parentNode as Element | null);
    } while (el !== null && el.nodeType === 1);
    return null;
  };
}

// ---- Element.prototype.matches (IE9+ 用 msMatchesSelector) ----
if (
  typeof Element !== 'undefined' &&
  !Element.prototype.matches
) {
  const proto = Element.prototype as Element & {
    msMatchesSelector?: (s: string) => boolean;
    webkitMatchesSelector?: (s: string) => boolean;
  };
  Element.prototype.matches =
    proto.msMatchesSelector ||
    proto.webkitMatchesSelector ||
    function (this: Element, selector: string): boolean {
      const matches = this.ownerDocument?.querySelectorAll(selector);
      if (!matches) return false;
      let i = matches.length;
      while (--i >= 0 && matches.item(i) !== this) { /* noop */ }
      return i > -1;
    };
}

// ---- EventTarget.prototype.addEventListener (IE6-8 用 attachEvent) ----
if (
  typeof window !== 'undefined' &&
  typeof window.addEventListener !== 'function'
) {
  const addEvent = window.addEventListener;
  const removeEvent = window.removeEventListener;

  if (typeof addEvent !== 'function') {
    // @ts-expect-error: IE6-8 attachEvent
    window.addEventListener = function (
      this: Window,
      type: string,
      listener: EventListener,
      _useCapture?: boolean,
    ): void {
      // @ts-expect-error: IE-specific
      this.attachEvent('on' + type, listener);
    };

    // @ts-expect-error: IE6-8 detachEvent
    window.removeEventListener = function (
      this: Window,
      type: string,
      listener: EventListener,
      _useCapture?: boolean,
    ): void {
      // @ts-expect-error: IE-specific
      this.detachEvent('on' + type, listener);
    };
  }
}

// ---- requestAnimationFrame (IE9 及以下) ----
if (
  typeof window !== 'undefined' &&
  typeof window.requestAnimationFrame !== 'function'
) {
  let lastTime = 0;
  window.requestAnimationFrame = function (
    callback: FrameRequestCallback,
  ): number {
    const now = Date.now();
    const nextTime = Math.max(lastTime + 16, now);
    return window.setTimeout(function () {
      lastTime = Date.now();
      callback(lastTime);
    }, nextTime - now);
  };

  window.cancelAnimationFrame = function (id: number): void {
    clearTimeout(id);
  };
}

// ---- console polyfill (IE8-没有打开DevTools时console未定义) ----
if (typeof window !== 'undefined' && typeof window.console === 'undefined') {
  (window as unknown as Record<string, unknown>).console = {
    log: function () { /* noop */ },
    warn: function () { /* noop */ },
    error: function () { /* noop */ },
    info: function () { /* noop */ },
    debug: function () { /* noop */ },
    dir: function () { /* noop */ },
    group: function () { /* noop */ },
    groupEnd: function () { /* noop */ },
    time: function () { /* noop */ },
    timeEnd: function () { /* noop */ },
  };
}
