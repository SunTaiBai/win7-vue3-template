/**
 * @file 构建插件、菜单和图标组件共用的图库前缀与资源路径。
 * @author SGJ
 */
export const iconSets = {
  fluent: 'fluent',
  ionicons4: 'ionicons4',
  ionicons5: 'ionicons5',
  ion: 'ionicons7',
  antd: 'antd',
  fa: 'fa',
  material: 'material',
  tabler: 'tabler',
  carbon: 'carbon',
  lucide: 'lucide',
  base: '内置',
  custom: '自定义',
}
export type IconSet = keyof typeof iconSets

/** 只接受已注册的图库和单段文件名。 */
export function iconSetOf(name: string): IconSet | undefined {
  const prefix = /^([a-z0-9]+):[a-z0-9-]+$/.exec(name)?.[1]
  if (prefix && Object.prototype.hasOwnProperty.call(iconSets, prefix)) {
    return prefix as IconSet
  }
  return undefined
}

export function iconFile(name: string) {
  return `${name.replace(':', '/')}.svg`
}
