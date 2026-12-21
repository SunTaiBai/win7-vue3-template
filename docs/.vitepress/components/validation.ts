/**
 * @file 文档 JSON 校验。只解析数据，返回最接近错误字段的路径。
 * @author SGJ
 */
import type { LayoutProject } from '../../../src/layouts/project'

/** 与构建器共享的精简类型图。 */
export interface Rule {
  kind?: string
  literal?: string | number | boolean
  prefix?: string
  one?: number[]
  array?: number
  size?: number
  props?: Record<string, number>
  values?: number
  required?: string[]
}

/** 失败时抛出带路径的错误，调用者继续保留前一份有效预览。 */
export function parseProject(json: string, rules: Rule[]): LayoutProject {
  const data = JSON.parse(json, (key, value) => {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) throw Error(`无效属性 ${key}`)
    if (typeof value === 'number' && !Number.isFinite(value)) throw Error(`${key} 超出数值范围`)
    return value
  })
  function check(value: unknown, index: number, path: string): string {
    const rule = rules[index]
    if (!rule) return `${path} 未知类型`
    const invalid = `${path} 的类型或取值不正确`
    if (rule.one) {
      let best = ''
      for (const option of rule.one) {
        const error = check(value, option, path)
        if (!error) return ''
        if (!best || error.split('.').length > best.split('.').length) best = error
      }
      const choices = rule.one.map((i) => rules[i]?.literal)
      return choices.every((v) => v !== undefined)
        ? `${path} 可选 ${choices.join('、')}`
        : best || invalid
    }
    if (rule.literal !== undefined) return rule.literal === value ? '' : invalid
    if (rule.prefix !== undefined)
      return typeof value === 'string' && value.startsWith(rule.prefix) ? '' : invalid
    if (rule.array !== undefined) {
      if (!Array.isArray(value) || (rule.size !== undefined && value.length !== rule.size))
        return invalid
      for (const [i, item] of value.entries()) {
        const error = check(item, rule.array, `${path}.${i}`)
        if (error) return error
      }
      return ''
    }
    if (rule.props) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid
      for (const key of rule.required ?? [])
        if (!Object.prototype.hasOwnProperty.call(value, key)) return `${path} 缺少 ${key}`
      for (const [key, item] of Object.entries(value)) {
        const next = Object.prototype.hasOwnProperty.call(rule.props, key)
          ? rule.props[key]
          : rule.values
        const field = `${path}.${key}`
        if (next === undefined) return `${field} 不属于当前配置`
        const error = check(item, next, field)
        if (error) return error
      }
      return ''
    }
    return rule.kind === (value === null ? 'null' : typeof value) ? '' : invalid
  }
  const error = check(data, 0, 'layout')
  if (error) throw Error(error)
  return data as LayoutProject
}
