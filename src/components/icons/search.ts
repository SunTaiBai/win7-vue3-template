/**
 * @file 图标浏览器的检索索引，按图标名跨库排列。
 * @author SGJ
 */
import { iconSetOf, iconSets } from './names'

const aliases = new Map(
  Object.entries({
    首页: 'home house',
    主页: 'home house',
    搜索: 'search magnify magnifying',
    菜单: 'menu',
    设置: 'setting settings cog cogs gear gears',
    用户: 'person user users account',
    人员: 'people users',
    邮件: 'mail envelope',
    消息: 'chat message',
    删除: 'trash delete',
    设备: 'desktop device',
    图层: 'layer layers',
    列表: 'list',
    时间: 'time clock timer',
    闹钟: 'alarm',
    文件: 'file document',
    文件夹: 'folder',
    通知: 'notification notifications bell',
    编辑: 'pencil edit',
    添加: 'add plus',
    工具: 'construct tool wrench',
    下载: 'download',
    上传: 'upload',
    日历: 'calendar',
    地图: 'map',
    定位: 'location pin',
    图片: 'image photo',
    关闭: 'close dismiss',
    刷新: 'refresh reload',
    返回: 'back left',
    箭头: 'arrow',
    保存: 'save',
    复制: 'copy',
    图表: 'chart graph analytics',
    警告: 'alert warning',
    锁: 'lock',
    电池: 'battery',
    相机: 'camera',
    品牌: 'logo brand',
    线框: 'outline outlined regular',
    填充: 'filled',
    锐角: 'sharp',
  }),
)

/** 索引只保留名称和筛选信息，SVG 由可见卡片单独加载。 */
export function createIconIndex(names: string[]) {
  const entries = names.map((name) => {
    const prefix = iconSetOf(name)
    if (!prefix) {
      throw new Error(`无效图标名称 ${name}`)
    }
    const slug = name.slice(prefix.length + 1)
    const title = slug.replace(/(^|-)(.)/g, (_, _dash: string, letter: string) =>
      letter.toUpperCase(),
    )
    return { name, prefix, slug, title, label: iconSets[prefix], keyword: title.toLowerCase() }
  })
  return entries.sort((a, b) => (a.keyword < b.keyword ? -1 : a.keyword > b.keyword ? 1 : 0))
}

export type IconEntry = ReturnType<typeof createIconIndex>[number]

/** 优先展示精确匹配和以关键词开头的结果，避免常用图标排在大量变体之后。 */
export function searchIcons(entries: IconEntry[], query: string) {
  const words = query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const alias = aliases.get(word)
      return { whole: !!alias, terms: alias ? alias.split(' ') : [word.replaceAll('-', '')] }
    })
  const first = words[0]
  if (!first) {
    return entries
  }
  const exact: IconEntry[] = []
  const starts: IconEntry[] = []
  const rest: IconEntry[] = []
  const qualified = first.terms[0]?.includes(':')
  for (const icon of entries) {
    const key = qualified ? icon.name.replaceAll('-', '') : icon.keyword
    // 中文同义词按单词匹配，例如「设置」的 cog 不应命中 cognitive。
    if (
      !words.every(({ whole, terms }) => {
        if (!whole) {
          return terms.some((term) => key.includes(term))
        }
        const slug = `-${icon.slug}-`
        return terms.some((term) => slug.includes(`-${term}-`))
      })
    ) {
      continue
    }
    if (first.terms.includes(key)) {
      exact.push(icon)
    } else if (first.terms.some((term) => key.startsWith(term))) {
      starts.push(icon)
    } else {
      rest.push(icon)
    }
  }
  return exact.concat(starts, rest)
}
