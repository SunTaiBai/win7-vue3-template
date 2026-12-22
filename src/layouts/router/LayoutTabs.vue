<!--
  管理标签栏滚动、右键菜单与页面操作。
  @author SGJ
-->
<script setup lang="ts">
import { onClickOutside, useResizeObserver } from '@vueuse/core'
import { computed, nextTick, ref, watch } from 'vue'

import MenuIcon from '../navigation/MenuIcon.vue'

import type { Tab } from './useTabs'
/** 已打开的标签与当前路由。 */
const props = defineProps<{
  /** 按显示顺序排列的标签。 */
  tabs: Tab[]
  /** 当前路由的完整路径。 */
  active: string
}>()
/** 由外层布局执行标签与缓存操作。 */
const emit = defineEmits<{
  /** 切换到指定路径。 */
  select: [key: string]
  /** 请求关闭指定标签。 */
  close: [tab: Tab]
  /** 请求关闭其余未固定标签。 */
  others: [tab: Tab]
  /** 请求重建指定页面实例。 */
  refresh: [tab: Tab]
  /** 请求切换标签固定状态。 */
  pin: [tab: Tab]
}>()
/** 与外层同步内容区最大化状态。 */
const maximized = defineModel<boolean>('maximized')
/** 当前路径对应的标签，可能尚未创建。 */
const current = computed(() => props.tabs.find((t) => t.key === props.active))
/** 标签总宽度是否超过可用空间。 */
const overflow = ref(false)
/** 测量滚动按钮预留宽度。 */
const scrollLeftButton = ref<HTMLButtonElement>()
/** 所有标签组成的内容条。 */
const strip = ref<HTMLElement>()
/** 扣除滚动按钮的影响后判断是否需要滚动。 */
function measure() {
  const viewport = list.value
  if (viewport && strip.value)
    overflow.value =
      strip.value.offsetWidth >
      viewport.clientWidth + 2 * (scrollLeftButton.value?.offsetWidth ?? 0)
}

/** 将普通纵向滚轮转换为横向滚动，保留组合键操作。 */
function wheel(e: WheelEvent) {
  if (overflow.value && e.deltaY && !e.shiftKey && !e.ctrlKey) {
    e.preventDefault()
    list.value?.scrollBy({ left: e.deltaY })
  }
}
/** 按方向滚动一段距离并遵循系统动画偏好。 */
function scroll(direction: number) {
  list.value?.scrollBy({
    left: direction * 180,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  })
}
/** 以当前激活标签为目标打开操作菜单。 */
function actions(e: MouseEvent) {
  if (!current.value) return
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  context.value = context.value
    ? undefined
    : { tab: current.value, left: `${Math.max(0, rect.right - 152)}px`, top: `${rect.bottom}px` }
}
/** 右键浮层与可滚动的标签视口。 */
const actionButton = ref<HTMLButtonElement>(),
  menu = ref<HTMLElement>(),
  list = ref<HTMLElement>()
