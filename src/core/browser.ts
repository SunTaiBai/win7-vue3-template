/**
 * Chromium 72 缺少的运行时 API。在 Vue、主题初始化和路由加载之前执行。
 * Vite 的动态导入预加载也会调用 Promise.allSettled。
 */
import 'core-js/modules/es.array.at.js'
import 'core-js/modules/es.object.from-entries.js'
import 'core-js/modules/es.promise.all-settled.js'
import 'core-js/modules/es.string.replace-all.js'
