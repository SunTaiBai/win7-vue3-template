<script setup lang="ts">
import { onClickOutside } from '@vueuse/core'
import { computed, ref } from 'vue'

import AppIcon from '@/components/icons/AppIcon.vue'
import { readTextFile } from '@/core/utils/readTextFile'

import { useDockLayout } from '../workspace/controller'

const props = defineProps<{ centerId?: string; fullscreen: boolean }>()
defineEmits<{ fullscreen: [] }>()
const dock = useDockLayout()
const { state, locked, past, future, plans } = dock
const screens = computed(dock.getWindows)
const centerName = computed(() => {
  const id = props.centerId ?? ''
  const tab = dock.selected(id)[0]
  return tab ? dock.title(tab) : (dock.panels.value.get(id)?.title ?? id)
})
const modeHint = computed(() =>
  state.value.fixed
    ? `当前为固定中心，点击解除对「${centerName.value}」的保护`
    : `当前为自由布局，点击将「${centerName.value}」固定在主工作台，防止关闭或移走`,
)
function switchMode() {
  const fixed = !state.value.fixed
  dock.setFixed(fixed)
  if (state.value.fixed !== fixed) {
    dock.notify('无法固定中心，请检查中心组件是否已注册')
    return
  }
  dock.notify(fixed ? `已固定「${centerName.value}」，仍可调整分区大小` : '已切换到自由布局')
}
const menu = ref(''),
  root = ref<HTMLElement>(),
  file = ref<HTMLInputElement>()
const name = ref('')
onClickOutside(root, () => (menu.value = ''))
function toggle(key: string) {
  menu.value = menu.value === key ? '' : key
}
function dismiss(_result: unknown) {
  menu.value = ''
}
function download() {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([dock.getLayoutJSON(true)], { type: 'application/json' }),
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
    await dock.loadLayout(await readTextFile(f))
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
      <button @click.stop="toggle('plans')">
        布局方案
        <AppIcon name="ion:chevron-down-outline" />
      </button>
      <button
        v-if="dock.popouts.limit.value || screens.length"
        :aria-expanded="menu === 'windows'"
        title="管理副屏"
        @click.stop="toggle('windows')"
      >
        <AppIcon name="ion:albums-outline" />
        <span>副屏</span>
      </button>
      <button
        v-if="dock.storageEnabled.value"
        title="保存布局"
        :disabled="!dock.ready.value"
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
        :title="modeHint"
        :aria-label="modeHint"
        :aria-pressed="state.fixed"
        :class="{ chosen: state.fixed }"
        @click="switchMode"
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
      v-if="menu === 'windows'"
      class="dk-menu dk-screens"
    >
      <small>已打开 {{ dock.popouts.targets.size }} / {{ dock.popouts.limit.value }} 个副屏</small>
      <div
        v-for="(screen, i) in screens"
        :key="screen.id"
        class="dk-line"
      >
        <button
          :disabled="!dock.canOpenWindow(screen.id)"
          @click="dismiss(dock.openWindow(screen.id))"
        >
          {{ screen.open ? '定位' : '打开' }}{{ screen.title || '副屏 ' + (i + 1) }}
        </button>
        <button
          :disabled="locked"
          @click="dismiss(dock.recallWindow(screen.id))"
        >
          收回
        </button>
      </div>
      <button
        :disabled="!dock.canOpenWindow()"
        @click="dismiss(dock.openWindow())"
      >
        新建空白副屏
      </button>
    </div>
    <div
      v-if="menu === 'plans'"
      class="dk-menu dk-plans"
    >
      <form
        v-if="dock.storageEnabled.value"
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
