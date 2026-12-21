/**
 * @file 在内存中构建业务应用，对照离线索引检查生产资源。
 * @author SGJ
 */
import { build } from 'vite'

import { checkOutput, productionNames } from './iconBundle'
import { extraIcons, iconFiles } from './iconLibrary'
import { projectIcons } from './iconReferences'

import type { IconReport } from '../types/icon-analysis'

async function analyze(): Promise<IconReport> {
  const source = projectIcons(extraIcons())
  const report: IconReport = { ...source, total: 0, retained: [], sizes: {}, missing: [] }
  try {
    const catalog = new Set(JSON.parse(iconFiles().get('index.json') ?? '[]') as string[])
    report.total = catalog.size
    const requested = new Set([...source.references.map((site) => site.name), ...source.extra])
    report.missing = [...requested].filter((name) => !catalog.has(name)).sort()
    if (report.missing.length) {
      throw new Error(`找不到离线图标 ${report.missing.join(', ')}`)
    }
    const result = await build({ logLevel: 'silent', build: { write: false } })
    if (!('output' in result)) {
      throw new Error('预期单次应用构建')
    }
    const retained = new Set<string>()
    const files = new Map<string, string | Uint8Array>()
    for (const item of result.output) {
      if (item.type === 'asset') {
        files.set(item.fileName, item.source)
      } else {
        if (
          item.moduleIds.some(
            (id) => id.includes('/src/views/icons/') || id.includes('/tools/icons/'),
          )
        ) {
          throw new Error(`生产代码意外包含开发图库 ${item.fileName}`)
        }
        productionNames(item.code, retained)
      }
    }
    report.retained = [...retained].sort()
    report.sizes = checkOutput([...new Set([...retained, ...source.extra])], files)
  } catch (error) {
    report.error = error instanceof Error ? error.message : String(error)
  }
  return report
}

function print(report: IconReport, verbose: boolean) {
  const { references, dynamic, extra, retained, sizes } = report
  const names = new Set(references.map((site) => site.name))
  const bytes = Object.values(sizes).reduce((sum, size) => sum + size, 0)
  process.stdout.write(
    `本地 ${report.total} 个 · 源码 ${names.size} 个（${references.length} 处，重复 ${references.length - names.size} 处）· 后台清单 ${extra.length} 个 · 缺失 ${report.missing.length} 个\n`,
  )
  for (const site of dynamic) {
    process.stderr.write(
      `[动态拼接] ${site.file}:${site.line}:${site.column} ${site.snippet}，请核对 ICON_NAMES\n`,
    )
  }
  if (report.error) {
    for (const site of references.filter((item) => report.missing.includes(item.name))) {
      process.stderr.write(`[缺失] ${site.file}:${site.line}:${site.column} ${site.name}\n`)
    }
    process.stderr.write(`图标检查失败 · ${report.error}\n`)
    return
  }
  process.stdout.write(
    `生产代码 ${retained.length} 个 · 实际输出 ${Object.keys(sizes).length} 个 SVG（${bytes} B）· 索引与文件一致\n`,
  )
  if (verbose) {
    const all = new Set([...names, ...Object.keys(sizes)])
    for (const name of [...all].sort()) {
      const labels = [
        retained.includes(name) && '生产代码',
        extra.includes(name) && '后台清单',
      ].filter(Boolean)
      const locations = references
        .filter((site) => site.name === name)
        .map((site) => `${site.file}:${site.line}:${site.column}`)
      process.stdout.write(
        `\n${name} · ${labels.join(' + ') || '仅源码'} · ${sizes[name] ?? 0} B\n`,
      )
      for (const location of locations) {
        process.stdout.write(`  ${location}\n`)
      }
    }
  }
}

const report = await analyze()
if (process.argv.includes('--json')) {
  process.stdout.write(JSON.stringify(report))
} else {
  print(report, process.argv.includes('--report'))
  if (report.error) {
    process.exitCode = 1
  }
}
