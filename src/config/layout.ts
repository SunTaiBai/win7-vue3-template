/**
 * @file 路由使用 AppLayout 时读取的项目布局。可用文档设计器生成的文件整体替换。
 * @author SGJ
 */
import { defineLayout } from '@/layouts/project'

import type { Preferences } from '@/layouts/preferences/access'

/** 静态关闭时构建器可以直接移除编辑器分支。 */
export const preferences: Preferences = false

export default defineLayout({
  mode: 'sidebar',
  preferences,
})
