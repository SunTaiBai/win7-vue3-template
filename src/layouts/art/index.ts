/**
 * @file 将布局配置中稳定的图片标识映射到本地构建资源。
 * @author SGJ
 */
import active from './active.png'
import menu from './menu.png'
import steel from './nav-steel.png'
import title from './title.png'

// 导出的配置保留固定名称，实际文件地址由当前部署的 Vite 构建提供。
const images = new Map([
  ['industrial/nav-steel.png', steel],
  ['industrial/title.png', title],
  ['industrial/menu.png', menu],
  ['industrial/active.png', active],
])

/** 解析内置图片标识，用户提供的图片地址原样返回。 */
export function imageUrl(name: string) {
  return images.get(name) ?? name
}
