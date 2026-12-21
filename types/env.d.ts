/**
 * @file Vite 暴露给客户端的环境类型。
 * @author SGJ
 */
/// <reference types="vite/client" />
/** 客户端可读取的环境配置。 */
interface ImportMetaEnv {
  /** 构建环境提供的应用标题。 */
  readonly VITE_APP_TITLE: string
}
