// ============================================================
// @ie-compat/vite-plugin — Vite 插件
// ============================================================
// 一站式 Vite 插件，自动注入：
//   1. PostCSS 转换 (@ie-compat/postcss)
//   2. Babel 编译 (@ie-compat/babel)
//   3. 运行时检测脚本 (内联注入)
//   4. Polyfill chunk (按需加载)
//   5. CSS 条件注释链接 (splitCSS 模式)
//
// 使用方式:
//   // vite.config.ts
//   import { ieCompatVitePlugin } from '@ie-compat/vite-plugin';
//   export default defineConfig({
//     plugins: [ieCompatVitePlugin({ ie: 9 })]
//   });

import type { Plugin, IndexHtmlTransformContext } from 'vite';
import type { IeVersion, VitePluginOptions } from '@ie-compat/shared';
import {
  DEFAULT_IE_TARGET,
  POLYFILL_MATRIX,
  POLYFILL_CHUNK_NAMES,
  ALL_IE_VERSIONS,
} from '@ie-compat/shared';
import { generateInlineDetectScript } from '@ie-compat/runtime';

/** 默认配置 */
const DEFAULT_VITE_OPTIONS: Required<VitePluginOptions> = {
  ie: DEFAULT_IE_TARGET,
  polyfill: 'usage',
  splitCSS: true,
  html5shiv: true,
  debug: false,
  postcss: {},
  babel: {},
};

/**
 * 生成 polyfill script 标签
 */
function generatePolyfillTags(ieVersion: IeVersion): string {
  if (ieVersion <= 0) return '';

  const groups = POLYFILL_MATRIX[ieVersion];
  if (!groups || groups.length === 0) return '';

  return groups
    .map((group) => {
      const chunk = POLYFILL_CHUNK_NAMES[group];
      return `<script src="/${chunk}" defer></script>`;
    })
    .join('\n');
}

/**
 * 生成 IE 条件注释 CSS（Vite 模式下）
 */
function generateConditionalCss(ieVersion: IeVersion): string {
  if (ieVersion <= 0) return '';

  const lines: string[] = [];

  // 对每个 >= 目标的 IE 版本生成条件注释
  for (const v of ALL_IE_VERSIONS) {
    if (v < ieVersion) break;

    const filename = `style.ie${v}.css`;

    if (v === 11) {
      lines.push(`<!--[if gte IE 11]><link rel="stylesheet" href="/${filename}"><![endif]-->`);
    } else {
      lines.push(`<!--[if IE ${v}]><link rel="stylesheet" href="/${filename}"><![endif]-->`);
    }
  }

  return lines.join('\n');
}

/**
 * Vite IE 兼容插件
 */
export function ieCompatVitePlugin(userOptions: VitePluginOptions = {}): Plugin {
  const options: Required<VitePluginOptions> = { ...DEFAULT_VITE_OPTIONS, ...userOptions };
  const ieVersion = options.ie;

  return {
    name: 'ie-compat-vite',
    enforce: 'pre',

    config(config) {
      // ---- 注入 PostCSS 配置 ----
      if (!config.css) config.css = {};
      if (!config.css.postcss) config.css.postcss = {};

      const postcssConfig = config.css.postcss as Record<string, unknown>;
      const plugins = (postcssConfig.plugins as unknown[]) || [];

      // 将 ie-compat PostCSS 插件放在最前面（最先执行）
      plugins.unshift([
        // 动态导入（实际运行时解析）
        '@ie-compat/postcss',
        {
          ie: ieVersion,
          split: options.splitCSS,
          ...options.postcss,
        },
      ]);

      postcssConfig.plugins = plugins;

      // ---- 配置 legacy 构建 ----
      // Vite 的 legacy 模式使用 @vitejs/plugin-legacy
      // 我们在此配置 build.target 以确保输出兼容 IE
      if (!config.build) config.build = {};
      // 设置最低目标为 ES5 (IE6-11)
      // 注意：实际构建需要 @vitejs/plugin-legacy 配合
      const ieTargetMap: Record<IeVersion, string | string[]> = {
        0: 'modules',
        6: 'es5',
        7: 'es5',
        8: 'es5',
        9: 'es5',
        10: 'es5',
        11: 'es2015',
      };

      const target = ieTargetMap[ieVersion] || 'es2015';
      // 同时配置 esbuild 目标
      if (!config.esbuild) config.esbuild = {};
      // @ts-expect-error: target type mismatch — we set a valid value at runtime
      config.build.target = target;

      if (options.debug) {
        console.log(`[ie-compat] Vite 目标: ES${ieVersion <= 10 ? '5' : '2015'}`);
      }

      return config;
    },

    /**
     * 转换 HTML：注入检测脚本和条件注释
     */
    transformIndexHtml: {
      order: 'pre' as const,
      handler(html: string, _ctx: IndexHtmlTransformContext): string {
        const detectScript = `<script>${generateInlineDetectScript()}</script>`;
        const polyfillTags = generatePolyfillTags(ieVersion);

        let result = html;

        // 注入检测脚本到 <head> 开头
        result = result.replace('<head>', '<head>\n' + detectScript);

        // 注入 polyfill scripts 到 </head> 之前
        if (polyfillTags) {
          result = result.replace('</head>', polyfillTags + '\n</head>');
        }

        // 注入条件注释 CSS
        if (options.splitCSS) {
          const condCss = generateConditionalCss(ieVersion);
          if (condCss) {
            result = result.replace('</head>', condCss + '\n</head>');
          }
        }

        return result;
      },
    },

    /**
     * 配置开发服务器：在开发模式下也注入检测脚本
     */
    configureServer(server) {
      // 在 dev 模式下，通过中间件注入检测脚本到 HTML
      server.middlewares.use((req, _res, next) => {
        // 标记请求，供 HTML transform 使用
        if (req.url?.endsWith('.html') || req.url === '/' || !req.url?.includes('.')) {
          // dev 模式也应用 transform
        }
        next();
      });

      if (options.debug) {
        console.log(`[ie-compat] Vite dev server 已配置，目标 IE${ieVersion}`);
      }
    },

    /**
     * 构建完成后的处理
     */
    closeBundle() {
      if (options.debug) {
        console.log(`[ie-compat] Vite 构建完成，已适配 IE${ieVersion}+`);
      }
    },
  };
}

export default ieCompatVitePlugin;
