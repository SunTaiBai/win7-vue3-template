/**
 * @file 普通布局的项目外观。只填写差异，未配置部分随预设与主题变化。
 * @author SGJ
 */
import { defineLayoutStyle } from '../layouts/styles/model'

export default defineLayoutStyle({
  // default 经典、simple 简约、rounded 圆润、compact 紧凑、card 卡片、mist 清透、brand 品牌
  preset: 'default',
  // menu: { radius: 6, active: { background: 'primary/12', color: 'accent', indicator: 'left' } },
  // tabs: { style: 'line', showClose: 'hover' },
  // dark: { sidebar: { background: 'elevated' } },
  // modes: { horizontal: { menu: { radius: 12 } } },
})
