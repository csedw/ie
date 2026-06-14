// ============================================================
// @ie-compat/webpack-plugin — Webpack 插件
// ============================================================
// 一站式 webpack 插件，自动注入：
//   1. PostCSS 转换 (@ie-compat/postcss)
//   2. Babel 编译 (@ie-compat/babel)
//   3. 运行时检测脚本 (内联注入)
//   4. Polyfill chunk (按需加载)
//   5. CSS 条件注释链接 (splitCSS 模式)
//
// 使用方式:
//   // webpack.config.js
//   const { IeCompatWebpackPlugin } = require('@ie-compat/webpack-plugin');
//   module.exports = {
//     plugins: [new IeCompatWebpackPlugin({ ie: 9 })]
//   };

import type { Compiler, Compilation } from 'webpack';
import type { IeVersion, WebpackPluginOptions } from '@ie-compat/shared';
import { DEFAULT_IE_TARGET, POLYFILL_MATRIX, POLYFILL_CHUNK_NAMES, ALL_IE_VERSIONS } from '@ie-compat/shared';
import { generateInlineDetectScript } from '@ie-compat/runtime';

/** 默认 webpack 插件配置 */
const DEFAULT_WEBPACK_OPTIONS: Required<WebpackPluginOptions> = {
  ie: DEFAULT_IE_TARGET,
  polyfill: 'usage',
  splitCSS: true,
  outputPath: 'ie-compat',
  html5shiv: true,
  publicPath: 'auto',
  debug: false,
  postcss: {},
  babel: {},
};

/**
 * 生成 IE 条件注释 CSS link 标签
 */
function generateConditionalCssLinks(
  publicPath: string,
  cssFilename: string,
  ieVersion: IeVersion,
): string {
  if (ieVersion <= 0) return '';

  const targetIe = ieVersion;
  const lines: string[] = [];

  // 主样式表（所有 IE 版本共用）
  lines.push(`<link rel="stylesheet" href="${publicPath}${cssFilename.replace('.css', '.ie-all.css')}">`);

  // 按版本递减的增量修复表
  for (const v of ALL_IE_VERSIONS) {
    if (v < targetIe) break; // 不需要比目标更旧的版本

    const versionFile = cssFilename.replace('.css', `.ie${v}.css`);

    if (v === 11) {
      lines.push(`<!--[if gte IE 11]><link rel="stylesheet" href="${publicPath}${versionFile}"><![endif]-->`);
    } else if (v === targetIe) {
      // 目标版本：使用 >= 条件（覆盖该版本及以上的 IE）
      lines.push(`<!--[if gte IE ${v}]><link rel="stylesheet" href="${publicPath}${versionFile}"><![endif]-->`);
    } else {
      lines.push(`<!--[if IE ${v}]><link rel="stylesheet" href="${publicPath}${versionFile}"><![endif]-->`);
    }
  }

  return lines.join('\n');
}

/**
 * 生成 polyfill script 标签
 */
function generatePolyfillScripts(
  publicPath: string,
  ieVersion: IeVersion,
): string {
  if (ieVersion <= 0) return '';

  const groups = POLYFILL_MATRIX[ieVersion];
  if (!groups || groups.length === 0) return '';

  const lines = groups.map((group) => {
    const chunkName = POLYFILL_CHUNK_NAMES[group];
    return `<script src="${publicPath}${chunkName}" defer></script>`;
  });

  return lines.join('\n');
}

export class IeCompatWebpackPlugin {
  private options: Required<WebpackPluginOptions>;

  constructor(opts: WebpackPluginOptions = {}) {
    this.options = { ...DEFAULT_WEBPACK_OPTIONS, ...opts };
  }

