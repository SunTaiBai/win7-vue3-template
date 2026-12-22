<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

import { locate } from '../layout/tree'
import { useDockLayout } from '../workspace/controller'

import type { Edge } from '../types'

const dock = useDockLayout()
const { state, allowed } = dock
const el = ref<HTMLElement>()
const target = ref(''),
  point = ref({ x: 0, y: 0 })
const info = computed(() => locate(state.value, target.value))
const remote = computed(() => info.value.frame && dock.popouts.targets.has(info.value.frame.id))
const host = computed(() => dock.owner(info.value.frame))
const grouped = computed(() => {
  const { node } = info.value
  return node && 'tabs' in node && node.tabs.length > 1
})
const wholeWindow = computed(() => remote.value && info.value.node === info.value.frame?.tree)
const sides: Record<Edge, string> = { left: '左', right: '右', top: '上', bottom: '下' }
function show(e: MouseEvent, id: string) {
  target.value = id
  const parent = el.value?.parentElement
  if (!parent) return
  const rect = parent.getBoundingClientRect()
  void nextTick(() => {
    if (!el.value) return
    point.value = {
      x: Math.max(0, Math.min(e.clientX - rect.left, rect.width - el.value.offsetWidth - 4)),
      y: Math.max(0, Math.min(e.clientY - rect.top, rect.height - el.value.offsetHeight - 4)),
    }
    el.value.focus()
  })
}
function change(value: 'pinned' | 'top' | 'channel', name?: string) {
  dock.edit((s) => {
    const { tab, frame } = locate(s, target.value)
    if (value === 'pinned' && tab) tab.pinned = !tab.pinned
    if (value === 'top' && frame) frame.top = !frame.top
    if (value === 'channel' && tab) tab.channel = name
  })
}
defineExpose({ show, hide: () => (target.value = '') })
</script>
<template>
  <div
    v-show="target"
    ref="el"
    class="dk-menu dk-context"
    tabindex="-1"
    :style="{ left: point.x + 'px', top: point.y + 'px' }"
    @click="target = ''"
    @keydown.esc="target = ''"
    @focusout="!el?.contains($event.relatedTarget as Node) && (target = '')"
  >
    <template v-if="info.tab">
      <button @click="dock.refresh(target)">刷新组件</button>
      <button
        v-if="host"
        :disabled="!allowed(target, 'move')"
        @click="dock.dock(target, 'right')"
      >
        移回主工作台
      </button>
      <button
        v-if="info.node && grouped && !wholeWindow"
        :disabled="!allowed(info.node.id, 'float') || !dock.canOpenWindow()"
        @click="dock.popout(info.node.id)"
      >
        整组在独立窗口打开
      </button>
      <button
        v-if="!wholeWindow || grouped"
        :disabled="!allowed(target, 'float') || !dock.canOpenWindow()"
        @click="dock.popout(target)"
      >
        在独立窗口打开
      </button>
      <button
        :disabled="state.locked"
        @click="change('pinned')"
      >
        {{ info.tab.pinned ? '解除固定' : '固定组件' }}
      </button>
      <div class="dk-line">
        联动组
        <button
          v-for="name in ['A', 'B', 'C', 'D']"
          :key="name"
          :class="{ chosen: (info.tab.channel ?? 'A') === name }"
          :disabled="state.locked"
          @click="change('channel', name)"
        >
          {{ name }}
        </button>
      </div>
    </template>
    <button
      v-if="info.frame && !info.tab && !remote"
      :disabled="!allowed(target, 'float') || !dock.canOpenWindow()"
      @click="dock.popout(target)"
    >
      组合在独立窗口打开
    </button>
    <button
      v-if="info.frame && !remote"
      :disabled="state.locked"
      @click="change('top')"
    >
      {{ info.frame.top ? '取消置顶' : '窗口置顶' }}
    </button>
    <button
      v-if="info.frame && !remote"
      :disabled="!allowed(target, 'move')"
      @click="dock.restore(target)"
    >
      重新停靠
    </button>
    <button
      v-if="info.tab && (!info.frame || grouped || info.frame.tree !== info.node || remote)"
      :disabled="!allowed(target, 'float')"
      @click="dock.float(target)"
    >
      {{ remote ? '窗口内悬浮' : '独立悬浮' }}
    </button>
    <button
      v-if="info.node && grouped"
      :disabled="!allowed(info.node.id, 'float')"
      @click="dock.float(info.node.id)"
    >
      整组悬浮
    </button>
    <button
      :disabled="!allowed(target, 'maximize')"
      @click="dock.maximize(target)"
    >
      {{ dock.max.value ? '还原' : '最大化' }}
    </button>
    <button
      :disabled="!allowed(target, 'move')"
      @click="dock.park(target, 'bottom-bar')"
    >
      最小化
    </button>
    <div class="dk-line">
      {{ host ? '窗口内停靠' : '整体停靠' }}
      <button
        v-for="(text, side) in sides"
        :key="side"
        :disabled="!allowed(target, 'move')"
        @click="dock.dock(target, side, host || undefined)"
      >
        {{ text }}
      </button>
    </div>
    <div
      v-if="info.tab && grouped"
      class="dk-line"
    >
      拆分标签
      <button
        v-for="(text, side) in sides"
        :key="side"
        :disabled="!allowed(target, 'move')"
        @click="dock.dock(target, side, info.node?.id)"
      >
        {{ text }}
      </button>
    </div>
    <div class="dk-line">
      自动隐藏
      <button
        v-for="(text, side) in sides"
        :key="side"
        :disabled="!allowed(target, 'move')"
        @click="dock.park(target, side)"
      >
        {{ text }}
      </button>
    </div>
    <button
      v-if="info.tab"
      :disabled="state.locked"
      @click="dock.close(target, true)"
    >
      关闭组内其他标签
    </button>
    <button
      :disabled="!allowed(target, 'close')"
      @click="dock.close(target)"
    >
      关闭
    </button>
  </div>
</template>
