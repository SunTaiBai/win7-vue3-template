/**
 * @file 验证布局模式、菜单分组、权限和背景图层。
 * @author SGJ
 */
import { createApp, effectScope, ref, shallowReactive } from 'vue'
import { createMemoryHistory, createRouter, routeLocationKey, routerKey } from 'vue-router'

import assert from 'node:assert/strict'
import test from 'node:test'

import { mergeLayoutConfig } from '@/layouts/config'
import { resolveLayout } from '@/layouts/config/modes'
import { firstLeaf, hasMenuImage, splitMenus, trail } from '@/layouts/navigation/menus'
import { access, displayConfig } from '@/layouts/preferences/access'
import { readBackup, readImport, readSession } from '@/layouts/preferences/editor/backup'
import { positionGroup, readValue, updateValue } from '@/layouts/preferences/editor/values'
import {
  layersAt,
  sidePaths,
  statePaths,
  updateLayer,
  visibleRegions,
} from '@/layouts/preferences/industrial/layers'
import { routeMenus } from '@/layouts/router/routes'
import { useTabs } from '@/layouts/router/useTabs'

import type { Draft } from '@/layouts/preferences/access'

void test('标签按固定后的相邻顺序切换，守卫拦截保留现场，缓存按访问顺序淘汰', async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:page', component: {} }],
  })
  await router.push('/home')
  const route = shallowReactive({ ...router.currentRoute.value })
  router.afterEach((to, _, failure) => {
    if (!failure) Object.assign(route, to)
  })
  const app = createApp({}).provide(routerKey, router).provide(routeLocationKey, route)
  const scope = effectScope()
  const enabled = ref(true)
  try {
    const model = scope.run(() =>
      app.runWithContext(() =>
        useTabs(
          () => enabled.value,
          () => 2,
        ),
      ),
    )
    assert.ok(model)
    const { tabs, byKey, recent, close, others } = model
    const tab = (path: string) => {
      const item = byKey.value.get(path)
      assert.ok(item)
      return item
    }
    const order = () => tabs.value.map((t) => t.key)
    const list = '/list?area=west'
    tab('/home').fixed = true
    for (const key of [list, '/repair', '/list?area=east', list]) await router.push(key)
    tab('/repair').fixed = true
    assert.deepEqual(order(), ['/home', '/repair', list, '/list?area=east'])
    assert.deepEqual(recent.value, [list, '/list?area=east'])
    const unblock = router.beforeEach(() => false)
    await close(tab(list))
    await others(tab('/home'))
    assert.equal(tabs.value.length, 4)
    assert.equal(route.fullPath, list)
    unblock()
    await close(tab(list))
    assert.equal(route.fullPath, '/list?area=east')
    assert.deepEqual(recent.value, ['/list?area=east'])
    await others(tab('/home'))
    await close(tab('/repair'))
    assert.deepEqual(order(), ['/home', '/repair'])
    enabled.value = false
    await router.push('/another')
    assert.deepEqual(order(), [])
    assert.deepEqual(recent.value, [])
  } finally {
    scope.stop()
  }
})

void test('切换布局时保留独立的工业背景并强制混合模式标题居左', () => {
  const draft: Draft = {
    mode: 'industrial',
    configs: { industrial: { brand: { background: { image: '/title.png' } } } },
  }
  assert.equal(readValue(displayConfig({}, draft, true), 'brand.background.image'), '/title.png')
  assert.equal(displayConfig({}, { ...draft, mode: 'sidebar' }, true).brand?.background, undefined)
  assert.equal(
    resolveLayout({ mode: 'mixed', brand: { position: 'start' } }).brand?.position,
    'sidebar',
  )
  assert.equal(resolveLayout({ mode: 'screen' }).header?.enabled, false)
})
void test('白名单仅恢复允许的字段，禁止的模式、背景和工具不能从旧存储恢复', () => {
  const draft: Draft = {
    mode: 'industrial',
    configs: {
      sidebar: {
        brand: { title: '用户标题', logo: '旧图标', background: { image: '/old' } },
        sidebar: { width: 360 },
      },
    },
  }
  const config = displayConfig({ brand: { logo: '项目图标' } }, draft, {
    allow: ['mode', 'brand.title'],
    modes: ['sidebar', 'mixed'],
  })
  assert.deepEqual(config.brand, { title: '用户标题', logo: '项目图标' })
  assert.equal(config.sidebar?.width, 224)
  assert.equal(config.mode, 'sidebar')
  assert.equal(access({ allow: ['brand'] }).can('brand.background'), false)
  assert.equal(access({ allow: ['theme'] }).can('advanced'), false)
  assert.equal(access({ allow: [] }).enabled, false)
  assert.equal(access(false).enabled, false)
  assert.equal(access().enabled, false)
})
void test('背景联动只改指定属性，解除联动后可独立编辑', () => {
  const original = {
    menu: { item: { background: { image: 'a' }, hover: { background: { image: 'b' } } } },
  }
  const linked = updateLayer(original, statePaths, 0, 'offsetX', 8)
  for (const path of statePaths) assert.equal(layersAt(linked, path)[0]?.offsetX, 8)
  assert.equal(layersAt(linked, 'menu.item.hover')[0]?.image, 'b')
  const alone = updateLayer(linked, ['menu.item.active'], 0, 'offsetX', 4)
  assert.equal(layersAt(alone, 'menu.item.hover')[0]?.offsetX, 8)
  assert.equal(layersAt(alone, 'menu.item.active')[0]?.offsetX, 4)
  const groups = updateLayer({}, sidePaths, 0, 'scale', 1.5)
  for (const path of sidePaths) assert.equal(layersAt(groups, path)[0]?.scale, 1.5)
})

