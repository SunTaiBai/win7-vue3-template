<script setup lang="ts">
import { onClickOutside } from '@vueuse/core'
import { computed, ref } from 'vue'

import AppIcon from '@/components/icons/AppIcon.vue'

import { useDockLayout } from './controller'

defineProps<{ centerId?: string; fullscreen: boolean }>()
defineEmits<{ fullscreen: [] }>()
const dock = useDockLayout()
const { panels, state, locked, past, future, plans } = dock
const menu = ref(''),
  root = ref<HTMLElement>(),
  file = ref<HTMLInputElement>()
const query = ref(''),
  name = ref('')
const filtered = computed(() => {
  const groups = new Map<string, typeof panels.value>()
  const items = [...panels.value.values()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  for (const p of items) {
    const key = p.group ?? '组件'
    if (!(p.title + p.id + key).toLowerCase().includes(query.value.trim().toLowerCase())) continue
    if (!groups.has(key)) groups.set(key, new Map())
    groups.get(key)?.set(p.id, p)
  }
  return [...groups].map(([group, list]) => ({ group, list: [...list.values()] }))
})
onClickOutside(root, () => (menu.value = ''))
function toggle(key: string) {
  menu.value = menu.value === key ? '' : key
  query.value = ''
}
function dismiss(_result: unknown) {
  menu.value = ''
}
function download() {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(dock.getLayout(), null, 2)], { type: 'application/json' }),
  )
  link.download = '工作台布局.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
async function upload() {
  const f = file.value?.files?.[0]
  if (!f || !file.value) return
  file.value.value = ''
  try {
    await dock.loadLayout(await f.text())
  } catch {
    dock.notify('文件读取失败')
  }
}
function save() {
  if (!name.value.trim()) return
  void dock.saveLayout(name.value)
  name.value = menu.value = ''
}
</script>
<template>
  <div
    ref="root"
    class="dk-header"
    @keydown.esc="menu = ''"
  >
    <slot name="brand" />
    <div
      class="dk-tools"
      @click="menu = ''"
    >
      <button
        class="dk-primary"
        :disabled="locked"
        @click.stop="toggle('add')"
      >
        <AppIcon name="ion:add-outline" />
        添加组件
      </button>
      <button @click.stop="toggle('plans')">
        布局方案
        <AppIcon name="ion:chevron-down-outline" />
      </button>
      <button
        title="保存布局"
        @click="dock.saveLayout('')"
      >
        <AppIcon name="ion:save-outline" />
        <span>保存</span>
      </button>
      <button
        title="撤销"
        :disabled="locked || !past.length"
        @click="dock.undo"
      >
        <AppIcon name="ion:arrow-undo-outline" />
        <span>撤销</span>
      </button>
      <button
        title="重做"
        :disabled="locked || !future.length"
        @click="dock.redo"
      >
        <AppIcon name="ion:arrow-redo-outline" />
        <span>重做</span>
      </button>
      <button
        title="均分布局"
        :disabled="locked"
        @click="dock.equalize()"
      >
        <AppIcon name="ion:albums-outline" />
        <span>均分布局</span>
      </button>
      <div class="dk-space" />
      <button
        v-if="centerId"
        :disabled="locked"
        title="切换中心区域模式"
        @click="dock.setFixed(!state.fixed)"
      >
        {{ state.fixed ? '固定中心' : '自由布局' }}
        <AppIcon name="ion:swap-horizontal-outline" />
      </button>
      <button
        class="dk-plain"
        :title="state.locked ? '解锁布局（运行中）' : '锁定布局（编辑中）'"
        :class="{ chosen: state.locked }"
        @click="dock.toggleLock"
      >
        <AppIcon :name="state.locked ? 'ion:lock-closed-outline' : 'ion:lock-open-outline'" />
      </button>
      <button
        class="dk-plain"
        :title="fullscreen ? '退出全屏' : '全屏'"
        @click="$emit('fullscreen')"
      >
        <AppIcon :name="fullscreen ? 'ion:contract-outline' : 'ion:expand-outline'" />
      </button>
      <slot name="tools" />
    </div>
    <div
      v-if="menu === 'add'"
      class="dk-menu dk-add"
    >
      <input
        v-model="query"
        placeholder="搜索组件"
        aria-label="搜索组件"
      />
      <template
        v-for="g in filtered"
        :key="g.group"
      >
        <small>{{ g.group }}</small>
        <button
          v-for="p in g.list"
          :key="p.id"
          @click="dismiss(dock.open(p.id))"
        >
          <AppIcon :name="p.icon ?? 'ion:cube-outline'" />
          {{ p.title }}
          <small v-if="p.multiple">多实例</small>
        </button>
      </template>
      <small v-if="!filtered.length">无可用组件</small>
    </div>
    <div
      v-if="menu === 'plans'"
      class="dk-menu dk-plans"
    >
      <form
        class="dk-line"
        @submit.prevent="save"
      >
        <input
          v-model="name"
          maxlength="40"
          placeholder="方案名称"
          aria-label="方案名称"
        />
        <button :disabled="!name.trim()">另存为</button>
      </form>
      <div
        v-for="p in plans"
        :key="p.name"
        class="dk-line"
      >
        <button
          :disabled="locked"
          @click="dismiss(dock.loadLayout(p.layout))"
        >
          {{ p.name }}
        </button>
        <button
          title="删除方案"
          @click="dock.removePlan(p.name)"
        >
          <AppIcon name="ion:close-outline" />
        </button>
      </div>
      <button
        :disabled="locked"
        @click="dismiss(dock.resetLayout())"
      >
        恢复默认布局
      </button>
      <button @click="dismiss(download())">导出 JSON</button>
      <button
        :disabled="locked"
        @click="dismiss(file?.click())"
      >
        导入 JSON
      </button>
    </div>
    <input
      ref="file"
      type="file"
      hidden
      accept=".json"
      @change="upload"
    />
  </div>
</template>
