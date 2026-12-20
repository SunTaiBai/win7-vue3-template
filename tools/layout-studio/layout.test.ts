import assert from 'node:assert/strict'
import test from 'node:test'

import { mergeLayoutConfig } from '@/layouts/config'
import { splitMenus, trail } from '@/layouts/navigation'
import { routeMenus } from '@/layouts/routes'

import { presetConfig, readImport, readValue, updateValue } from './editor'

void test('编辑背景图层时保留撤销快照及预设原值', () => {
  const preset = { brand: { background: [{ offsetX: 3 }, { offsetX: 5 }] } }
  const original = presetConfig(preset, { brand: { title: '园区' } })
  const next = updateValue(original, 'brand.background.1.offsetX', -12)
  assert.equal(readValue(next, 'brand.background.1.offsetX'), -12)
  assert.equal(readValue(original, 'brand.background.1.offsetX'), 5)
  assert.equal(preset.brand.background[1]?.offsetX, 5)
  assert.equal(next.brand?.title, '园区')
  assert.throws(() => updateValue(next, '__proto__.x', 1))
})
void test('导入配置补全默认值，拒绝不支持的模式和无效分组', () => {
  const result = readImport('{"mode":"mixed","tabbar":{"enabled":false}}')
  assert.equal(result.tabbar?.enabled, false)
  assert.equal(result.header?.height, 50)
  assert.throws(() => readImport('{"mode":"invalid"}'))
  assert.throws(() => readImport('{"navigation":{"split":{"left":[]}}}'))
})

const menus = ['a', 'b', 'c', 'd', 'e', 'f'].map((key) => ({ key, title: key }))
void test('平分可见菜单，奇数多项可以指定方向', () => {
  assert.deepEqual(
    splitMenus(menus).map((g) => g.length),
    [3, 3],
  )
  assert.deepEqual(
    splitMenus(menus.slice(1)).map((g) => g.length),
    [3, 2],
  )
  assert.deepEqual(
    splitMenus(menus.slice(1), { extraSide: 'right' }).map((g) => g.length),
    [2, 3],
  )
  assert.equal(splitMenus(menus, { split: { after: 'b' } })[0].length, 2)
  assert.equal(splitMenus(menus, {}, 0)[0].length, 0)
})
void test('手动分组保持顺序、去重，新增菜单不会消失', () => {
  const [left, right] = splitMenus(menus, {
    split: { left: ['b', 'a'], right: ['b', 'f', 'unknown'] },
  })
  assert.deepEqual(
    left.map((m) => m.key),
    ['b', 'a'],
  )
  assert.deepEqual(
    right.map((m) => m.key),
    ['f', 'c', 'd', 'e'],
  )
})
void test('配置深合并时替换图层数组，嵌套修改不影响预设', () => {
  const preset = {
    brand: { text: { fontSize: 18 }, background: [{ color: 'red' }, { color: 'blue' }] },
  }
  const result = mergeLayoutConfig(preset, {
    brand: { title: '管理系统', background: [{ color: 'green' }] },
  })
  assert.deepEqual(result.brand?.background, [{ color: 'green' }])
  if (result.brand?.text) result.brand.text.fontSize = 24
  assert.equal(preset.brand.text.fontSize, 18)
})
void test('生成嵌套路由菜单并过滤隐藏详情', () => {
  const result = routeMenus(
    [
      {
        path: 'system',
        meta: { title: '系统' },
        children: [
          { path: 'users', component: {}, meta: { title: '用户' } },
          { path: 'extra', component: {}, meta: { title: '详情', hideInMenu: true } },
        ],
      },
    ],
    '/admin',
  )
  assert.deepEqual(
    trail(result, '/admin/system/users').map((m) => m.title),
    ['系统', '用户'],
  )
  assert.equal(result[0]?.children?.length, 1)
})