  apply(compiler: Compiler): void {
    const options = this.options;
    const pluginName = 'IeCompatWebpackPlugin';

    // 注入 Babel 预设
    this.injectBabel(compiler);

    // 注入 PostCSS 插件
    this.injectPostcss(compiler);

    // 处理 HTML 注入
    compiler.hooks.compilation.tap(pluginName, (compilation: Compilation) => {
      // 使用 HtmlWebpackPlugin 的钩子注入
      const hooks = (compilation.hooks as Record<string, unknown>).htmlWebpackPluginAfterHtmlProcessing ??
                    (compilation.hooks as Record<string, unknown>).htmlWebpackPluginBeforeHtmlProcessing ??
                    (compilation.hooks as Record<string, unknown>).htmlWebpackPluginBeforeHtmlGeneration;

      if (!hooks) {
        // 尝试通过内置的 processAssets hook 注入
        compilation.hooks.processAssets.tap(
          {
            name: pluginName,
            stage: compiler.webpack?.Compilation?.PROCESS_ASSETS_STAGE_OPTIMIZE_INLINE ??
                   (compilation.hooks.processAssets as unknown as { stage: unknown }).constructor ?
                   (compilation.hooks.processAssets as unknown as { REPORT: number }).REPORT : 10,
          },
          (assets: Record<string, unknown>) => {
            this.processHtmlAssets(compilation, assets);
          },
        );
        return;
      }

      // 注册 HtmlWebpackPlugin 的钩子
      (hooks as { tap: (name: string, fn: (data: Record<string, unknown>) => void) => void }).tap(
        pluginName,
        (data: Record<string, unknown>) => {
          this.injectIntoHtml(data);
        },
      );
    });

    // 输出日志
    compiler.hooks.done.tap(pluginName, () => {
      if (options.debug) {
        console.log(`[ie-compat] 目标 IE${options.ie}，构建完成`);
        console.log(`[ie-compat] PostCSS 转换:`, options.postcss);
        console.log(`[ie-compat] Babel polyfill 模式:`, options.polyfill);
        console.log(`[ie-compat] CSS 拆分:`  , options.splitCSS ? '启用' : '禁用');
      }
    });
  }

  /**
   * 自动注入 Babel 预设到 webpack 配置
   */
  private injectBabel(compiler: Compiler): void {
    const moduleRules = compiler.options.module?.rules;
    if (!moduleRules) return;

    // 查找已有的 babel-loader 或添加新的
    // 简化实现：在现有的 babel-loader 配置中添加 preset
    const ieMode = this.options.ie;
    const babelOverride = {
      presets: [['@ie-compat/babel', { ie: ieMode, polyfill: this.options.polyfill }]],
    };

    // 追加到 module.rules 中
    moduleRules.push({
      test: /\.m?jsx?$/,
      use: {
        loader: 'babel-loader',
        options: babelOverride,
      },
      enforce: 'pre',
    });
  }

  /**
   * 自动注入 PostCSS 插件
   */
  private injectPostcss(compiler: Compiler): void {
    const moduleRules = compiler.options.module?.rules;
    if (!moduleRules) return;

    // 追加 PostCSS 规则
    moduleRules.push({
      test: /\.css$/,
      use: {
        loader: 'postcss-loader',
        options: {
          postcssOptions: {
            plugins: [
              ['@ie-compat/postcss', {
                ie: this.options.ie,
                split: this.options.splitCSS,
                splitOutputDir: this.options.outputPath,
                ...this.options.postcss,
              }],
            ],
          },
        },
      },
      enforce: 'pre',
    });
  }

  /**
   * 向 HTML 注入 IE 兼容检测脚本 & 条件注释
   */
  private injectIntoHtml(data: Record<string, unknown>): void {
    const html = data.html as string;
    const publicPath = this.getPublicPath();
    const ieVersion = this.options.ie;

    // 生成注入内容
    const detectScript = `<script>${generateInlineDetectScript()}</script>`;
    const polyfillScripts = generatePolyfillScripts(publicPath, ieVersion);

    // 注入到 </head> 之前
    const injectedHead = detectScript + '\n' + polyfillScripts;
    if (html.includes('</head>')) {
      data.html = html.replace('</head>', injectedHead + '\n</head>');
    } else if (html.includes('<body>')) {
      data.html = html.replace('<body>', injectedHead + '\n<body>');
    } else {
      data.html = injectedHead + '\n' + html;
    }
  }

  /**
   * 处理 HTML 资源 (processAssets hook)
   */
  private processHtmlAssets(compilation: Compilation, assets: Record<string, unknown>): void {
    for (const filename of Object.keys(assets)) {
      if (!filename.endsWith('.html') && !filename.endsWith('.htm')) continue;

      const asset = assets[filename] as { source: () => string; size: () => number };
      if (!asset) continue;

      let html = asset.source();
      const publicPath = this.getPublicPath();
      const detectScript = `<script>${generateInlineDetectScript()}</script>`;

      html = html.replace('</head>', detectScript + '\n</head>');

      // 更新资源
      const { sources } = compiler.webpack;
      if (sources) {
        compilation.updateAsset(filename, new sources.RawSource(html));
      }
    }
  }

  /**
   * 获取 publicPath
   */
  private getPublicPath(): string {
    if (this.options.publicPath === 'auto') {
      return this.options.outputPath ? '/' + this.options.outputPath + '/' : '/';
    }
    return this.options.publicPath || '/';
  }
}

export default IeCompatWebpackPlugin;
