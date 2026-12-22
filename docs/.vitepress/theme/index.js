/**
 * @file 在默认主题之上扩展文档导航与阅读样式。
 * @author SGJ
 */
import '../../../src/core/browser'

import DefaultTheme from 'vitepress/theme'

import DocsLayout from './DocsLayout.vue'

export default { extends: DefaultTheme, Layout: DocsLayout }