useResizeObserver([list, strip], measure)
/** 操作目标和浮层坐标。 */
const context = ref<{
  /** 本次操作指向的标签。 */
  tab: Tab
  /** 浮层距视口左边的像素数。 */
  left: string
  /** 浮层距视口顶部的像素数。 */
  top: string
}>()
onClickOutside(menu, () => (context.value = undefined), { ignore: [actionButton] })
/** 记录目标标签并确定菜单显示位置。 */
function show(event: MouseEvent, tab: Tab) {
  context.value = {
    tab,
    left: `${Math.min(event.clientX, innerWidth - 146)}px`,
    top: `${Math.max(0, Math.min(event.clientY, innerHeight - 170))}px`,
  }
}
watch(
  [() => props.active, () => props.tabs, overflow],
  () => {
    context.value = undefined
    void nextTick(() =>
      list.value
        ?.querySelector('[aria-current]')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
    )
  },
  { immediate: true },
)
</script>
<template>
  <div
    class="bar"
    @keydown.esc="context = undefined"
  >
    <button
      v-if="overflow"
      ref="scrollLeftButton"
      type="button"
      class="tool"
      aria-label="向左滚动"
      @click="scroll(-1)"
    >
      «
    </button>
    <div
      ref="list"
      class="viewport"
      @wheel="wheel"
    >
      <div
        ref="strip"
        class="jsj-strip"
      >
        <TransitionGroup name="slide">
          <div
            v-for="tab in tabs"
            :key="tab.key"
            class="jsj-tab"
            :aria-current="tab.key === active ? 'page' : undefined"
            @contextmenu.prevent="show($event, tab)"
            @auxclick.middle.prevent="emit('close', tab)"
          >
            <button
              type="button"
              class="label"
              @click="emit('select', tab.key)"
            >
              <span
                v-if="tab.icon || $slots.icon"
                class="glyph"
              >
                <slot
                  name="icon"
                  :item="tab"
                >
                  <MenuIcon
                    v-if="tab.icon"
                    :name="tab.icon"
                  />
                </slot>
              </span>
              {{ tab.title }}
            </button>
            <button
              v-if="tabs.length > 1"
              type="button"
              class="extra"
              :class="{ 'jsj-close': !tab.fixed }"
              :aria-label="(tab.fixed ? '取消固定' : '关闭') + tab.title"
              @click="tab.fixed ? emit('pin', tab) : emit('close', tab)"
            >
              <svg
                v-if="tab.fixed"
                viewBox="0 0 24 24"
              >
                <path d="M7 3h10l-1 9 3 3H5l3-3-1-9ZM12 15v7" />
              </svg>
              <svg
                v-else
                viewBox="0 0 24 24"
              >
                <path d="m6 6 12 12M6 18 18 6" />
              </svg>
            </button>
          </div>
        </TransitionGroup>
      </div>
    </div>
    <button
      v-if="overflow"
      type="button"
      class="tool"
      aria-label="向右滚动"
      @click="scroll(1)"
    >
      »
    </button>
    <button
      ref="actionButton"
      class="tool"
      type="button"
      title="标签操作"
      aria-label="标签操作"
      :aria-expanded="!!context"
      @click="actions"
    >
      <svg viewBox="0 0 24 24">
        <rect
          v-for="(x, i) in [3, 14, 3, 14]"
          :key="i"
          :x="x"
          :y="i < 2 ? 3 : 14"
          width="7"
          height="7"
          rx="1"
        />
      </svg>
    </button>
    <button
      class="tool rotate"
      type="button"
      title="刷新页面"
      aria-label="刷新当前页"
      @click="current && emit('refresh', current)"
    >
      <svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7" /></svg>
    </button>
    <button
      class="tool"
      type="button"
      :title="maximized ? '还原' : '内容最大化'"
      :aria-label="maximized ? '还原' : '内容最大化'"
      @click="maximized = !maximized"
    >
      <svg viewBox="0 0 24 24">
        <path
          :d="
            maximized
              ? 'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6'
              : 'M9 3H3v6m12-6h6v6M9 21H3v-6m12 6h6v-6'
          "
        />
      </svg>
    </button>
    <Transition name="pop">
      <div
        v-if="context"
        ref="menu"
        class="jsj-context"
        :style="{ left: context.left, top: context.top }"
        @click="context = undefined"
      >
        <button
          type="button"
          @click="emit('refresh', context.tab)"
        >
          刷新页面
        </button>
        <button
          type="button"
          @click="emit('pin', context.tab)"
        >
          {{ context.tab.fixed ? '取消固定' : '固定标签' }}
        </button>
        <button
          type="button"
          :disabled="context.tab.fixed || tabs.length === 1"
          @click="emit('close', context.tab)"
        >
          关闭标签
        </button>
        <button
          type="button"
          @click="emit('others', context.tab)"
        >
          关闭其他标签
        </button>
      </div>
    </Transition>
  </div>
