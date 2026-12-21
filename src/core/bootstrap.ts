/**
 * @file 创建应用、安装插件并同步根节点主题。
 * @author SGJ
 */
import './styles/index.css'

import { createApp } from 'vue'

import App from '../App.vue'
import { install } from './plugins'
import { installTheme } from './theme/install'
/** 创建应用并同步文档主题，卸载时释放监听和状态容器。 */
export function bootstrap() {
  const app = createApp(App)
  const pinia = install(app)
  installTheme(app, pinia)
  app.mount('#app')
}
