// ============================================================
// @ie-compat/runtime — 条件 Polyfill 加载器
// ============================================================

import type { IeVersion, PolyfillGroup, RuntimeConfig } from '@ie-compat/shared';
import { POLYFILL_MATRIX, POLYFILL_CHUNK_NAMES, DEFAULT_IE_TARGET } from '@ie-compat/shared';
import { detectIE, getIeCompatGlobal } from './detect';

/**
 * 动态加载 polyfill chunk
 * 优先使用 document.write（IE6-8 同步加载需要），
 * IE9+ 使用动态 script 标签异步加载
 */
function injectScript(src: string, sync: boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    // IE6-8: 使用 document.write 确保同步加载
    if (sync && typeof document !== 'undefined' && document.readyState !== 'complete') {
      try {
        document.write('<script src="' + src + '"><\\/script>');
        resolve();
        return;
      } catch {
        // document.write 失败时回退到动态标签
      }
    }

    // IE9+: 动态创建 script 标签
    const script = document.createElement('script');
    script.src = src;
    script.async = false; // 保持加载顺序

    script.onload = () => resolve();
    script.onerror = () => {
      console.warn('[ie-compat] 加载 polyfill 失败: ' + src);
      resolve(); // 不阻塞应用
    };

    // IE 兼容的 onreadystatechange
    script.onreadystatechange = function () {
      if (
        (this as HTMLScriptElement).readyState === 'loaded' ||
        (this as HTMLScriptElement).readyState === 'complete'
      ) {
        resolve();
      }
    };

    const head = document.head || document.getElementsByTagName('head')[0];
    if (head) {
      head.appendChild(script);
    } else {
      // 如果 head 不存在（非常早期的解析阶段），回退到 documentElement
      document.documentElement.appendChild(script);
    }
  });
}

/**
 * 加载指定分组的 polyfill
 */
export async function loadPolyfill(group: PolyfillGroup, publicPath: string, sync: boolean): Promise<void> {
  const global = getIeCompatGlobal();

  // 已经加载过的不重复加载
  if (global?.loaded[group]) {
    if (global?.debug) {
      console.log('[ie-compat] polyfill 已加载: ' + group);
    }
    return;
  }

  const chunkName = POLYFILL_CHUNK_NAMES[group];
  const src = publicPath.replace(/\/?$/, '/') + chunkName;

  if (global?.debug) {
    console.log('[ie-compat] 加载 polyfill: ' + group + ' -> ' + src);
  }

  await injectScript(src, sync);

  // 标记已加载
  if (global) {
    global.loaded[group] = true;
  }
}

/**
 * 自动检测 IE 版本并加载所需的所有 polyfill
 */
export async function auto(config?: RuntimeConfig): Promise<void> {
  const ieVersion = config?.target ?? detectIE();
  const publicPath = config?.publicPath ?? '/';
  const debug = config?.debug ?? false;

  if (ieVersion === 0) {
    if (debug) console.log('[ie-compat] 非 IE 浏览器，跳过 polyfill');
    return;
  }

  if (debug) {
    console.log('[ie-compat] 检测到 IE' + ieVersion + '，开始加载 polyfill...');
  }

  const groups = POLYFILL_MATRIX[ieVersion];

  if (debug) {
    console.log('[ie-compat] 需要加载: ' + groups.join(', '));
  }

  // IE6-8 需要同步加载（避免 FOUC）
  const needSync = ieVersion <= 8;

  // 按顺序加载（依赖关系：html5 → es5 → es6 → es7 → dom → css3）
  for (const group of groups) {
    await loadPolyfill(group, publicPath, needSync);
  }

  if (debug) {
    console.log('[ie-compat] polyfill 加载完成');
  }
}

/**
 * 加载指定的 polyfill 分组（用户手动控制）
 */
export async function load(groups: PolyfillGroup[], config?: RuntimeConfig): Promise<void> {
  const publicPath = config?.publicPath ?? '/';
  const ieVersion = config?.target ?? detectIE();
  const needSync = ieVersion <= 8;

  for (const group of groups) {
    await loadPolyfill(group, publicPath, needSync);
  }
}

/**
 * 获取当前 IE 版本需要的 polyfill 分组列表
 */
export function getRequiredGroups(target?: IeVersion): PolyfillGroup[] {
  const version = target ?? detectIE();
  return POLYFILL_MATRIX[version] ?? [];
}
