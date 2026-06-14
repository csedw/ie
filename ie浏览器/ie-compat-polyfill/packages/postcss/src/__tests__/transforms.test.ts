// ============================================================
// @ie-compat/postcss — 转换测试
// ============================================================

import { describe, it, expect } from 'vitest';
import postcss from 'postcss';
import { ieCompatPostcssPlugin } from '../index';

/**
 * 辅助函数：处理 CSS 并返回结果
 */
async function process(css: string, ie: 6 | 7 | 8 | 9 | 10 | 11 = 8): Promise<string> {
  const result = await postcss([ieCompatPostcssPlugin({ ie })]).process(css, { from: undefined });
  return result.css;
}

describe('opacity 转换', () => {
  it('应该为 IE8 添加 filter fallback', async () => {
    const result = await process('.fade { opacity: 0.5; }', 8);
    expect(result).toContain('filter: alpha(opacity=50)');
    expect(result).toContain('-ms-filter');
    expect(result).toContain('opacity: 0.5'); // 保留原始声明
  });

  it('应该为 IE9 跳过 opacity 转换', async () => {
    const result = await process('.fade { opacity: 0.5; }', 9);
    expect(result).not.toContain('filter: alpha(opacity=');
  });
});

describe('rgba 转换', () => {
  it('应该为 IE8 将 rgba 转换为 hex + filter', async () => {
    const result = await process('.box { background: rgba(255, 0, 0, 0.5); }', 8);
    // 应该有纯色 fallback 和 filter
    expect(result).toContain('filter');
    expect(result).toContain('progid:DXImageTransform.Microsoft.gradient');
  });
});

describe('rem 转换', () => {
  it('应该为 IE9 添加 px fallback', async () => {
    const result = await process('h1 { font-size: 1.5rem; }', 9);
    expect(result).toContain('24px'); // 1.5 * 16 = 24
    expect(result).toContain('1.5rem'); // 保留原始值
  });

  it('应该使用自定义 rootFontSize', async () => {
    const result = await postcss([
      ieCompatPostcssPlugin({ ie: 9, rootFontSize: 10 }),
    ]).process('h1 { font-size: 1.5rem; }', { from: undefined });
    expect(result.css).toContain('15px'); // 1.5 * 10 = 15
  });
});

describe('flexbox 转换', () => {
  it('应该为 IE9 将 flex 转为 table 并发出警告', async () => {
    const result = await postcss([
      ieCompatPostcssPlugin({ ie: 9 }),
    ]).process('.container { display: flex; }', { from: undefined });
    expect(result.css).toContain('display: table');
    // 应该有警告
    const warnings = result.warnings();
    expect(warnings.length).toBeGreaterThan(0);
  });

  it('应该跳过 IE10 的 flex 降级（由 prefixer 处理）', async () => {
    const result = await process('.container { display: flex; }', 10);
    // IE10 不降级 flex，只用 -ms- 前缀
    expect(result.css).not.toContain('display: table');
  });
});

describe('gradient 转换', () => {
  it('应该为 IE8 将线性渐变转为 filter', async () => {
    const result = await process(
      '.bg { background: linear-gradient(to bottom, #ff0000, #0000ff); }',
      8,
    );
    expect(result.css).toContain('filter');
    expect(result.css).toContain('progid:DXImageTransform.Microsoft.gradient');
  });
});

describe('calc 转换', () => {
  it('应该为 IE9 尝试静态计算 calc()', async () => {
    const result = await process(
      '.box { width: calc(100px + 20px); }',
      9,
    );
    expect(result.css).toContain('120px');
  });

  it('对于包含百分比的 calc 应该发出警告', async () => {
    const result = await postcss([
      ieCompatPostcssPlugin({ ie: 9 }),
    ]).process('.box { width: calc(100% - 20px); }', { from: undefined });
    const warnings = result.warnings();
    expect(warnings.some((w) => w.text.includes('百分比'))).toBe(true);
  });
});

describe('viewport-units 转换', () => {
  it('应该为 IE9 生成 px fallback', async () => {
    const result = await process(
      '.hero { width: 50vw; }',
      9,
    );
    expect(result.css).toContain('512px'); // 50% of 1024
  });
});

describe('ie-hacks', () => {
  it('应该为 IE6 的 inline-block 添加 hasLayout hack', async () => {
    const result = await process(
      '.btn { display: inline-block; }',
      6,
    );
    expect(result.css).toContain('*display');
    expect(result.css).toContain('*zoom');
  });

  it('应该为 IE6 的 position:fixed 发出警告并降级', async () => {
    const result = await postcss([
      ieCompatPostcssPlugin({ ie: 6 }),
    ]).process('.nav { position: fixed; }', { from: undefined });
    const warnings = result.warnings();
    expect(warnings.some((w) => w.text.includes('position: fixed'))).toBe(true);
    expect(result.css).toContain('position: absolute');
  });
});

describe('custom-properties 转换', () => {
  it('应该把 var() 解析为静态值', async () => {
    const css = `
      :root { --primary: #ff0000; }
      .btn { color: var(--primary); }
    `;
    const result = await process(css, 9);
    expect(result.css).toContain('#ff0000');
  });
});
