<script setup lang="ts">
import { useTimeoutFn } from '@vueuse/core'
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'

import AppIcon from '@/components/icons/AppIcon.vue'

import { allTabs, locate, windowRoot } from '../layout/tree'
import { instanceMode } from '../panels/instances'
import { useDockLayout } from '../workspace/controller'

import type { DockPanel, DockTab } from '../types'

type Mode = 'dock' | 'float'
const props = defineProps<{ id: string }>()
const modes = { dock: '停靠', float: '悬浮' } as const
const dock = useDockLayout()
const { panels, state, locked, allowed } = dock
const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const drawerId = useId()
const expanded = ref(false)
const faded = ref(false)
const fade = useTimeoutFn(() => {
  faded.value = true
}, 5000)
const query = ref('')
const pending = ref(new Map<string, Mode>())
const choosing = ref('')
const dockHint = computed(() =>
  windowRoot(state.value, props.id)
    ? '勾选「停靠」后，拖动标题到目标区域。'
    : '工作区为空，勾选「停靠」会直接铺满。',
)
function wake() {
  faded.value = false
  if (!expanded.value) fade.start()
}
function openDrawer() {
  fade.stop()
  faded.value = false
  expanded.value = true
}
function hide() {
  expanded.value = false
  wake()
  query.value = ''
  pending.value.clear()
  choosing.value = ''
}
function outside(event: Event) {
  if (expanded.value && root.value && !event.composedPath().includes(root.value)) hide()
}
function escape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !expanded.value) return
  hide()
  trigger.value?.focus()
}
onMounted(() => {
  const doc = root.value?.ownerDocument
  doc?.addEventListener('pointerdown', outside)
  doc?.addEventListener('keydown', escape)
})
onBeforeUnmount(() => {
  const doc = root.value?.ownerDocument
  doc?.removeEventListener('pointerdown', outside)
  doc?.removeEventListener('keydown', escape)
})

