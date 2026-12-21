/**
 * @file 开发环境图标服务和生产环境按需打包。
 * @author SGJ
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'

import { icons } from '../src/assets/icons'
import { iconFile, iconSetOf, iconSets } from '../src/components/icons/names'
import { analysisHandler } from './iconAnalysisServer'
import { checkOutput, productionNames } from './iconBundle'
import { writeIconTypes } from './iconTypes'

import type { IconSet } from '../src/components/icons/names'
import type { IconUsage } from '../types/icon-analysis'
import type { Plugin } from 'vite'

/** 本地压缩图标库和自定义资源所在目录。 */
const root = resolve('tools/icons')
const archives: Record<Exclude<IconSet, 'base' | 'custom'>, string> = {
  fluent: 'fluent-0.13.0',
  ionicons4: 'ionicons4-0.13.0',
  ionicons5: 'ionicons5-0.13.0',
  ion: 'ionicons-7.4.0',
  antd: 'antd-0.13.0',
  fa: 'fa-0.13.0',
  material: 'material-0.13.0',
  tabler: 'tabler-0.13.0',
  carbon: 'carbon-0.13.0',
  lucide: 'lucide-1.2.168',
}

/** 校验自定义 SVG 并返回去除首尾空白的内容，不支持的结构会抛错。 */
export function checkedSvg(svg: string) {
  // 仅接受普通几何图形。禁止链接、事件、样式、外部实体及可执行标签。
  const tag =
    /<\/?(?:svg|g|path|circle|rect|line|polyline|polygon|ellipse)(?:\s+(?:xmlns|viewBox|fill|stroke|stroke-linejoin|stroke-width|stroke-linecap|stroke-miterlimit|fill-rule|clip-rule|cx|cy|r|rx|ry|x|y|x1|y1|x2|y2|d|width|height|opacity|transform|points)="[a-zA-Z0-9.,:/#%() +\s-]*")*\s*\/?>/g
  const clean = svg.trim()
  if (
    !clean.startsWith('<svg ') ||
    !clean.endsWith('</svg>') ||
    /url\s*\(/i.test(clean) ||
    clean.replace(tag, '').trim()
  ) {
    throw new Error('仅支持使用双引号和基础几何元素的 SVG')
  }
  return clean
}

function readLibrary(prefix: IconSet): Record<string, string> {
  if (prefix === 'base') {
    return Object.fromEntries(
      Object.entries(icons).map(([name, d]) => [
        `base:${name}`,
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`,
      ]),
    )
  }
  if (prefix !== 'custom') {
    const path = resolve(root, `${archives[prefix]}.json.gz`)
    return JSON.parse(gunzipSync(readFileSync(path)).toString()) as Record<string, string>
  }
  const library: Record<string, string> = {}
  const custom = resolve(root, 'custom')
  if (existsSync(custom)) {
    for (const file of readdirSync(custom).filter((f) => f.endsWith('.svg'))) {
      const name = `custom:${file.slice(0, -4)}`
      if (!iconSetOf(name)) {
        throw new Error(`无效图标文件名 ${file}`)
      }
      library[name] = checkedSvg(readFileSync(resolve(custom, file), 'utf8'))
    }
  }
  return library
}

/** 省略清单供开发图库使用。生产只解压所需的库，并按图标名筛选文件。 */
export function iconFiles(names?: Set<string>) {
  const groups = new Map<IconSet, string[]>()
  if (names) {
    for (const name of names) {
      const prefix = iconSetOf(name)
      if (!prefix) {
        throw new Error(`无效图标名称 ${name}`)
      }
      const group = groups.get(prefix) ?? []
      group.push(name)
      groups.set(prefix, group)
    }
  }
  const files = new Map<string, string>()
  const index: string[] = []
  const prefixes = names ? groups.keys() : (Object.keys(iconSets) as IconSet[])
  for (const prefix of prefixes) {
    const library = readLibrary(prefix)
    for (const name of groups.get(prefix) ?? Object.keys(library)) {
      const svg = library[name]
      if (!svg) {
        throw new Error(`找不到离线图标 ${name}`)
      }
      files.set(iconFile(name), svg)
      index.push(name)
    }
    if (prefix !== 'custom' && prefix !== 'base') {
      const license = `LICENSE-${prefix.startsWith('ion') ? 'ionicons' : prefix}.txt`
      files.set(license, readFileSync(resolve(root, license), 'utf8'))
    }
  }
  if (index.length) {
    files.set('index.json', JSON.stringify(index.sort()))
  }
  return files
}

export function extraIcons(include = process.env.ICON_NAMES ?? '') {
  return include
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)
}

/** 开发时提供全部图标，构建时合并静态引用和逗号分隔的额外名称。 */
export function iconLibrary(include = process.env.ICON_NAMES ?? ''): Plugin {
  const prefix = 'icon-library/'
  const extra = extraIcons(include)
  return {
    name: 'local-icon-library',
    configResolved(config) {
      if (
        config.command === 'build' &&
        config.publicDir &&
        existsSync(resolve(config.publicDir, prefix))
      ) {
        throw new Error('public/icon-library 会绕过按需打包，请将自定义图标放到 tools/icons/custom')
      }
    },
    /** 按相对路径返回本地图标或索引。 */
    configureServer(server) {
      const files = iconFiles()
      writeIconTypes(JSON.parse(files.get('index.json') ?? '[]') as string[])
      let usage: IconUsage | undefined
      const analyze = analysisHandler(extra)
      server.watcher.on('all', (_, path) => {
        if (path.replaceAll('\\', '/').includes('/src/')) {
          usage = undefined
        }
      })
      server.middlewares.use('/icon-library/', (req, res, next) => {
        const file = req.url?.slice(1).split('?')[0] ?? ''
        if (file === 'analysis.json') {
          analyze(req, res)
          return
        }
        if (file === 'references.json' || file === 'usage.json') {
          void import('./iconReferences')
            .then(({ projectIcons }) => {
              usage ??= projectIcons(extra)
              const names = new Set([...usage.references.map((site) => site.name), ...extra])
              res.setHeader('Content-Type', 'application/json')
              res.setHeader('Cache-Control', 'no-store')
              res.end(JSON.stringify(file === 'usage.json' ? usage : [...names].sort()))
            })
            .catch(next)
          return
        }
        const body = files.get(file)
        if (!body) {
          res.statusCode = 404
          res.end()
          return
        }
        res.setHeader(
          'Content-Type',
          file.endsWith('.svg')
            ? 'image/svg+xml'
            : file.endsWith('.json')
              ? 'application/json'
              : 'text/plain',
        )
        res.end(body)
      })
    },
    /** 仅输出最终代码引用或显式声明的图标，空集合不产生图库资源。 */
    generateBundle(_, bundle) {
      const names = new Set(extra)
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === 'chunk') {
          productionNames(chunk.code, names)
        }
      }
      for (const [file, source] of iconFiles(names)) {
        this.emitFile({ type: 'asset', fileName: prefix + file, source })
      }
      const assets = new Map<string, string | Uint8Array>()
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === 'asset') {
          assets.set(chunk.fileName, chunk.source)
        }
      }
      checkOutput([...names], assets)
    },
  }
}
