/**
 * @file 离线图标的公共类型。可传入图库前缀缩小提示范围。
 * @author SGJ
 */
import type { IconNamesBySet } from '#/icon-names.generated'

export type IconName<K extends keyof IconNamesBySet = keyof IconNamesBySet> = IconNamesBySet[K]

/** 给菜单等开放配置提供名称补全，同时兼容后台字符串和菜单文字。 */
export type IconValue = IconName | (string & Record<never, never>)

/** 校验静态字面量，同时允许接口或表单动态传入 string。 */
export type IconInput<T extends string> = T & (string extends T ? unknown : IconName)
