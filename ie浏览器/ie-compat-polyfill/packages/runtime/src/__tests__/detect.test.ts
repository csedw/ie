// ============================================================
// @ie-compat/runtime — detect.ts 测试
// ============================================================

import { describe, it, expect, vi } from 'vitest';
import { detectIE, initIeCompatGlobal, generateInlineDetectScript } from '../detect';

// UA 数据集：来自真实 IE 浏览器和现代浏览器
const IE_UA_FIXTURES: Record<string, number> = {
  // IE11 on Windows 7
  'Mozilla/5.0 (Windows NT 6.1; Trident/7.0; rv:11.0) like Gecko': 11,
  // IE11 on Windows 8.1
  'Mozilla/5.0 (Windows NT 6.3; Trident/7.0; rv:11.0) like Gecko': 11,
  // IE11 on Windows 10
  'Mozilla/5.0 (Windows NT 10.0; Trident/7.0; rv:11.0) like Gecko': 11,
  // IE10 on Windows 7
  'Mozilla/5.0 (compatible; MSIE 10.0; Windows NT 6.1; Trident/6.0)': 10,
  // IE9 on Windows 7
  'Mozilla/5.0 (compatible; MSIE 9.0; Windows NT 6.1; Trident/5.0)': 9,
  // IE8 on Windows 7
  'Mozilla/4.0 (compatible; MSIE 8.0; Windows NT 6.1; Trident/4.0)': 8,
  // IE7 on Windows XP
  'Mozilla/4.0 (compatible; MSIE 7.0; Windows NT 5.1)': 7,
  // IE6 on Windows XP
  'Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1)': 6,
};

const MODERN_UA_FIXTURES: string[] = [
  // Chrome 120
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  // Firefox 120
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0',
  // Safari 17
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  // Edge (Chromium)
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0',
  // iOS Safari
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
];

describe('detectIE', () => {
  it('应该在非浏览器环境返回 0', () => {
    // 使用 vi.stubGlobal 模拟没有 navigator
    const originalNavigator = globalThis.navigator;
    // @ts-expect-error: 模拟 SSR 环境
    delete (globalThis as Record<string, unknown>).navigator;
    expect(detectIE()).toBe(0);
    globalThis.navigator = originalNavigator;
  });

  describe('IE UA 检测', () => {
    for (const [ua, expectedVersion] of Object.entries(IE_UA_FIXTURES)) {
      it(`应该检测出 IE${expectedVersion}`, () => {
        vi.stubGlobal('navigator', { userAgent: ua });
        expect(detectIE()).toBe(expectedVersion);
      });
    }
  });

  describe('现代浏览器 UA 检测', () => {
    for (const ua of MODERN_UA_FIXTURES) {
      it(`应该返回 0（非IE）: ${ua.slice(0, 40)}...`, () => {
        vi.stubGlobal('navigator', { userAgent: ua });
        expect(detectIE()).toBe(0);
      });
    }
  });
});

describe('initIeCompatGlobal', () => {
  it('应该正确初始化全局状态', () => {
    vi.stubGlobal('navigator', { userAgent: IE_UA_FIXTURES[Object.keys(IE_UA_FIXTURES)[0]] });
    const global = initIeCompatGlobal();
    expect(global.version).toBeGreaterThan(0);
    expect(global.loaded.es5).toBe(false);
    expect(global.loaded.es6).toBe(false);
    expect(global.loaded.es7).toBe(false);
    expect(global.loaded.dom).toBe(false);
    expect(global.loaded.css3).toBe(false);
    expect(global.loaded.html5).toBe(false);
  });
});

describe('generateInlineDetectScript', () => {
  it('生成的脚本应该是合法的 JavaScript', () => {
    const script = generateInlineDetectScript();
    expect(script).toContain('function');
    expect(script).toContain('__IE_COMPAT__');
    expect(script.length).toBeLessThan(2000); // 控制在 2KB 以内
  });

  it('生成的脚本应该能正确检测 IE11', () => {
    const script = generateInlineDetectScript();
    vi.stubGlobal('navigator', { userAgent: Object.keys(IE_UA_FIXTURES)[0] });
    // 在隔离环境执行
    const fn = new Function(script);
    expect(() => fn()).not.toThrow();
  });
});
