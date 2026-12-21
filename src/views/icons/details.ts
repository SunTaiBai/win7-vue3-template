/**
 * @file 仅供开发图库使用的组件示例与本地相似图标检索。
 * @author SGJ
 */
import type { IconEntry } from '@/components/icons/search'

export interface IconOptions {
  size: number
  color?: string
  rotate?: number
  flip?: 'horizontal' | 'vertical' | 'both'
  spin?: boolean
  title?: string
  fallback?: string
}

function escapeAttribute(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

export function componentCode(name: string, options?: IconOptions) {
  const attrs = [`name="${escapeAttribute(name)}"`]
  if (options) {
    attrs.push(`:size="${options.size}"`)
    if (options.color) {
      attrs.push(`color="${escapeAttribute(options.color)}"`)
    }
    if (options.rotate) {
      attrs.push(`:rotate="${options.rotate}"`)
    }
    if (options.flip) {
      attrs.push(`flip="${options.flip}"`)
    }
    if (options.spin) {
      attrs.push('spin')
    }
    if (options.title) {
      attrs.push(`title="${escapeAttribute(options.title)}"`)
    }
    if (options.fallback) {
      attrs.push(`fallback="${escapeAttribute(options.fallback)}"`)
    }
  }
  return `<AppIcon ${attrs.join(' ')} />`
}

const synonyms = new Map(
  Object.entries({
    setting: 'settings',
    gear: 'settings',
    gears: 'settings',
    cog: 'settings',
    cogs: 'settings',
    house: 'home',
    person: 'user',
    account: 'user',
    plus: 'add',
    pencil: 'edit',
    delete: 'trash',
    remove: 'minus',
    envelope: 'mail',
    notifications: 'bell',
    zoom: 'search',
    dismiss: 'close',
    picture: 'image',
    photo: 'image',
  }),
)

/** 忽略库特有的尺寸、平台与样式标记，保留方向、状态等有含义的部分。 */
function subject(icon: IconEntry) {
  const base = icon.slug
    .replace(/^(ios|md)-/, '')
    .replace(/-(outline[d]?|sharp|filled|regular|round|twotone|solid)$/, '')
  const words = (icon.prefix === 'fluent' ? base.replace(/-\d+$/, '') : base).split('-')
  return words.map((word) => synonyms.get(word) ?? word).join('-')
}

/** 每个主题优先展示不同库的同名图标，再用同系列变体补齐。 */
export function relatedIndex(entries: IconEntry[]) {
  const families = new Map<string, { icon: IconEntry; key: string }[]>()
  for (const icon of entries) {
    const key = subject(icon)
    const family = key.split('-', 1)[0] ?? key
    const list = families.get(family) ?? []
    list.push({ icon, key })
    families.set(family, list)
  }
  return (selected: IconEntry, limit = 8) => {
    const key = subject(selected)
    const family = key.split('-', 1)[0] ?? key
    const candidates = families.get(family) ?? []
    const others = candidates.filter(({ icon }) => icon.name !== selected.name)
    const exact = others.filter((item) => item.key === key)
    const variants = others.filter((item) => item.key !== key)
    const result: IconEntry[] = []
    const seen = new Set([selected.prefix])
    for (const group of [exact, variants]) {
      const rest: IconEntry[] = []
      for (const { icon } of group) {
        if (seen.has(icon.prefix)) {
          rest.push(icon)
        } else {
          seen.add(icon.prefix)
          result.push(icon)
        }
      }
      result.push(...rest)
      if (result.length >= limit) {
        break
      }
    }
    return result.slice(0, limit)
  }
}
