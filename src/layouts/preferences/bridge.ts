/**
 * @file 可选编辑器宿主接口。没有宿主时不注册文档通信或额外监听。
 * @author SGJ
 */
import type { LayoutProject } from '../project'
import type { InjectionKey, Ref } from 'vue'

/** 宿主订阅设计稿，并可请求抽屉定位到特定字段。 */
export interface EditorHost {
  /** 将宿主正在编辑的主题差异合并到所有导出渠道。 */
  prepare: (project: LayoutProject) => LayoutProject
  /** 处理已经转换本地图片的配置。 */
  changed: (project: LayoutProject) => void
  /** 从面板跳转到字段说明。 */
  inspect: (key: string) => void
  /** 重复定位同一字段时也触发响应。 */
  focus: Ref<{ key: string } | undefined>
}
export const editorHostKey: InjectionKey<EditorHost> = Symbol('layout-editor')
