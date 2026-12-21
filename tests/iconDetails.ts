/**
 * @file 组件代码生成及跨库相似图标匹配。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { createIconIndex } from '../src/components/icons/search'
import { componentCode, relatedIndex } from '../src/views/icons/details'

void test('组件示例保留预览设置，转义用户填写的属性，并保持卡片快速复制简洁', () => {
  assert.equal(componentCode('ion:home'), '<AppIcon name="ion:home" />')
  assert.equal(
    componentCode('ion:home', {
      size: 32,
      color: 'warning',
      rotate: 90,
      flip: 'horizontal',
      spin: true,
      title: '主站 "A" & <B>',
      fallback: 'tabler:home',
    }),
    '<AppIcon name="ion:home" :size="32" color="warning" :rotate="90" flip="horizontal" spin title="主站 &quot;A&quot; &amp; &lt;B&gt;" fallback="tabler:home" />',
  )
  assert.equal(
    componentCode('ion:home', { size: 24, spin: false, rotate: 0 }),
    '<AppIcon name="ion:home" :size="24" />',
  )
})

void test('相似图标排除当前项，优先跨库同义图标并忽略尺寸和样式', () => {
  const entries = createIconIndex([
    'tabler:settings',
    'fluent:settings-16-filled',
    'fluent:settings-24-regular',
    'ion:cog-outline',
    'tabler:settings-off',
    'lucide:house',
    'carbon:cognitive',
  ])
  const current = entries.find((icon) => icon.name === 'tabler:settings')
  assert.ok(current)
  const related = relatedIndex(entries)
  assert.deepEqual(
    related(current, 2)
      .map((icon) => icon.prefix)
      .sort(),
    ['fluent', 'ion'],
  )
  const all = related(current)
  assert.equal(all.length, 4)
  assert.equal(all.at(-1)?.name, 'tabler:settings-off')
})