// 已用组件从当前布局计算，取消关闭、撤销或跨窗拖动都不需要同步第二份选中状态。
function moveSource(tab: DockTab) {
  const host = dock.owner(locate(state.value, tab.id).frame)
  const screens = state.value.screens ?? []
  const index = screens.findIndex((s) => s.id === host)
  const screen = screens[index]
  const from = !screen ? '主屏' : screens.length === 1 ? '副屏' : `副屏 ${index + 1}`
  const label = screen?.title ? `${from} · ${screen.title}` : from
  return {
    id: tab.id,
    index,
    from,
    label,
    hint: `将「${dock.title(tab)}」从${label}移到当前窗口，保留组件状态`,
    disabled: !allowed(tab.id, props.id ? 'float' : 'move'),
  }
}
function row(panel: DockPanel, tab?: DockTab, outside: DockTab[] = [], index = 0) {
  const frame = tab && locate(state.value, tab.id).frame
  const floating =
    frame && frame.id !== props.id && !frame.dockable && (!frame.parked || frame.wasFloating)
  const mode: Mode = tab ? (floating ? 'float' : 'dock') : (pending.value.get(panel.id) ?? 'dock')
  const title = (tab ? dock.title(tab) : panel.title) + (index ? ` ${index + 1}` : '')
  // 取配置中的副屏顺序，不随浮窗的前后顺序改变。
  const sources = outside.map(moveSource).sort((a, b) => a.index - b.index)
  const policy = instanceMode(panel)
  const unavailable = locked.value || (!!props.id && panel.floatable === false)
  return {
    panel,
    tab,
    title,
    mode,
    index,
    key: tab?.id ?? panel.id,
    sources,
    multiple: policy === 'multiple',
    cannotMove: unavailable || sources.every((s) => s.disabled),
    disabled:
      unavailable || (tab ? !allowed(tab.id, 'close') : !!sources.length && policy === 'global'),
    fixed: unavailable || panel.floatable === false || (!!tab && !allowed(tab.id, 'float')),
  }
}
type Row = ReturnType<typeof row>
const groups = computed(() => {
  const result = new Map<string, Row[]>()
  if (!expanded.value) return result
  const local = new Map<string, DockTab[]>()
  const elsewhere = new Map<string, DockTab[]>()
  for (const tab of allTabs(state.value)) {
    const map = dock.owner(locate(state.value, tab.id).frame) === props.id ? local : elsewhere
    const items = map.get(tab.type) ?? []
    items.push(tab)
    map.set(tab.type, items)
  }
  const filter = query.value.trim().toLowerCase()
  const items = [...panels.value.values()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  for (const panel of items) {
    const label = panel.group ?? '组件'
    const used = local.get(panel.id)
    if (
      ![panel.id, panel.title, label, ...(used?.map(dock.title) ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(filter)
    )
      continue
    const rows = result.get(label) ?? []
    if (used) used.forEach((t, i) => rows.push(row(panel, t, undefined, i)))
    else
      rows.push(
        row(
          panel,
          undefined,
          instanceMode(panel) === 'multiple' ? undefined : elsewhere.get(panel.id),
        ),
      )
    result.set(label, rows)
  }
  return result
})
function choose(item: Row, mode: Mode) {
  if (item.mode === mode && (!item.tab || mode !== 'dock' || windowRoot(state.value, props.id)))
    return
  if (!item.tab) pending.value.set(item.panel.id, mode)
  else dock.setMode(item.tab.id, mode)
}
function add(item: Row) {
  dock.openInWindow(item.panel.id, props.id, item.mode)
  pending.value.delete(item.panel.id)
  if (dock.viewport(props.id).w < 960) hide()
}
function moveHere(item: Row, id: string) {
  dock.moveToWindow(id, props.id, item.mode)
  pending.value.delete(item.panel.id)
  hide()
}
function reveal(item: Row) {
  if (!item.tab) return add(item)
  dock.activate(item.tab.id)
  hide()
}
function toggle(item: Row, event: Event) {
  const input = event.currentTarget as HTMLInputElement
  input.checked = !!item.tab
  if (item.tab) void dock.close(item.tab.id)
  else add(item)
}
</script>

<template>
  <div
    v-show="!dock.transfer.value && !dock.dragging.value.size"
    ref="root"
    class="dk-library"
  >
    <button
      ref="trigger"
      type="button"
      class="dk-library-trigger"
      :class="{ faded }"
      :title="expanded ? '收起组件列表' : '添加组件'"
      aria-label="添加组件"
      :aria-controls="expanded ? drawerId : undefined"
      :aria-expanded="expanded"
      @pointerenter="wake"
      @focus="wake"
      @click="expanded ? hide() : openDrawer()"
    >
      <AppIcon
        :name="expanded ? 'ion:chevron-back-outline' : 'ion:grid-outline'"
        :size="20"
      />
    </button>
    <Transition name="dk-slide">
      <aside
        v-if="expanded"
        :id="drawerId"
        class="dk-drawer"
        aria-label="添加组件"
      >
        <div class="dk-drawer-heading">
          <strong>添加组件</strong>
          <button
            title="收起组件列表"
            @click="hide"
          >
            <AppIcon
              name="ion:close-outline"
              :size="18"
            />
          </button>
        </div>
        <label class="dk-search">
          <AppIcon name="ion:search-outline" />
          <input
            v-model="query"
            placeholder="搜索组件"
            aria-label="搜索组件"
          />
        </label>
        <div class="dk-catalog">
          <section
            v-for="[label, rows] in groups"
            :key="label"
          >
            <h3>
              {{ label }}
              <span>{{ rows.filter((r) => r.tab).length }} / {{ rows.length }}</span>
            </h3>
            <div
              v-for="item in rows"
              :key="item.key"
              class="dk-entry"
              :data-type="item.panel.id"
            >
              <div
                class="dk-mode"
                role="group"
                :aria-label="item.title + '显示方式'"
              >
                <button
                  v-for="(text, key) in modes"
                  :key="key"
                  :title="key === 'dock' ? dockHint : '自由移动，贴近边缘时保持悬浮'"
                  :disabled="item.fixed"
                  :aria-pressed="item.mode === key"
                  @click="choose(item, key)"
                >
                  {{ text }}
                </button>
              </div>
              <input
                type="checkbox"
                :aria-label="item.title"
                :checked="!!item.tab"
                :disabled="item.disabled"
                :title="
                  item.tab
                    ? '关闭此组件'
                    : item.disabled && item.sources.length
                      ? '全局单例，请使用移入按钮'
                      : '添加到当前窗口'
                "
                @change="toggle(item, $event)"
              />
              <button
                class="dk-entry-name"
                :disabled="!item.tab && item.disabled"
                :title="item.tab ? '定位到' + item.title : item.title"
                @click="reveal(item)"
              >
                <AppIcon :name="item.panel.icon ?? 'ion:cube-outline'" />
                <span>{{ item.title }}</span>
              </button>
              <button
                v-if="item.sources.length === 1 && item.sources[0]"
                class="dk-move-here"
                :disabled="item.cannotMove"
                :title="item.sources[0].hint"
                :aria-label="item.sources[0].hint"
                @click="moveHere(item, item.sources[0].id)"
              >
                从{{ item.sources[0].from }}移入
              </button>
              <button
                v-else-if="item.sources.length > 1"
                class="dk-move-here"
                :aria-expanded="choosing === item.key"
                :disabled="item.cannotMove"
                :title="'从其他窗口移入' + item.title"
                :aria-label="'选择要移入的' + item.title + '来源窗口'"
                @click="choosing = choosing === item.key ? '' : item.key"
              >
                移入
                <AppIcon
                  :name="
                    choosing === item.key ? 'ion:chevron-up-outline' : 'ion:chevron-down-outline'
                  "
                />
              </button>
              <div
                v-if="item.sources.length > 1 && choosing === item.key"
                class="dk-move-sources"
                role="group"
                :aria-label="item.title + '的来源窗口'"
              >
                <button
                  v-for="source in item.sources"
                  :key="source.id"
                  :title="source.hint"
                  :disabled="item.cannotMove || source.disabled"
                  @click="moveHere(item, source.id)"
                >
                  <span>{{ source.label }}</span>
                  移入
                </button>
              </div>
              <button
                v-if="item.multiple && item.tab && !item.index"
                class="dk-another"
                :disabled="locked"
                :title="'再添加一个' + item.panel.title"
                @click="add(item)"
              >
                <AppIcon
                  name="ion:add-outline"
                  :size="18"
                />
              </button>
            </div>
          </section>
          <div
            v-if="!groups.size"
            class="dk-empty"
          >
            没有匹配的组件
          </div>
        </div>
        <p>
          <template v-if="state.locked">布局已锁定。可点击组件名称定位，解锁后可编辑。</template>
          <template v-else>
            {{ dockHint }}
            <br />
            已勾选表示当前窗口在用。点名称定位，取消勾选关闭。
          </template>
        </p>
      </aside>
    </Transition>
  </div>
</template>

<style scoped>
.dk-library {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: calc(100% - 34px);
  max-width: 344px;
  z-index: 5;
  pointer-events: none;
}
.dk-library button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--dk-radius);
  min-height: 26px;
}
.dk-library button:disabled,
input:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}
.dk-library button:enabled:hover,
.dk-library-trigger[aria-expanded='true'] {
  color: var(--dk-blue);
  background: var(--dk-soft);
}
.dk-library .dk-library-trigger {
  position: absolute;
  pointer-events: auto;
  top: 50%;
  left: 0;
  transform: translateY(-50%);
  width: 34px;
  height: 46px;
  border: 1px solid var(--dk-line);
  border-left: 0;
  border-radius: 0 10px 10px 0;
  box-shadow: 2px 2px 10px #071a4124;
  color: var(--dk-blue);
  background: var(--dk-paper);
  transition:
    left 160ms ease,
    opacity 180ms ease;
}
.dk-library-trigger.faded {
  opacity: 0.5;
}
.dk-library-trigger:focus {
  outline: 2px solid var(--dk-blue);
  outline-offset: -2px;
}
.dk-library .dk-library-trigger[aria-expanded='true'] {
  left: 100%;
}
.dk-drawer {
  position: absolute;
  pointer-events: auto;
  top: 0;
  bottom: 0;
  left: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: var(--dk-paper);
  border-right: 1px solid var(--dk-line);
  box-shadow: 8px 0 22px #071a4124;
  z-index: 4;
  font-size: 14px;
}
.dk-slide-enter-active,
.dk-slide-leave-active {
  transition: transform 160ms ease;
}
.dk-slide-enter-from,
.dk-slide-leave-to {
  transform: translateX(-100%);
}
.dk-slide-leave-active {
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .dk-library .dk-library-trigger,
  .dk-slide-enter-active,
  .dk-slide-leave-active {
    transition: none;
  }
}
.dk-drawer-heading,
.dk-search,
.dk-entry,
h3,
.dk-mode {
  display: flex;
  align-items: center;
}
.dk-drawer-heading {
  padding: 12px 14px 10px;
  font-size: 16px;
  justify-content: space-between;
}
.dk-drawer-heading button,
.dk-another {
  width: 26px;
}
.dk-search {
  border: 1px solid var(--dk-line);
  border-radius: var(--dk-radius);
  color: var(--dk-muted);
  padding: 6px 10px;
  margin: 0 14px 10px;
}
.dk-search:focus-within {
  border-color: var(--dk-blue);
}
.dk-search input {
  margin-left: 8px;
  width: 100%;
  min-width: 0;
  color: var(--dk-ink);
  outline: none;
  background: transparent;
}
.dk-catalog {
  min-height: 0;
  flex: 1;
  overflow: auto;
}
h3 {
  margin: 0;
  background: var(--dk-soft);
  color: var(--dk-muted);
  padding: 6px 14px;
  font-size: 13px;
  justify-content: space-between;
}
.dk-entry {
  flex-wrap: wrap;
  padding: 7px 12px;
}
.dk-entry > * + * {
  margin-left: 8px;
}
.dk-entry:hover {
  background: rgb(var(--color-primary) / 0.045);
}
.dk-entry-name {
  min-width: 0;
  flex: 1;
}
.dk-entry-name .app-icon {
  margin-right: 6px;
}
.dk-library .dk-entry-name {
  justify-content: flex-start;
}
.dk-entry-name span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dk-entry-name .app-icon,
.dk-another {
  color: var(--dk-blue);
}
.dk-entry input {
  accent-color: rgb(var(--color-primary));
  width: 16px;
  height: 16px;
  flex: none;
  cursor: pointer;
}
.dk-mode {
  border: 1px solid var(--dk-line);
  border-radius: var(--dk-radius);
  overflow: hidden;
  flex: none;
  margin-right: 4px;
}
.dk-mode button {
  font-size: 12px;
  padding: 0 7px;
  color: var(--dk-muted);
  border-radius: 0;
}
.dk-mode button[aria-pressed='true'] {
  background: rgb(var(--color-primary) / 0.12);
  color: var(--dk-blue);
  font-weight: 600;
}
.dk-move-here {
  flex: none;
  color: var(--dk-blue);
  font-size: 12px;
}
.dk-entry > .dk-move-sources {
  flex: 0 0 100%;
  min-width: 0;
  margin: 6px 0 0;
  padding: 4px;
  background: var(--dk-soft);
  border-radius: var(--dk-radius);
}
.dk-move-sources button {
  width: 100%;
  padding: 4px 8px;
  color: var(--dk-blue);
  font-size: 13px;
}
.dk-move-sources span {
  flex: 1;
  margin-right: 8px;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dk-ink);
}
.dk-drawer p {
  font-size: 12px;
  color: var(--dk-muted);
  margin: 0;
  padding: 12px;
  border-top: 1px solid var(--dk-line);
}
@media (max-width: 360px) {
  .dk-entry {
    padding: 7px 6px;
  }
  .dk-entry > * + * {
    margin-left: 5px;
  }
  .dk-entry-name .app-icon {
    display: none;
  }
}
</style>