void test('编辑背景图层时保留撤销快照及预设原值', () => {
  const preset = { brand: { background: [{ offsetX: 3 }, { offsetX: 5 }] } }
  const original = mergeLayoutConfig(preset, { brand: { title: '园区' } })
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

void test('错误备份不覆盖已有模式，损坏的会话只回退对应分支', () => {
  const draft: Draft = { mode: 'mixed', configs: { mixed: { sidebar: { width: 266 } } } }
  const invalid = { header: { background: [null] } }
  for (const data of [
    { unknown: true },
    { mode: 'industrial', ...invalid },
    { mode: 'mixed', modes: { mixed: {}, industrial: invalid } },
    { mode: 'mixed', modes: { mixed: [] } },
    { navigation: { items: [{ type: 'menu' }] } },
    { navigation: { split: { left: [1], right: [] } } },
    { menu: { item: { active: { background: [{ image: 123 }] } } } },
    { appearance: { sidebar: { collapsedBackground: [{ gradient: {} }] } } },
  ])
    assert.throws(() => readBackup(JSON.stringify(data), ['mixed', 'industrial', 'sidebar'], draft))
  assert.equal(draft.configs.mixed?.sidebar?.width, 266)
  const saved = { mode: 'mixed', configs: { ...draft.configs, industrial: invalid } }
  assert.deepEqual(readSession(JSON.stringify(saved)), draft)
  assert.throws(() => readSession('{"mode":"mixed","configs":[]}'))
  assert.throws(() => readImport('{"header":{"height":1e999}}'))
})

const menus = ['a', 'b', 'c', 'd', 'e', 'f'].map((key) => ({ key, title: key }))
void test('混合导航跳过禁用分支和只有禁用叶子的目录，保留后续页面入口', () => {
  const blocked = { key: 'locked', title: '锁定', disabled: true, children: menus }
  const empty = { key: 'empty', title: '无可用页面', children: [blocked] }
  const root = { key: 'root', title: '设备', children: [blocked, empty, ...menus] }
  assert.equal(firstLeaf(root), menus[0])
  assert.equal(firstLeaf(empty), undefined)
  assert.equal(firstLeaf(blocked), undefined)
})
void test('工业模式的图片轮廓、负间距和可见区域', () => {
  const c = resolveLayout({
    mode: 'industrial',
    navigation: { gap: -16, split: 0 },
    brand: { enabled: false },
  })
  assert.equal(c.navigation?.gap, -16)
  assert.deepEqual(visibleRegions(c, menus), [
    '布局',
    '顶部导航',
    '右侧菜单组',
    '菜单项',
    '内容区域',
  ])
  assert.deepEqual(visibleRegions({ ...c, header: { enabled: false } }, menus), [
    '布局',
    '内容区域',
  ])
  assert.deepEqual(visibleRegions({ mode: 'sidebar' }, menus), [])
  assert.equal(hasMenuImage(c.menu?.item), true)
  assert.equal(hasMenuImage({ background: { color: '#123' } }), false)
  assert.equal(hasMenuImage({ active: { background: [{ image: 'test.svg' }] } }), true)
})
void test('工业标题和菜单使用本地切片，保留自定义背景和清空操作', () => {
  const config = resolveLayout({ mode: 'industrial' })
  assert.equal(layersAt(config, 'header')[0]?.image, 'industrial/nav-steel.png')
  const custom = resolveLayout({ mode: 'industrial', header: { background: { color: '#112233' } } })
  assert.deepEqual(layersAt(custom, 'header'), [{ color: '#112233' }])
  assert.equal(layersAt(config, 'brand')[0]?.image, 'industrial/title.png')
  assert.equal(layersAt(config, 'menu.item.hover')[0]?.image, 'industrial/menu.png')
  assert.equal(layersAt(config, 'menu.item.active')[0]?.image, 'industrial/active.png')
  assert.equal(config.navigation?.mirrorBackground, true)
  const changed = resolveLayout({
    mode: 'industrial',
    brand: { background: { color: '#012' } },
    menu: { item: { background: [], active: { background: [] } } },
  })
  assert.equal(hasMenuImage(changed.menu?.item), false)
  assert.deepEqual(changed.brand?.background, { color: '#012' })
  assert.equal(hasMenuImage(resolveLayout().menu?.item), false)
})
void test('左右定位仅同步被修改的属性，水平反向垂直同向', () => {
  const a = positionGroup({}, 'navigation.left.offsetX', '12%')
  const b = positionGroup(a, 'navigation.right.offsetY', -4)
  assert.equal(b.navigation?.right?.offsetX, '-12%')
  assert.equal(b.navigation?.left?.offsetY, -4)
  assert.equal(a.navigation?.left?.offsetY, undefined)
})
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
