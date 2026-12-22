import { computed, effectScope, reactive, ref, shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import assert from 'node:assert/strict'
import test from 'node:test'

import { cssBox, useStageSize } from '@/components/DockLayout/canvas/surface'
import { hasMenu, menuRows } from '@/components/DockLayout/controls/menu'
import { floatPosition } from '@/components/DockLayout/interactions/floatDrag'
import { arrange, centeredRect, fit, ratios, resize } from '@/components/DockLayout/layout/geometry'
import {
  allTabs,
  detach,
  group,
  locate,
  move,
  split,
  tabs,
  windowFrames,
  windowOf,
  windowRoot,
  workspace,
} from '@/components/DockLayout/layout/tree'
import { parseLayout } from '@/components/DockLayout/layout/validate'
import { usePanelActions } from '@/components/DockLayout/panels/actions'
import { createPanelCommands } from '@/components/DockLayout/panels/commands'
import { instanceMode } from '@/components/DockLayout/panels/instances'
import { createPanelLink } from '@/components/DockLayout/panels/panel'
import { catalog } from '@/components/DockLayout/panels/registry'
import { createWindowActions } from '@/components/DockLayout/windows/actions'
import { usePlacement } from '@/components/DockLayout/windows/placement'
import { publicApi } from '@/components/DockLayout/workspace/api'
import { usePersistence } from '@/components/DockLayout/workspace/persistence'
import { useWorkspace } from '@/components/DockLayout/workspace/store'

import type { DockProps } from '@/components/DockLayout/types'

void test('联动面板可直接读取默认组名，切组后只读写目标组，后挂载的面板也能读到选择', () => {
  const channels = ref(new Map<string, unknown>())
  const linked = (id: string, channel?: string) => {
    const tab = ref({ id, type: 'sensor', channel })
    return {
      tab,
      ...createPanelLink(
        computed(() => tab.value),
        channels,
      ),
    }
  }
  const tree = linked('tree')
  const other = linked('other', 'B')
  assert.equal(tree.channel.value, 'A')
  assert.equal(tree.selection.value, undefined)
  tree.publish('P-01')
  other.publish('F-01')
  const view = linked('view')
  assert.equal(view.selection.value, 'P-01')
  view.tab.value.channel = 'B'
  assert.equal(view.channel.value, 'B')
  assert.equal(view.selection.value, 'F-01')
  view.publish('F-02')
  assert.equal(other.selection.value, 'F-02')
  assert.equal(tree.selection.value, 'P-01')
  view.tab.value.channel = 'C'
  assert.equal(view.selection.value, undefined)
})

void test('标签组可混用注册 ID 和实例配置，保存再加载后保留顺序、参数和激活项', () => {
  const details = { id: 'second', type: 'b', params: { device: 2 }, channel: 'B' }
  const root = group('a', details, 'c')
  assert.equal(root.active, 'a')
  assert.deepEqual(root.tabs, [{ id: 'a', type: 'a' }, details, { id: 'c', type: 'c' }])
  const saved = JSON.stringify(workspace(root))
  assert.deepEqual(parseLayout(saved, panels).root, root)
})

const leaf = (id: string) => group(id)
const four = () => split(split(leaf('a'), leaf('b'), 'x'), split(leaf('c'), leaf('d'), 'x'), 'y')
const box = { x: 0, y: 0, w: 806, h: 506 }
const panels = new Map(['a', 'b', 'c', 'd'].map((id) => [id, { id, title: id, component: {} }]))

void test('窗口级组件保留主副屏各自的状态，只有明确移入才转移原实例', async () => {
  const scope = effectScope()
  const notice: string[] = []
  const recalled: string[] = []
  const props = {
    storageKey: 'window-test',
    storage: { load: () => null, save: () => {} },
    initialLayout: workspace(group('b'), [{ id: 'child' }]),
  }
  const sources = catalog(
    [
      ...panels.values(),
      { id: 'c', title: 'c', component: {}, instanceMode: 'global' },
      { id: 'd', title: 'd', component: {}, multiple: true },
    ],
    [],
  )
  const session = scope.run(() => {
    const { store } = useWorkspace(
      props,
      computed(() => sources),
      (text) => notice.push(text),
      () => {},
    )
    const placement = usePlacement(store, {
      targets: new Map([['child', { ownerDocument: { defaultView: null } } as HTMLElement]]),
      limit: computed(() => 1),
      show: () => true,
      release: (id) => {
        recalled.push(id)
      },
      recallAll: () => {},
    })
    return {
      ...store,
      ...placement,
      ...createWindowActions(store, placement),
      ...usePanelActions(props, store, placement),
    }
  })
  assert.ok(session)
  try {
    await new Promise<void>((resolve) => setImmediate(resolve))
    const { state, open, openInWindow, moveToWindow, popouts, owner } = session
    const host = (id: string) => owner(locate(state.value, id).frame)
    const first = open('a', { search: '水泵' })
    assert.equal(first, 'a')
    moveToWindow(first, 'child')
    assert.equal(host(first), 'child')
    const second = openInWindow('a', '', 'float')
    assert.ok(second)
    assert.notEqual(second, first)
    assert.equal(host(first), 'child')
    assert.equal(host(second), '')
    assert.equal(open('a'), second)
    assert.equal(openInWindow('a', 'child'), first)
    assert.deepEqual(locate(state.value, first).tab?.params, { search: '水泵' })
    assert.equal(locate(state.value, second).tab?.params, undefined)
    const saved = JSON.stringify(state.value)
    assert.deepEqual(parseLayout(saved, sources, 'a'), JSON.parse(saved))
    const before = session.past.value.length
    session.place(first, { side: 'right' })
    session.place(second, { ...box, host: 'child' })
    session.recallWindow('child')
    assert.equal(session.past.value.length, before)
    assert.equal(notice.length, 3)
    assert.deepEqual(recalled, [])
    await session.close(second)
    moveToWindow(first, '', 'float')
    assert.equal(host(first), '')
    assert.deepEqual(locate(state.value, first).tab?.params, { search: '水泵' })
    assert.equal(popouts.targets.has('child'), true)
    await session.undo()
    assert.equal(host(first), 'child')
    await session.redo()
    assert.equal(host(first), '')
    assert.equal(openInWindow('c', 'child'), 'c')
    assert.equal(open('c'), 'c')
    assert.equal(host('c'), 'child')
    assert.notEqual(open('d'), open('d'))
    assert.deepEqual(parseLayout(JSON.stringify(state.value), sources), session.getLayout())
    session.recallWindow('child')
    assert.deepEqual(recalled, ['child'])
  } finally {
    scope.stop()
  }
})

function createTestDesk(config: DockProps = {}) {
  const scope = effectScope()
  const notices: string[] = []
  const targets = new Map<string, HTMLElement>()
  const props: DockProps = { ...config, storage: false }
  const session = scope.run(() => {
    const { store } = useWorkspace(
      props,
      computed(() => panels),
      (text) => notices.push(text),
      () => targets.clear(),
    )
    const placement = usePlacement(store, {
      targets,
      limit: computed(() => props.maxWindows ?? 1),
      show: ({ id }) => {
        if (id === 'blocked') return false
        targets.set(id, { ownerDocument: { defaultView: null } } as unknown as HTMLElement)
        return true
      },
      release: (id) => {
        targets.delete(id)
      },
      recallAll: () => targets.clear(),
    })
    const screens = createWindowActions(store, placement)
    return {
      ...store,
      ...placement,
      ...usePanelActions(props, store, placement),
      ...screens,
      ...createPanelCommands(store, placement, screens),
      menuFor: () => config.contextMenu ?? false,
      linkChannels: computed(() => config.linkChannels ?? ['A', 'B', 'C', 'D']),
    }
  })
  assert.ok(session)
  return { ...session, notices, dispose: () => scope.stop() }
}

void test('未开菜单时 API 仍然可以管理分组、联动、置顶、还原和关闭，操作遵守保护规则', async () => {
  const desk = createTestDesk({ initialLayout: workspace(group('a', 'b', 'c')) })
  const api = publicApi(desk)
  try {
    assert.deepEqual(menuRows(desk, 'a'), [])
    assert.equal('edit' in api, false)
    assert.ok(Object.values(api).every((method) => typeof method === 'function'))
    api.setChannel('a', '生产线')
    api.setTitle('a', '主机')
    assert.equal(api.getPanelInfo('a')?.tab?.channel, '生产线')
    const snapshot = api.getPanelInfo('a')?.tab
    assert.ok(snapshot)
    snapshot.title = '外部改动'
    assert.equal(api.getPanelInfo('a')?.tab?.title, '主机')
    api.setPinned('b', true)
    assert.equal(api.allowed('b', 'close'), false)
    assert.equal(await api.closeGroup('a'), false)
    api.floatGroup('a')
    assert.equal(api.getPanelInfo('a')?.floating, false)
    assert.equal(await api.closeOthers('a'), true)
    assert.equal(api.getPanelInfo('c'), undefined)
    api.setPinned('b', false)
    api.floatGroup('b')
    assert.equal(api.getPanelInfo('a')?.frameId, api.getPanelInfo('b')?.frameId)
    api.setAlwaysOnTop('a', true)
    assert.equal(api.getPanelInfo('b')?.top, true)
    api.setLocked(true)
    const unchanged = api.getLayoutJSON()
    api.setChannel('a', '其他')
    api.setAlwaysOnTop('a', false)
    api.splitTab('b', 'left')
    api.setPinned('a', true)
    assert.equal(api.getLayoutJSON(), unchanged)
    assert.equal(api.popoutGroup('a'), undefined)
    api.setLocked(false)
    api.minimize(api.getPanelInfo('a')?.frameId ?? '')
    assert.equal(api.getLayout().windows[0]?.parked, 'bottom-bar')
    api.activate('b')
    assert.equal(api.getLayout().windows[0]?.parked, undefined)
    api.splitTab('a', 'left')
    assert.notEqual(api.getPanelInfo('a')?.groupId, api.getPanelInfo('b')?.groupId)
    api.merge('a', 'b')
    const id = api.popoutGroup('b')
    assert.ok(id)
    assert.deepEqual(api.getWindows()[0]?.panelIds, ['b', 'a'])
    api.dockToEdge('a', 'bottom')
    assert.equal(api.getPanelInfo('a')?.windowId, id)
    api.moveToMain('a')
    assert.equal(api.getPanelInfo('a')?.windowId, '')
    api.autoHide('a', 'left')
    assert.equal(locate(desk.state.value, 'a').frame?.parked, 'left')
    api.restore('a')
    assert.equal(api.getPanelInfo('a')?.floating, false)
    api.maximize('a')
    assert.equal(api.getPanelInfo('a')?.maximized, true)
    api.unmaximize()
    assert.equal(api.getPanelInfo('a')?.maximized, false)
    assert.equal(await api.closeGroup('b'), true)
    assert.equal(api.getWindows()[0]?.open, true)
  } finally {
    desk.dispose()
  }
})

void test('只配置条件命令时隐藏空菜单入口，拆分和悬浮后按实际可见项重新计算', () => {
  const desk = createTestDesk({
    initialLayout: workspace(group('a', 'b')),
    contextMenu: [
      'restore',
      'split',
      'split',
      { label: '不显示', visible: () => false, onSelect: () => {} },
    ],
  })
  try {
    assert.equal(hasMenu(desk, 'a', 'a'), true)
    assert.deepEqual(
      menuRows(desk, 'a').map((row) => row.key),
      ['split'],
    )
    desk.splitTab('a', 'right')
    assert.equal(hasMenu(desk, 'a', 'a'), false)
    desk.float('a')
    assert.equal(hasMenu(desk, 'a', 'a'), true)
    assert.deepEqual(
      menuRows(desk, 'a').map((row) => row.key),
      ['restore'],
    )
  } finally {
    desk.dispose()
  }
})

void test('菜单按指定顺序过滤命令，业务操作收到独立上下文和同一套公开 API', () => {
  const desk = createTestDesk({
    initialLayout: workspace(group('a', 'b')),
    linkChannels: ['北区', '南区'],
    contextMenu: [
      'channel',
      'restore',
      'pin',
      { label: '隐藏项', visible: () => false, onSelect: () => assert.fail('隐藏项不能点击') },
      {
        label: '更新标题',
        disabled: (ctx) => ctx.locked,
        onSelect: (ctx, api) => api.setTitle(ctx.id, '已更新'),
      },
      'close',
    ],
  })
  try {
    const rows = menuRows(desk, 'b')
    assert.deepEqual(
      rows.map((row) => row.label ?? row.buttons[0]?.label),
      ['联动组', '固定组件', '更新标题', '关闭'],
    )
    rows[0]?.buttons[1]?.run()
    assert.equal(desk.getPanelInfo('b')?.tab?.channel, '南区')
    rows[2]?.buttons[0]?.run()
    assert.equal(desk.getPanelInfo('b')?.tab?.title, '已更新')
    rows[1]?.buttons[0]?.run()
    assert.equal(menuRows(desk, 'b')[3]?.buttons[0]?.disabled, true)
    desk.setLocked(true)
    assert.equal(menuRows(desk, 'b')[2]?.buttons[0]?.disabled, true)
  } finally {
    desk.dispose()
  }
})

void test('内置菜单覆盖每个面板命令，窗口上限与组合权限同步', () => {
  const desk = createTestDesk({ initialLayout: workspace(group('a', 'b', 'c')), contextMenu: true })
  try {
    const all = new Set<string>()
    const collect = (id: string) => {
      const rows = menuRows(desk, id)
      for (const row of rows) all.add(row.key)
      return rows
    }
    collect('a')
    desk.float('c')
    collect('c')
    const screen = desk.popout('b')
    assert.ok(screen)
    collect('b')
    assert.equal(collect('c').find((r) => r.key === 'popout')?.buttons[0]?.disabled, true)
    assert.deepEqual(
      [...all].sort(),
      [
        'refresh',
        'moveToMain',
        'popoutGroup',
        'popout',
        'pin',
        'channel',
        'alwaysOnTop',
        'restore',
        'float',
        'floatGroup',
        'maximize',
        'minimize',
        'dock',
        'split',
        'autoHide',
        'closeOthers',
        'closeGroup',
        'close',
      ].sort(),
    )
  } finally {
    desk.dispose()
  }
})

void test('配置主屏与多个副屏，按需打开、复用、空屏收发和上限拦截共用一份状态', async () => {
  const initial = workspace(group('a'), [
    { id: 'aux', title: '监控', root: split(group('b'), group('c'), 'y') },
    { id: 'blank' },
  ])
  const desk = createTestDesk({ initialLayout: initial })
  try {
    assert.deepEqual(
      desk.getWindows().map((w) => [w.id, w.open, w.panelIds]),
      [
        ['aux', false, ['b', 'c']],
        ['blank', false, []],
      ],
    )
    assert.equal(desk.owner(locate(desk.state.value, 'b').frame), 'aux')
    assert.equal(windowFrames(desk.state.value, desk.screens, '').length, 0)
    assert.equal(desk.openWindow('aux'), 'aux')
    assert.equal(desk.openWindow('aux'), 'aux')
    assert.equal(desk.canOpenWindow('aux'), true)
    assert.equal(desk.canOpenWindow(), false)
    const saved = desk.getLayoutJSON()
    assert.equal(desk.popout('a'), undefined)
    assert.equal(desk.openWindow(), undefined)
    assert.equal(desk.getLayoutJSON(), saved)
    assert.equal(desk.past.value.length, 0)
    assert.equal(desk.recallWindow('aux'), true)
    assert.equal(desk.popouts.targets.size, 0)
    assert.equal(desk.openWindow('blank'), 'blank')
    desk.moveToWindow('a', 'blank')
    assert.equal(windowRoot(desk.state.value, 'blank')?.id, locate(desk.state.value, 'a').node?.id)
    await desk.close('a')
    assert.ok(desk.popouts.targets.has('blank'))
    assert.equal(windowRoot(desk.state.value, 'blank'), undefined)
    assert.equal(await desk.closeWindow('blank'), true)
    assert.equal(desk.getWindows().length, 0)
    assert.equal(await desk.loadLayout(saved), true)
    assert.equal(desk.getWindows()[0]?.open, false)
    assert.deepEqual(desk.getWindows()[0]?.panelIds, ['b', 'c'])
  } finally {
    desk.dispose()
  }
})

void test('弹窗被拦截、配置冲突或业务拒绝关闭时保留原布局，成功关闭后撤销不主动弹窗', async () => {
  let allow = false
  const desk = createTestDesk({
    initialLayout: workspace(group('a')),
    maxWindows: 2,
    beforeClose: () => allow,
  })
  try {
    const initial = desk.getLayoutJSON()
    assert.equal(desk.openWindow({ id: 'blocked', root: group('b') }), undefined)
    assert.equal(desk.openWindow({ id: 'a' }), undefined)
    assert.equal(desk.openWindow({ id: 'bad', root: group('unregistered') }), undefined)
    assert.equal(desk.getLayoutJSON(), initial)
    const id = desk.openWindow({
      id: 'tools',
      root: group('a', 'c'),
      windows: [{ id: 'float', tree: group('d'), ...box }],
    })
    assert.equal(id, 'tools')
    assert.equal(desk.getWindows()[0]?.panelIds.length, 3)
    assert.equal(desk.recallWindow(id), false)
    assert.equal(await desk.closeWindow(id), false)
    assert.ok(desk.popouts.targets.has(id))
    const empty = desk.openWindow()
    assert.ok(empty)
    assert.equal(desk.popouts.targets.size, 2)
    assert.equal(desk.openWindow(), undefined)
    const snapshot = desk.getLayoutJSON()
    assert.equal(await desk.loadLayout(snapshot), true)
    allow = true
    assert.equal(await desk.closeWindow(id), true)
    assert.equal(desk.popouts.targets.has(id), false)
    assert.equal(allTabs(desk.state.value).length, 1)
    await desk.undo()
    assert.equal(desk.getLayoutJSON(), snapshot)
    assert.equal(desk.getWindows()[0]?.open, false)
    assert.equal(desk.getWindows()[1]?.open, true)
    assert.equal(desk.openWindow('tools'), id)
    assert.ok(await desk.resetLayout())
    assert.equal(desk.popouts.targets.size, 0)
  } finally {
    desk.dispose()
  }
})

void test('按副屏校验实例与 ID，禁止越权导入全局单例和错误的窗口归属', () => {
  const snapshot = workspace(group('a'), [{ id: 'test', root: group('a') }])
  assert.equal(allTabs(snapshot).length, 2)
  assert.deepEqual(parseLayout(snapshot, panels), JSON.parse(JSON.stringify(snapshot)))
  const single = catalog([{ id: 'a', title: 'A', component: {}, instanceMode: 'global' }], [])
  assert.throws(() => parseLayout(snapshot, single))
  assert.throws(() => parseLayout(workspace(group('a'), [{ id: 'a' }]), panels))
  assert.throws(() =>
    parseLayout(workspace(group('a'), [{ id: 'duplicate' }, { id: 'duplicate' }]), panels),
  )
  assert.throws(() =>
    parseLayout(
      workspace(group('a'), [{ id: 'test', root: group('b', { id: 'copy', type: 'b' }) }]),
      panels,
    ),
  )
  const missing = workspace(group('a'), [{ id: 'test' }])
  missing.windows.push({ id: 'child', host: 'unknown', tree: group('b'), ...box })
  assert.throws(() => parseLayout(missing, panels))
})

void test('实例策略兼容旧配置，全局单例禁止通过导入生成副本', () => {
  assert.equal(instanceMode({}), 'window')
  assert.equal(instanceMode({ multiple: false }), 'global')
  assert.equal(instanceMode({ multiple: true }), 'multiple')
  assert.equal(instanceMode({ multiple: true, instanceMode: 'window' }), 'window')
  const state = workspace(group('a', { id: 'window-dock-123-1', type: 'a' }))
  const registry = catalog([{ id: 'a', title: 'a', component: {}, instanceMode: 'global' }], [])
  assert.throws(() => parseLayout(JSON.stringify(state), registry))
})

void test('副屏用自身窗口监听画布，样式加载后更新可用尺寸，卸载后释放监听', () => {
  let resize: (width: number, height: number) => void = () => assert.fail('副屏未监听尺寸')
  let disconnected = false
  class PopupObserver {
    constructor(callback: (entries: { contentRect: { width: number; height: number } }[]) => void) {
      resize = (width, height) => callback([{ contentRect: { width, height } }])
    }
    observe(el: HTMLElement) {
      assert.equal(el, stage)
    }
    disconnect() {
      disconnected = true
    }
  }
  const stage = {
    clientWidth: 900,
    clientHeight: 0,
    ownerDocument: { defaultView: { ResizeObserver: PopupObserver } },
  } as unknown as HTMLElement
  const scope = effectScope()
  const size = scope.run(() => useStageSize(shallowRef(stage)))
  try {
    assert.deepEqual(size?.value, { w: 900, h: 0 })
    resize(890, 540)
    assert.deepEqual(size?.value, { w: 890, h: 540 })
  } finally {
    scope.stop()
  }
  assert.equal(disconnected, true)
})

void test('主屏已有同类实例时重新固定中心不抢副屏，解决冲突后可恢复并导入', async () => {
  const desk = createTestDesk({ centerId: 'a', initialLayout: workspace(group('a', 'b')) })
  try {
    const aux = desk.popout('a')
    assert.ok(aux)
    const local = desk.open('a')
    assert.ok(local && local !== 'a')
    const saved = desk.getLayoutJSON()
    const count = desk.past.value.length
    desk.setFixed(true)
    assert.equal(desk.getLayoutJSON(), saved)
    assert.equal(desk.past.value.length, count)
    assert.match(desk.notices.at(-1) ?? '', /已有/)
    assert.ok(await desk.close(local))
    desk.setFixed(true)
    assert.equal(desk.getPanelInfo('a')?.windowId, '')
    assert.equal(desk.getLayout().fixed, true)
    assert.deepEqual(desk.getWindows()[0]?.panelIds, [])
    assert.ok(await desk.loadLayout(desk.getLayoutJSON()))
  } finally {
    desk.dispose()
  }
})

void test('中心声明与已有实例、窗口 ID 冲突或默认文件无效时保留可用布局', async () => {
  const custom = workspace(group({ id: 'sensor', type: 'a' }))
  const preset = workspace(group('b'), [{ id: 'a' }])
  for (const initialLayout of [custom, preset, '{']) {
    const desk = createTestDesk({ centerId: 'a', fixedCenter: true, initialLayout })
    try {
      const saved = desk.getLayoutJSON()
      assert.equal(desk.getLayout().fixed, false)
      assert.equal(allTabs(desk.getLayout()).length, typeof initialLayout === 'string' ? 0 : 1)
      desk.setFixed(true)
      assert.equal(desk.getLayoutJSON(), saved)
      assert.ok(await desk.loadLayout(saved))
    } finally {
      desk.dispose()
    }
  }
})

void test('以自身或即将折叠的父分区为目标时，停靠和合并不跨到其他窗口', async () => {
  const desk = createTestDesk({
    initialLayout: workspace(group('a'), [
      { id: 'aux', root: group('b', { id: 'local-a', type: 'a' }) },
    ]),
  })
  try {
    assert.equal(desk.openWindow('aux'), 'aux')
    const saved = desk.getLayoutJSON()
    desk.dock('local-a', 'left', 'local-a')
    assert.equal(desk.getLayoutJSON(), saved)
    desk.splitTab('local-a', 'right')
    const root = windowRoot(desk.getLayout(), 'aux')
    assert.ok(root && 'axis' in root)
    desk.dock('local-a', 'top', root.id)
    const next = windowRoot(desk.getLayout(), 'aux')
    assert.ok(next && 'axis' in next)
    assert.equal(next.axis, 'y')
    assert.equal(tabs(next.a)[0]?.id, 'local-a')
    desk.merge('local-a', next.id)
    assert.deepEqual(desk.getWindows()[0]?.panelIds, ['b', 'local-a'])
    assert.deepEqual(
      tabs(desk.getLayout().root).map((t) => t.id),
      ['a'],
    )
    assert.ok(await desk.loadLayout(desk.getLayoutJSON()))
  } finally {
    desk.dispose()
  }
})

void test('已失效的目标不触发跨屏转移，异步关闭不影响重新打开的副屏', async () => {
  let finish: (ok: boolean) => void = () => assert.fail('未进入关闭检查')
  const desk = createTestDesk({
    initialLayout: workspace(group('a'), [{ id: 'tools', root: group('b') }]),
    beforeClose: () =>
      new Promise<boolean>((resolve) => {
        finish = resolve
      }),
  })
  try {
    assert.equal(desk.canOpenWindow('missing'), false)
    assert.equal(desk.openWindow('tools'), 'tools')
    const saved = desk.getLayoutJSON()
    desk.merge('b', 'missing')
    desk.dock('b', 'left', 'missing')
    assert.equal(desk.getLayoutJSON(), saved)
    desk.popouts.release('tools')
    const closing = desk.closeWindow('tools')
    assert.equal(desk.openWindow('tools'), 'tools')
    finish(true)
    assert.equal(await closing, false)
    assert.equal(desk.getLayoutJSON(), saved)
    assert.ok(desk.getWindows()[0]?.open)
  } finally {
    desk.dispose()
  }
})

void test('固定中心与关闭检查保护整个标签组，只有成功的操作进入撤销历史', async () => {
  const scope = effectScope()
  let canClose = false
  const initialLayout = workspace(group('a', 'b'))
  const session = scope.run(() =>
    useWorkspace(
      {
        initialLayout,
        centerId: 'a',
        fixedCenter: true,
        storageKey: 'test',
        storage: { load: () => null, save: () => {} },
        beforeClose: (tab) => tab.id !== 'b' || canClose,
      },
      computed(() => panels),
      (message) => assert.fail(message),
      () => {},
    ),
  )
  assert.ok(session)
  const { store } = session
  try {
    await new Promise<void>((resolve) => setImmediate(resolve))
    const root = store.state.value.root
    assert.ok(root)
    assert.equal(store.allowed(root.id, 'move'), false)
    await store.close(root.id)
    assert.equal(store.past.value.length, 0)
    store.setFixed(false)
    assert.equal(store.allowed(root.id, 'move'), true)
    await store.close(root.id)
    assert.deepEqual(store.getLayout(), initialLayout)
    assert.equal(store.past.value.length, 1)
    canClose = true
    await store.close(root.id)
    assert.equal(store.state.value.root, undefined)
    await store.undo()
    assert.deepEqual(store.getLayout(), initialLayout)
    canClose = false
    await store.redo()
    assert.deepEqual(store.getLayout(), initialLayout)
    assert.equal(store.future.value.length, 1)
    canClose = true
    await store.redo()
    assert.equal(store.state.value.root, undefined)
  } finally {
    scope.stop()
  }
})

void test('业务管理布局时不访问存储，默认 JSON、对象、导入与重置使用相同校验', async () => {
  const scope = effectScope()
  const notices: string[] = []
  const initial = workspace(split(group('a'), group('b'), 'x', 0.35))
  const session = scope.run(() =>
    useWorkspace(
      { initialLayout: JSON.stringify(initial), storage: false, autoSave: true },
      computed(() => panels),
      (msg) => notices.push(msg),
      () => {},
    ),
  )
  assert.ok(session)
  try {
    const { store } = session
    assert.equal(store.ready.value, true)
    assert.equal(store.storageEnabled.value, false)
    assert.deepEqual(store.getLayout(), initial)
    assert.equal(store.getLayoutJSON(true), JSON.stringify(initial, null, 2))
    const saved = store.getLayout()
    saved.windows.push({ id: 'float', tree: group('c'), ...box })
    assert.equal(store.getLayout().windows.length, 0)
    assert.equal(await store.loadLayout(saved), true)
    saved.windows.length = 0
    assert.equal(store.getLayout().windows.length, 1)
    await store.saveLayout('不会写入本地')
    assert.equal(store.plans.value.length, 0)
    assert.deepEqual(notices, [])
    const before = store.getLayoutJSON()
    assert.equal(await store.loadLayout('{"version":1}'), false)
    assert.equal(store.getLayoutJSON(), before)
    assert.equal(notices.length, 1)
    assert.equal(await store.resetLayout(), true)
    assert.deepEqual(store.getLayout(), initial)
    assert.equal(await store.loadLayout(before), true)
    assert.equal(store.getLayoutJSON(), before)
  } finally {
    scope.stop()
  }
})

void test('异步存储按用户和页面隔离，并忽略上一用户延迟返回的布局', async () => {
  const scope = effectScope()
  const store = new Map<string, string>()
  const state = shallowRef(workspace())
  let release: (value: string) => void = () => {}
  const pending = new Promise<string>((resolve) => {
    release = resolve
  })
  const props = reactive({
    userId: 'first',
    storageKey: 'page1',
    storage: {
      load: (key: string) => (key.includes('first') ? pending : (store.get(key) ?? null)),
      save: (key: string, value: string) => {
        store.set(key, value)
      },
    },
  })
  const controller = scope.run(() =>
    usePersistence(
      props,
      state,
      (s) => parseLayout(s, panels),
      (s) => {
        state.value = s ?? workspace()
      },
      () => {},
    ),
  )
  assert.ok(controller)
  const tick = () => new Promise<void>((resolve) => setImmediate(resolve))
  await tick()
  props.userId = 'second'
  await tick()
  assert.ok(controller.ready.value)
  state.value = workspace(leaf('a'))
  await controller.saveLayout('方案一')
  release(JSON.stringify({ current: JSON.stringify(workspace(leaf('b'))) }))
  await tick()
  assert.equal(allTabs(state.value)[0]?.id, 'a')
  props.storageKey = 'page2'
  await tick()
  assert.equal(controller.plans.value.length, 0)
  assert.equal(state.value.root, undefined)
  props.storageKey = 'page1'
  await tick()
  assert.equal(controller.plans.value[0]?.name, '方案一')
  assert.equal(allTabs(state.value)[0]?.id, 'a')
  scope.stop()
})
void test('交点在两个方向同步移动，对齐的分隔条共同遵守最小尺寸', () => {
  const { bars, joints } = arrange(four(), box, panels)
  assert.equal(joints.length, 1)
  const joint = joints[0]
  assert.ok(joint)
  assert.equal(joint.bars.length, 3)
  assert.deepEqual(
    [...ratios(joint.bars, 800, -800, bars).values()],
    [650 / 800, 650 / 800, 100 / 500],
  )
  const t = arrange(split(leaf('a'), split(leaf('b'), leaf('c'), 'y'), 'x'), box, panels)
  assert.equal(t.joints[0]?.bars.length, 2)
})
void test('悬浮窗口合并、整组停靠、拆出标签和回到原组', () => {
  const state = workspace(four())
  move(state, 'a', { ...box })
  move(state, 'b', { ...box })
  move(state, 'a', { target: 'b', side: 'bottom' })
  assert.equal(state.windows.length, 1)
  const frame = state.windows[0]
  assert.ok(frame)
  move(state, frame.id, { side: 'left' })
  assert.equal(state.windows.length, 0)
  assert.equal(locate(state, 'a').parent?.axis, 'y')
  move(state, 'a', { target: 'b', side: 'center' })
  assert.equal(tabs(locate(state, 'b').node).length, 2)
  move(state, 'a', box)
  const origin = state.windows[0]?.origin
  assert.ok(origin)
  move(state, 'a', origin)
  assert.equal(locate(state, 'a').node, locate(state, 'b').node)
  assert.equal(allTabs(state).length, 4)
})
void test('八向缩放保持对边和边界', () => {
  const b = { x: 100, y: 100, w: 400, h: 300 }
  for (const dir of ['w', 'e', 'n', 's', 'nw', 'ne', 'sw', 'se']) {
    const r = resize(b, dir, 1000, 1000, 900, 600, { w: 180, h: 120 })
    assert.ok(r.w >= 180 && r.h >= 120 && r.x + r.w <= 900 && r.y + r.h <= 600)
    assert.equal(dir.includes('w') ? r.x + r.w : r.x, dir.includes('w') ? 500 : 100)
    assert.equal(dir.includes('n') ? r.y + r.h : r.y, dir.includes('n') ? 400 : 100)
  }
})
void test('悬浮窗贴边和工作区缩小时，尺寸和位置保持在可视范围，重复计算不漂移', () => {
  for (const [w, h] of [
    [2038, 836],
    [2023, 821],
    [240, 160],
  ] as const) {
    for (const x of [-10, 1105, 2040])
      for (const y of [-20, 516, 800]) {
        const fitted = fit({ x, y, w: 300, h: 320 }, w, h)
        assert.ok(
          fitted.x >= 0 && fitted.y >= 0 && fitted.x + fitted.w <= w && fitted.y + fitted.h <= h,
        )
        assert.deepEqual(fit(fitted, w, h), fitted)
      }
  }
})
void test('在不同窗口间合并、拆分和整组移回，移出最后一个面板时移除空分区', () => {
  const s = workspace(four())
  move(s, 'a', box)
  move(s, 'b', box)
  const one = locate(s, 'a').frame,
    two = locate(s, 'b').frame
  assert.ok(one && two)
  move(s, 'c', { target: one.id, side: 'right' })
  move(s, 'c', { target: two.id, side: 'bottom' })
  move(s, 'a', { target: 'b', side: 'center' })
  assert.equal(s.windows.length, 1)
  assert.equal(locate(s, 'a').node, locate(s, 'b').node)
  move(s, 'a', { target: 'b', side: 'left' })
  assert.equal(arrange(two.tree, box, panels).joints[0]?.bars.length, 2)
  move(s, two.id, { target: 'd', side: 'right' })
  assert.equal(s.windows.length, 0)
  assert.equal(locate(s, 'a').parent?.axis, 'x')
  assert.equal(locate(s, 'c').parent?.axis, 'y')
  assert.deepEqual(
    allTabs(s)
      .map((t) => t.id)
      .sort(),
    ['a', 'b', 'c', 'd'],
  )
  assert.deepEqual(parseLayout(JSON.stringify(s), panels), s)
})
void test('只有已有停靠分区的工作区才需要手动选择落点，主副屏独立判断', () => {
  const s = workspace(leaf('a'))
  move(s, 'a', { ...box, host: 'child' })
  assert.equal(windowRoot(s, ''), undefined)
  assert.equal(windowRoot(s, 'child'), undefined)
  move(s, 'a', { side: 'center', target: 'child' }, box)
  assert.equal(windowRoot(s, 'child'), locate(s, 'a').node)
  assert.equal(windowRoot(s, ''), undefined)
  move(s, 'a', { side: 'center' })
  assert.equal(windowRoot(s, ''), s.root)
  assert.equal(windowRoot(s, 'child'), undefined)
})
void test('有停靠分区时两种模式都在窗口中央打开，手动停靠前保留原布局', () => {
  const s = workspace(leaf('a'))
  const root = s.root
  const size = { w: 1000, h: 700 }
  const rect = centeredRect(undefined, size)
  assert.deepEqual(rect, { x: 270, y: 190, w: 460, h: 320 })
  for (const [id, dockable] of [
    ['b', true],
    ['c', false],
  ] as const) {
    s.windows.push({ id: `frame-${id}`, tree: leaf(id), ...rect, dockable })
    assert.equal(s.root, root)
  }
  move(s, 'b', { ...rect, x: 12, y: 65 })
  const saved = parseLayout(JSON.stringify(s), panels)
  assert.equal(locate(saved, 'b').frame?.dockable, true)
  assert.equal(locate(saved, 'c').frame?.dockable, false)
  assert.deepEqual(saved.root, root)
  move(saved, 'b', { target: 'a', side: 'center' })
  assert.deepEqual(
    tabs(saved.root).map((t) => t.id),
    ['a', 'b'],
  )
  assert.equal(saved.windows.length, 1)
  assert.equal(saved.windows[0]?.id, 'frame-c')
  assert.throws(() =>
    parseLayout(JSON.stringify(s).replace('"dockable":true', '"dockable":"true"'), panels),
  )
})
void test('悬浮面板只在所属窗口中使用，移回或收回后由主工作台接管', () => {
  const s = workspace(four())
  move(s, 'a', box)
  const popup = locate(s, 'a').frame
  assert.ok(popup)
  const active = new Set([popup.id])
  const owner = (id: string) => windowOf(locate(s, id).frame, active)
  move(s, 'b', { ...box, host: popup.id })
  assert.equal(owner('a'), popup.id)
  assert.equal(owner('b'), popup.id)
  assert.equal(owner('c'), '')
  assert.equal(windowFrames(s, active, '').length, 0)
  assert.equal(windowFrames(s, active, popup.id).length, 1)
  const floating = locate(s, 'b').frame
  move(s, 'b', { ...box, x: 48, y: 113, host: popup.id })
  assert.equal(locate(s, 'b').frame, floating)
  assert.equal(owner('b'), popup.id)
  move(s, 'b', box)
  assert.equal(owner('b'), '')
  move(s, 'b', { ...box, host: popup.id })
  assert.deepEqual(parseLayout(JSON.stringify(s), panels), s)
  active.clear()
  assert.equal(windowFrames(s, active, '').length, 2)
  assert.equal(owner('a'), '')
  assert.equal(owner('b'), '')
})
void test('独立窗口没有停靠分区时，重新停靠会在本窗口重建分区', () => {
  const s = workspace(four())
  const active = new Set(['child'])
  move(s, 'a', { ...box, host: 'child' })
  move(s, 'a', { side: 'right', target: 'child' }, box)
  const root = locate(s, 'a').frame
  assert.equal(root?.id, 'child')
  assert.equal(windowFrames(s, active, 'child').length, 0)
  assert.equal(tabs(s.root).length, 3)
  move(s, 'b', { side: 'center', target: 'child' }, box)
  assert.deepEqual(
    tabs(root?.tree).map((t) => t.id),
    ['a', 'b'],
  )
  assert.equal(s.windows.length, 1)
  assert.deepEqual(parseLayout(JSON.stringify(s), panels), s)
})
void test('悬浮窗跨主副屏边界时保留抓取偏移，前缘和后缘可同时显示', () => {
  const main = { x: 0, y: 80, w: 1000, h: 700 }
  const right = { x: 1000, y: 120, w: 800, h: 550 }
  const frame = { x: 820, y: 240, w: 420, h: 300 }
  assert.deepEqual(floatPosition(frame, main), { x: 820, y: 160 })
  assert.deepEqual(floatPosition(frame, right, main), { x: -180, y: 120 })
  assert.deepEqual(floatPosition(frame, main, right), floatPosition(frame, main))
  assert.deepEqual(floatPosition(frame, right, main), floatPosition(frame, right))
  assert.equal(floatPosition({ ...frame, x: 1000 }, main, right), undefined)
  assert.equal(floatPosition(frame, { ...main, x: 200 }, main), undefined)
})
void test('向左或向上跨屏时支持负屏幕坐标，窗口间隔不参与浮窗尺寸计算', () => {
  const main = { x: 0, y: 0, w: 1000, h: 700 }
  const left = { ...main, x: -1040 }
  const top = { ...main, y: -760 }
  const frame = { x: -100.5, y: -125.5, w: 320, h: 240 }
  assert.deepEqual(floatPosition(frame, left, main), { x: 939.5, y: -125.5 })
  assert.deepEqual(floatPosition(frame, top, main), { x: -100.5, y: 634.5 })
  assert.deepEqual(floatPosition(frame, main, left), { x: -100.5, y: -125.5 })
})
void test('跨屏移动四分区浮窗时只改变外层位置，内容和分隔条在窗内不偏移', () => {
  const tree = four()
  const relative = (bounds: typeof box) => {
    const { panes, bars, joints } = arrange(tree, bounds, panels)
    return {
      panes: panes.map((p) => cssBox(p, 1, bounds)),
      bars: bars.map((b) => cssBox(b, 2, bounds)),
      joints: joints.map((j) => cssBox({ ...j, w: 14, h: 14 }, 3, bounds)),
    }
  }
  const target = { ...box, x: 319.5, y: 123 }
  assert.notDeepEqual(cssBox(box), cssBox(target))
  assert.deepEqual(relative(box), relative(target))
})
void test('副屏删除整组后不回流，空副屏可继续接收悬浮面板和停靠分区', () => {
  const s = workspace(four())
  const screens = new Set(['child'])
  move(s, 'a', { side: 'center', target: 'child' }, box)
  move(s, 'b', { side: 'center', target: 'a' })
  const group = locate(s, 'a').node
  assert.ok(group)
  detach(s, group.id)
  assert.deepEqual(
    allTabs(s).map((t) => t.id),
    ['c', 'd'],
  )
  assert.equal(s.windows.length, 0)
  move(s, 'c', { ...box, host: 'child' })
  move(s, 'd', { side: 'center', target: 'child' }, box)
  assert.equal(windowOf(locate(s, 'c').frame, screens), 'child')
  assert.equal(locate(s, 'd').frame?.id, 'child')
  assert.equal(s.root, undefined)
})
void test('中心组件改为单例后兼容旧方案，保留原件和其他分区，原件已关时接管副本', () => {
  const extra = { id: 'dock-abc-1', type: 'a', channel: 'B' }
  const original = workspace(split(leaf('a'), leaf('b'), 'x'))
  original.windows.push({ id: 'extra', tree: group(extra), ...box })
  const saved = JSON.stringify(original)
  assert.throws(() => parseLayout(saved, panels))
  const restored = parseLayout(saved, panels, 'a')
  assert.deepEqual(restored.root, original.root)
  assert.equal(restored.windows.length, 0)
  detach(original, 'a')
  const next = parseLayout(JSON.stringify(original), panels, 'a')
  const center = locate(next, 'a')
  assert.equal(center.frame?.id, 'extra')
  assert.equal(center.tab?.channel, 'B')
  assert.ok(center.node && 'tabs' in center.node && center.node.active === 'a')
  assert.deepEqual(parseLayout(JSON.stringify(next), panels, 'a'), next)
})
void test('布局导入拒绝重复标识、未注册、比例错误、丢失固定中心', () => {
  const s = workspace(four())
  const parse = () => parseLayout(JSON.stringify(s), panels, 'a')
  assert.deepEqual(parse(), s)
  s.fixed = true
  move(s, 'a', box)
  assert.throws(parse)
  s.fixed = false
  s.root = split(leaf('b'), leaf('b'), 'x')
  assert.throws(parse)
  s.root = leaf('unknown')
  assert.throws(parse)
  s.root = split(leaf('b'), leaf('c'), 'x', 2)
  assert.throws(parse)
})
void test('仅注册显式启用的路由，保留静态参数，菜单隐藏独立控制', () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/a',
        component: {},
        props: { mode: 1 },
        meta: { title: 'A', hideInMenu: true, dock: true },
      },
      { path: '/b', component: {}, meta: { title: 'B', dock: { enabled: false } } },
      { path: '/c', component: {}, meta: { title: 'C' } },
      { path: '/d', redirect: '/a', meta: { title: 'D', dock: true } },
    ],
  })
  const list = catalog([], router.getRoutes())
  assert.deepEqual([...list.keys()], ['/a'])
  assert.deepEqual(list.get('/a')?.props, { mode: 1 })
})
