/**
 * @file 离线图标收藏及使用记录的存储边界。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { createIconCollection } from '../src/components/icons/collection'

void test('收藏分组和最近使用仅保存名称，刷新后可以独立管理', () => {
  let raw: string | null = null
  const storage = {
    getItem: () => raw,
    setItem: (_: string, value: string) => {
      raw = value
    },
  }
  const list = createIconCollection(storage)
  list.favorite('ion:home', '')
  list.favorite('ion:home', ' 导航 ')
  list.favorite('tabler:home', '导航')
  list.remember('ion:home')
  list.remember('tabler:home')
  list.remember('ion:home')
  const restored = createIconCollection(storage)
  assert.deepEqual(restored.groups.value, ['导航'])
  assert.deepEqual(restored.recent.value, ['ion:home', 'tabler:home'])
  restored.clearRecent()
  restored.favorite('tabler:home', null)
  const next = createIconCollection(storage)
  assert.deepEqual([...next.favorites.value], [['ion:home', '导航']])
  assert.deepEqual(next.recent.value, [])
})

void test('禁用存储或记录损坏时仍可使用，历史最多保留最近 50 项', () => {
  const list = createIconCollection({
    getItem: () => '{',
    setItem: () => {
      throw new Error('quota')
    },
  })
  for (let i = 0; i < 60; i++) {
    list.remember(`custom:icon-${i}`)
  }
  list.remember('custom:../bad')
  assert.equal(list.recent.value.length, 50)
  assert.equal(list.recent.value[0], 'custom:icon-59')
  assert.equal(list.recent.value.at(-1), 'custom:icon-10')
  list.favorite('custom:test', '')
  assert.equal(list.favorites.value.has('custom:test'), true)
})
