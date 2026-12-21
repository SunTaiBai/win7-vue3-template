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

void test('首屏内联脚本与运行时在所有皮肤和模式下使用相同的背景', () => {
  const js = buildSync({
    entryPoints: ['src/core/theme/first.ts'],
    bundle: true,
    write: false,
    target: 'chrome92',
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
        runInNewContext(js, {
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
