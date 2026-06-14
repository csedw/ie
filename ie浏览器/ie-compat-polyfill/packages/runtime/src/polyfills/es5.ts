// ============================================================
// @ie-compat/runtime — ES5 Polyfills (IE6-8)
// ============================================================
// 此文件会被 Rollup 打包成独立的 polyfill-es5.js chunk
// 基于 core-js 为 IE6-8 提供 ES5 特性支持

// ES5 核心 API
import 'core-js/es/array/every';
import 'core-js/es/array/filter';
import 'core-js/es/array/for-each';
import 'core-js/es/array/index-of';
import 'core-js/es/array/is-array';
import 'core-js/es/array/last-index-of';
import 'core-js/es/array/map';
import 'core-js/es/array/reduce';
import 'core-js/es/array/reduce-right';
import 'core-js/es/array/some';

import 'core-js/es/date/now';
import 'core-js/es/date/to-iso-string';
import 'core-js/es/date/to-json';

import 'core-js/es/function/bind';

import 'core-js/es/json/to-string-tag';

import 'core-js/es/object/create';
import 'core-js/es/object/define-properties';
import 'core-js/es/object/define-property';
import 'core-js/es/object/freeze';
import 'core-js/es/object/get-own-property-descriptor';
import 'core-js/es/object/get-own-property-names';
import 'core-js/es/object/get-prototype-of';
import 'core-js/es/object/is-extensible';
import 'core-js/es/object/is-frozen';
import 'core-js/es/object/is-sealed';
import 'core-js/es/object/keys';
import 'core-js/es/object/prevent-extensions';
import 'core-js/es/object/seal';

import 'core-js/es/string/trim';
import 'core-js/es/string/ends-with';
import 'core-js/es/string/starts-with';
