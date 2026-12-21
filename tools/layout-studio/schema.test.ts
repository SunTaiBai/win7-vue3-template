/**
 * @file 检查设计器校验规则与真实项目导出的兼容性。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { modes } from '@/layouts/config/modes'
import { snapshot } from '@/layouts/preferences/editor/transfer'

import loader from '../../docs/.vitepress/components/layout.data'
import { parseProject } from '../../docs/.vitepress/components/validation'

import type { LayoutMode } from '@/layouts/types'

const rules = loader.load()
void test('默认快照和展开快照都可以重新导入，按模式检查字段和授权路径', () => {
  for (const mode of Object.keys(modes) as LayoutMode[]) {
    for (const full of [false, true]) {
      const project = snapshot(
        { mode, preferences: { allow: ['mode', 'sidebar.width'], modes: [mode] } },
        undefined,
        full,
      )
      const json = JSON.stringify(project)
      assert.deepEqual(parseProject(json, rules), JSON.parse(json))
    }
  }
})
void test('无效 JSON、跨模式参数、错误图层及危险键不进入预览', () => {
  for (const input of [
    '{',
    'null',
    '{"mode":"other"}',
    '{"__proto__":{}}',
    '{"preferences":{"allow":"none"}}',
    '{"modes":{"mixed":{"header":{"height":"80"}}}}',
    '{"modes":{"industrial":{"header":{"background":[{"opacity":false}]}}}}',
    '{"modes":{"screen":{"sidebar":{"width":200}}}}',
    '{"modes":{"industrial":{"appearance":{}}}}',
    '{"modes":{"sidebar":{"appearance":{"menu":{"active":{"indicator":"invalid"}}}}}}',
  ])
    assert.throws(() => parseProject(input, rules), input)
})
