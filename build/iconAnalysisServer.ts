/**
 * @file 开发服务器只接受同源页面触发的固定分析命令，复用正在执行的构建。
 * @author SGJ
 */
import { execFile } from 'node:child_process'
import { resolve } from 'node:path'
import { promisify } from 'node:util'

import type { IncomingMessage, ServerResponse } from 'node:http'

const execute = promisify(execFile)

export function analysisHandler(extra: string[]) {
  let running: Promise<string> | undefined
  async function run() {
    // 单独的生产进程避免继承开发模式常量，构建结果仅保留在内存。
    const { stdout } = await execute(
      process.execPath,
      ['--import', 'tsx', resolve('build/checkIcons.ts'), '--json'],
      {
        windowsHide: true,
        maxBuffer: 16 * 1024 * 1024,
        env: { ...process.env, NODE_ENV: 'production', ICON_NAMES: extra.join(',') },
      },
    )
    return stdout
  }
  return (req: IncomingMessage, res: ServerResponse) => {
    const { origin, host } = req.headers
    if (
      req.method !== 'POST' ||
      req.headers['x-jsj-analysis'] !== '1' ||
      !host ||
      (origin !== `http://${host}` && origin !== `https://${host}`)
    ) {
      res.statusCode = 403
      res.end()
      return
    }
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    running ??= run().finally(() => {
      running = undefined
    })
    void running.then(
      (body) => res.end(body),
      () => {
        res.statusCode = 500
        res.end(JSON.stringify({ error: '分析进程失败，请运行 npm run icons:check 查看详情' }))
      },
    )
  }
}
