/**
 * @file 项目通用类型别名。
 * @author SGJ
 */
/** 允许业务值显式为 null。 */
export type Nullable<T> = T | null
/** 按字符串键索引同一类型的值，未指定时需要先收窄类型。 */
export type Recordable<T = unknown> = Record<string, T>