</template>
<style scoped>
.bar,
.jsj-strip,
.jsj-tab,
.label,
.tool,
.extra,
.glyph {
  display: flex;
  align-items: center;
}
.bar {
  --tab-radius: var(--_jsj-tabs-radius, 7px);
  --tab-time: calc(var(--_jsj-transition-duration, 240ms) * 0.625);
}
.bar,
.viewport,
.jsj-strip {
  height: 100%;
  min-width: 0;
}
.viewport {
  overflow: auto hidden;
  flex: 1;
  scrollbar-width: none;
}
.viewport::-webkit-scrollbar {
  display: none;
}
.jsj-strip {
  width: max-content;
  align-items: flex-end;
  padding: var(--jsj-tab-inset, 4px) 10px 0;
}
.jsj-tab + .jsj-tab {
  margin-inline-start: var(--_jsj-tabs-gap, 2px);
}
button {
  font: inherit;
  color: inherit;
  border: 0;
  background: transparent;
  cursor: pointer;
  padding: 0;
  transition:
    color var(--tab-time, 150ms),
    background-color var(--tab-time, 150ms);
}
svg {
  width: 16px;
  height: 16px;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
  fill: none;
}
.jsj-tab {
  position: relative;
  isolation: isolate;
  white-space: nowrap;
  font-size: var(--jsj-tab-font-size, var(--_jsj-tab-size, 14px));
  height: 100%;
  border-radius: var(--tab-radius) var(--tab-radius) 0 0;
  transition:
    color var(--tab-time),
    background-color var(--tab-time);
}
.jsj-tab::before,
.jsj-tab::after {
  content: '';
  position: absolute;
  bottom: 0;
  width: var(--tab-radius);
  height: var(--tab-radius);
  pointer-events: none;
  opacity: 0;
  transition: opacity var(--tab-time);
}
.jsj-tab::before {
  right: 100%;
  background: radial-gradient(
    circle at top left,
    transparent calc(var(--tab-radius) - 0.5px),
    var(--ink) var(--tab-radius)
  );
}
.jsj-tab::after {
  left: 100%;
  background: radial-gradient(
    circle at top right,
    transparent calc(var(--tab-radius) - 0.5px),
    var(--ink) var(--tab-radius)
  );
}
.jsj-tab[aria-current] {
  --ink: var(--_jsj-tabs-active-background, rgb(var(--color-primary) / 0.12));
  color: var(--_jsj-tabs-active-color, rgb(var(--color-primary)));
  background: var(--ink);
  z-index: 1;
}
.jsj-tab[aria-current]::before,
.jsj-tab[aria-current]::after {
  opacity: 1;
}
.label {
  position: relative;
  padding: 0 9px 0 15px;
  height: 100%;
  border-radius: 6px;
}
.label:only-child {
  padding-right: var(--jsj-single-tab-end, 22px);
}
.label::before {
  content: '';
  width: 1px;
  height: 16px;
  background: var(--line);
  position: absolute;
  left: -1px;
  opacity: 0;
  transition: opacity var(--tab-time);
}
.jsj-tab:not(:hover):not([aria-current]) + .jsj-tab:not(:hover):not([aria-current]) .label::before {
  opacity: 1;
}
.jsj-tab:not([aria-current]):hover {
  background: var(--_jsj-tabs-hover-background, rgb(var(--color-hover)));
  color: var(--_jsj-tabs-hover-color, inherit);
  border-radius: var(--tab-radius);
  box-shadow: inset 0 -2px var(--surface);
}
@supports (width: min(1px, 2px)) {
  .jsj-tab:not([aria-current]):hover {
    border-radius: min(var(--tab-radius), 6px);
  }
}
[data-tab-style='card'] .jsj-strip {
  padding: 4px 10px;
}
[data-tab-style='card'] .jsj-tab {
  border-radius: var(--tab-radius);
  box-shadow: none;
}
[data-tab-style='card'] .jsj-tab:not([aria-current]):not(:hover) {
  box-shadow: inset 0 0 0 1px var(--line);
}
[data-tab-style='line'] .jsj-strip {
  padding: 0 10px;
}
[data-tab-style='line'] .jsj-tab {
  border-radius: 0;
}
[data-tab-style='line'] .jsj-tab[aria-current] {
  box-shadow: inset 0 -2px currentColor;
}
[data-tab-style='line'] .jsj-tab::before,
[data-tab-style='line'] .jsj-tab::after,
[data-tab-style='card'] .jsj-tab::before,
[data-tab-style='card'] .jsj-tab::after,
[data-tab-style='card'] .label::before,
[data-tab-icons='false'] .glyph,
[data-tab-close='never'] .jsj-close {
  display: none;
}
[data-tab-close='never'] .label {
  padding-right: 15px;
}
@media (hover: hover) {
  [data-tab-close='hover'] .jsj-tab:not(:hover):not(:focus-within) .jsj-close {
    opacity: 0;
  }
}
.glyph {
  margin-inline-end: 5px;
}
.glyph,
.glyph :deep(svg) {
  width: 16px;
  height: 16px;
}
.extra {
  justify-content: center;
  border-radius: 50%;
  width: 16px;
  height: 16px;
  margin-right: 9px;
  color: rgb(var(--color-foreground) / 0.75);
}
.extra svg {
  width: 13px;
  height: 13px;
}
.extra:hover {
  background: var(--line);
}
.tool {
  flex-shrink: 0;
  height: 100%;
  width: 33px;
  justify-content: center;
  border-left: 1px solid var(--line);
  color: rgb(var(--color-secondary));
  font-size: 18px;
}
.tool:first-child {
  border-right: 1px solid var(--line);
  border-left: none;
}
.tool:hover,
.jsj-context button:hover {
  color: inherit;
  background: var(--_jsj-tabs-hover-background, rgb(var(--color-hover)));
}
.jsj-context {
  position: fixed;
  display: grid;
  background: var(--surface);
  box-shadow: 0 4px 16px #0c19351c;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: 8px;
  width: 144px;
  z-index: 10;
}
.jsj-context button {
  padding: 7px 9px;
  text-align: left;
  border-radius: 5px;
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
@media (prefers-reduced-motion: no-preference) {
  .jsj-tab:hover .glyph {
    animation: shrink calc(var(--tab-time) * 2) ease-in-out;
  }
  @keyframes shrink {
    50% {
      transform: scale(0.78);
    }
  }
  .rotate svg {
    transition: transform calc(var(--tab-time) * 2);
  }
  .rotate:hover svg {
    transform: rotate(90deg);
  }
  .slide-enter-active,
  .slide-leave-active,
  .slide-move,
  .pop-enter-active,
  .pop-leave-active {
    transition:
      opacity var(--tab-time, 160ms) ease,
      transform calc(var(--tab-time, 150ms) * 1.2) ease;
  }
  .slide-enter-from,
  .slide-leave-to {
    opacity: 0;
    transform: translateX(-10px);
  }
  .pop-enter-from,
  .pop-leave-to {
    opacity: 0;
    transform: translateY(-4px);
  }
}
</style>
