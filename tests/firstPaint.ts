/**
 * @file 校验首屏颜色与运行时主题的一致性。
 * @author SGJ
 */
import { buildSync } from 'esbuild'
import assert from 'node:assert/strict'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

import themeConfig, { defaults } from '@/config/theme'
import { presets, resolveTheme } from '@/core/theme'
import { key } from '@/core/theme/storage'
import { browserTarget } from '~/build/browser'

// 只移除隔离上下文里的 API，防止测试机 Node 的内置实现掩盖兼容问题。
const withoutModernApis = `
  delete Object.fromEntries
  delete Promise.allSettled
  delete Array.prototype.at
  delete String.prototype.replaceAll;
`

void test('运行时入口为旧内核补齐主题、路由预加载和编辑器依赖的 API', async () => {
  const js = buildSync({
    entryPoints: ['src/core/browser.ts'],
    bundle: true,
    write: false,
    target: browserTarget,
  }).outputFiles[0]?.text
  assert.ok(js)
  const result: unknown = await runInNewContext(`
    ${withoutModernApis}
    ${js}
    Promise.allSettled([Object.fromEntries([['color', ['red', 'blue'].at(-1)]])])
      .then(items => items[0].value.color.replaceAll('e', 'E'))
  `)
  assert.equal(result, 'bluE')
})

void test('首屏内联脚本与运行时在所有皮肤和模式下使用相同的背景', () => {
  const js = buildSync({
    entryPoints: ['src/core/theme/first.ts'],
    bundle: true,
    write: false,
    target: browserTarget,
    minify: true,
  }).outputFiles[0]?.text
  assert.ok(js)
  for (const preset of Object.keys(presets) as (keyof typeof presets)[]) {
    for (const mode of ['system', 'light', 'dark'] as const) {
      for (const systemDark of [true, false]) {
        const saved = { ...defaults, preset, mode }
        const expected = resolveTheme(themeConfig.persist ? saved : defaults, systemDark)
        const values = new Map<string, string>()
        const documentElement = {
          style: { setProperty: (name: string, value: string) => values.set(name, value) },
          classList: {
            toggle: (name: string, enabled: boolean) => values.set(name, String(enabled)),
          },
        }
        const localStorage = {
          getItem: (name: string) => (name === key ? JSON.stringify(saved) : null),
        }
        runInNewContext(withoutModernApis + js, {
          window: { localStorage },
          document: { documentElement },
          matchMedia: () => ({ matches: systemDark }),
        })
        assert.equal(values.get('dark'), String(expected.dark))
        assert.equal(values.get('color-scheme'), expected.dark ? 'dark' : 'light')
        assert.equal(values.get('background-color'), expected.tokens.colors.background)
      }
    }
  }
})
