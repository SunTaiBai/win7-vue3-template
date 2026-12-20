<script setup lang="ts">
import { onClickOutside, useResizeObserver } from '@vueuse/core'
import { computed, nextTick, ref, watch } from 'vue'

import MenuIcon from './MenuIcon.vue'

import type { Tab } from './useTabs'
const props = defineProps<{ tabs: Tab[]; active: string }>()
const emit = defineEmits<{
  select: [key: string]
  close: [tab: Tab]
  others: [tab: Tab]
  refresh: [tab: Tab]
  pin: [tab: Tab]
}>()
const maximized = defineModel<boolean>('maximized')
const current = computed(() => props.tabs.find((t) => t.key === props.active))
const overflow = ref(false)
const scrollLeftButton = ref<HTMLButtonElement>()
const strip = ref<HTMLElement>()
function measure() {
  const viewport = list.value
  if (viewport && strip.value)
    overflow.value =
      strip.value.offsetWidth >
      viewport.clientWidth + 2 * (scrollLeftButton.value?.offsetWidth ?? 0)
}

function wheel(e: WheelEvent) {
  if (overflow.value && e.deltaY && !e.shiftKey && !e.ctrlKey) {
    e.preventDefault()
    list.value?.scrollBy({ left: e.deltaY })
  }
}
function scroll(direction: number) {
  list.value?.scrollBy({
    left: direction * 180,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  })
}
function actions(e: MouseEvent) {
  if (!current.value) return
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  context.value = context.value
    ? undefined
    : { tab: current.value, left: `${Math.max(0, rect.right - 152)}px`, top: `${rect.bottom}px` }
}
const menu = ref<HTMLElement>(),
  list = ref<HTMLElement>()
useResizeObserver([list, strip], measure)
const context = ref<{ tab: Tab; left: string; top: string }>()
onClickOutside(menu, () => {
  context.value = undefined
})
function show(event: MouseEvent, tab: Tab) {
  context.value = {
    tab,
    left: `${Math.min(event.clientX, innerWidth - 146)}px`,
    top: `${Math.max(0, Math.min(event.clientY, innerHeight - 170))}px`,
  }
}
watch(
  () => [props.active, props.tabs.length, overflow.value],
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
  gap: 2px;
}
button {
  font: inherit;
  color: inherit;
  border: 0;
  background: transparent;
  cursor: pointer;
  padding: 0;
  transition:
    color 0.15s,
    background-color 0.15s;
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
  font-size: 14px;
  height: 100%;
  border-radius: 7px 7px 0 0;
  transition:
    color 0.15s,
    background-color 0.15s;
}
.jsj-tab::before,
.jsj-tab::after {
  content: '';
  position: absolute;
  bottom: 0;
  width: 7px;
  height: 7px;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.15s;
}
.jsj-tab::before {
  right: 100%;
  background: radial-gradient(circle at top left, transparent 6.5px, var(--ink) 7px);
}
.jsj-tab::after {
  left: 100%;
  background: radial-gradient(circle at top right, transparent 6.5px, var(--ink) 7px);
}
.jsj-tab[aria-current] {
  --ink: var(--jsj-active, rgb(var(--color-primary) / 0.12));
  color: var(--jsj-active-text, rgb(var(--color-primary)));
  background: var(--ink);
  z-index: 1;
}
.jsj-tab[aria-current]::before,
.jsj-tab[aria-current]::after {
  opacity: 1;
}
.label {
  position: relative;
  gap: 5px;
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
  transition: opacity 0.15s;
}
.jsj-tab:not(:hover, [aria-current]) + .jsj-tab:not(:hover, [aria-current]) .label::before {
  opacity: 1;
}
.jsj-tab:not([aria-current]):hover {
  background: var(--jsj-hover, rgb(var(--color-hover)));
  border-radius: 6px;
  box-shadow: inset 0 -2px var(--surface);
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
  background: var(--jsj-hover, rgb(var(--color-hover)));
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
    animation: shrink 0.3s ease-in-out;
  }
  @keyframes shrink {
    50% {
      transform: scale(0.78);
    }
  }
  .rotate svg {
    transition: transform 0.3s;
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
      opacity 0.16s ease,
      transform 0.18s ease;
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
