import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'

import type { Plugin } from 'vite'

const root = resolve('tools/icons')
const license = 'LICENSE-ionicons.txt'
const id = /^(ion|custom):[a-z0-9-]+$/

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
  )
    throw new Error('仅支持使用双引号和基础几何元素的 SVG')
  return clean
}
export function iconFiles(names?: Set<string>) {
  const library = new Map(
    Object.entries(
      JSON.parse(
        gunzipSync(readFileSync(resolve(root, 'ionicons-7.4.0.json.gz'))).toString(),
      ) as Record<string, string>,
    ),
  )
  const custom = resolve(root, 'custom')
  if (existsSync(custom))
    for (const file of readdirSync(custom).filter((f) => f.endsWith('.svg'))) {
      const name = `custom:${file.slice(0, -4)}`
      if (!id.test(name)) throw new Error(`无效图标文件名 ${file}`)
      library.set(name, checkedSvg(readFileSync(resolve(custom, file), 'utf8')))
    }
  const keys = names ? [...names].sort() : [...library.keys()].sort()
  const files = new Map<string, string>()
  for (const name of keys) {
    const svg = library.get(name)
    if (!svg) throw new Error(`找不到离线图标 ${name}`)
    files.set(`${name.replace(':', '/')}.svg`, svg)
  }
  files.set('index.json', JSON.stringify(keys))
  files.set(license, readFileSync(resolve(root, license), 'utf8'))
  return files
}
export function iconLibrary(include = process.env.ICON_NAMES ?? ''): Plugin {
  const prefix = 'icon-library/'
  return {
    name: 'local-icon-library',
    configureServer(server) {
      const files = iconFiles()
      server.middlewares.use('/icon-library/', (req, res, next) => {
        const file = req.url?.slice(1).split('?')[0] ?? ''
        const body = files.get(file)
        if (!body) return next()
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
    generateBundle(_, bundle) {
      const names = new Set(
        include
          .split(',')
          .map((name) => name.trim())
          .filter(Boolean),
      )
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        for (const match of chunk.code.matchAll(/["'`]((?:ion|custom):[a-z0-9-]+)["'`]/g))
          if (match[1]) names.add(match[1])
      }
      if (!names.size) return
      for (const [file, source] of iconFiles(names))
        this.emitFile({ type: 'asset', fileName: prefix + file, source })
    },
  }
}
