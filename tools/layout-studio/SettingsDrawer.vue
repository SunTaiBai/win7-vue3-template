<script setup lang="ts">
import { useWindowSize } from '@vueuse/core'
import { computed, ref, shallowRef, watch } from 'vue'
import { RouterLink } from 'vue-router'

import { NDrawer, NSwitch } from 'naive-ui'

import ConfigFields from './ConfigFields.vue'
import { presetConfig, readImport, readValue, updateValue } from './editor'
import { areas, bgFields, fields } from './panels'
import SizePreview from './SizePreview.vue'
import { usePicker } from './usePicker'

import type { Layer, LayoutConfig } from '@/layouts/types'
const props = defineProps<{ target?: HTMLElement; saved: boolean; base: LayoutConfig }>()
const emit = defineEmits<{ clear: [] }>()
const show = defineModel<boolean>('show', { required: true })
const config = defineModel<LayoutConfig>('config', { required: true })
const preset = defineModel<string>('preset', { required: true })
const { width } = useWindowSize()
const drawerWidth = ref(400)
const tabs = ['布局', '导航', '标题', '背景', '高级']
const tab = ref('布局')
const body = ref<HTMLElement>()
const section = ref('菜单项'),
  region = ref('顶部导航'),
  state = ref(''),
  index = ref(0)
const notice = ref(''),
  preview = ref(false)
const modes = { sidebar: '侧边栏', horizontal: '顶部导航', mixed: '混合导航' }
const switches = {
  header: '顶部导航',
  sidebar: '侧边栏',
  tabbar: '标签页',
  breadcrumb: '面包屑',
  footer: '页脚',
}
const ranges = [
  ['顶部高度', 'header.height', 40, 140],
  ['侧栏宽度', 'sidebar.width', 144, 420],
  ['折叠宽度', 'sidebar.collapsedWidth', 48, 120],
  ['标签高度', 'tabbar.height', 30, 72],
  ['内容边距', 'content.padding', 0, 64],
] as const
const states = { '': '普通', hover: '悬浮', active: '选中', disabled: '禁用' }
const presets: Record<string, LayoutConfig> = { 默认后台: {} }
const names: Record<string, string> = {
  industrial: '工业布局',
  horizontal: '顶部导航',
  mixed: '混合导航',
  screen: '全屏内容',
}
const modules = import.meta.glob<Record<string, LayoutConfig>>('../../src/layout-presets/*.ts', {
  eager: true,
})
for (const module of Object.values(modules)) {
  for (const [name, value] of Object.entries(module)) presets[names[name] ?? name] = value
}
type Draft = { name: string; value: LayoutConfig }
const past = shallowRef<Draft[]>([]),
  future = shallowRef<Draft[]>([])
function snapshot() {
  return { name: preset.value, value: config.value }
}
function apply(draft: Draft) {
  preset.value = draft.name
  config.value = draft.value
  notice.value = ''
}
function edit(value: LayoutConfig, name = preset.value) {
  past.value = [...past.value.slice(-29), snapshot()]
  future.value = []
  apply({ name, value })
}
function history(undo: boolean) {
  const [from, to] = undo ? [past, future] : [future, past]
  const draft = from.value.at(-1)
  if (!draft) return
  to.value = [...to.value, snapshot()]
  from.value = from.value.slice(0, -1)
  apply(draft)
}
function reset(name = preset.value) {
  edit(presetConfig(presets[name] ?? {}, props.base), name)
}
function clear() {
  past.value = []
  future.value = []
  emit('clear')
  notice.value = '已清除本地配置'
}
const get = (key: string) => readValue(config.value, key)
function set(key: string, value: unknown) {
  edit(updateValue(config.value, key, value))
}
const navBase = computed(() => areas[section.value] ?? 'menu.item')
const bgKey = computed(() =>
  [areas[region.value], region.value === '菜单项' ? state.value : '', 'background']
    .filter(Boolean)
    .join('.'),
)
const layers = computed<Layer[]>(() => {
  const value = get(bgKey.value) as Layer | Layer[] | undefined
  return Array.isArray(value) ? value : value ? [value] : []
})
const bgPath = computed(
  () => bgKey.value + (Array.isArray(get(bgKey.value)) ? `.${index.value}` : ''),
)
function layer(add: boolean) {
  const list = [...layers.value]
  if (add) list.push({})
  else list.splice(index.value, 1)
  index.value = Math.max(0, list.length - 1)
  set(bgKey.value, list.length ? list : undefined)
}
watch(bgKey, () => {
  index.value = 0
})
watch(layers, (v) => {
  if (index.value >= v.length) index.value = 0
})
watch(tab, () => body.value?.scrollTo(0, 0))
const { picking, finish } = usePicker(
  () => props.target,
  (area) => {
    if (area) {
      region.value = area
      if (area === '菜单项') section.value = area
      tab.value = area === '系统标题' ? '标题' : area === '菜单项' ? '导航' : '背景'
    }
    show.value = true
  },
)
function pick() {
  show.value = false
  picking.value = true
}
watch(show, (v) => {
  if (v && picking.value) finish()
})
function background(target: string) {
  region.value = target
  tab.value = '背景'
}
async function upload(event: Event, kind: string) {
  const input = event.target as HTMLInputElement,
    file = input.files?.[0]
  if (!file) return
  input.value = ''
  try {
    if (kind === 'json') {
      edit(readImport(await file.text()))
      notice.value = '配置已导入'
      return
    }
    const key = kind === 'logo' ? 'brand.logo' : `${bgPath.value}.image`
    const reader = new FileReader()
    reader.onload = () => set(key, reader.result)
    reader.onerror = () => {
      notice.value = '图片读取失败'
    }
    reader.readAsDataURL(file)
  } catch {
    notice.value = '无法导入，请检查配置文件'
  }
}
const json = computed(() => JSON.stringify(config.value, null, 2))
const code = computed(
  () =>
    `import type { LayoutConfig } from '@/layouts'\n\nexport const layoutConfig = ${json.value} satisfies LayoutConfig\n`,
)
function download(ts: boolean) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ts ? code.value : json.value], { type: 'text/plain' }))
  a.download = `layout.config.${ts ? 'ts' : 'json'}`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
async function copy() {
  try {
    await navigator.clipboard.writeText(code.value)
    notice.value = '配置已复制'
  } catch {
    tab.value = '高级'
    notice.value = '请手动复制下方代码'
  }
}
</script>
<template>
  <NDrawer
    v-model:show="show"
    placement="right"
    :width="Math.min(width, drawerWidth)"
    :min-width="Math.min(width, 340)"
    :max-width="Math.min(width, 720)"
    :show-mask="false"
    :trap-focus="false"
    :block-scroll="false"
    :mask-closable="false"
    resizable
    @update:width="drawerWidth = $event"
  >
    <div class="prefs">
      <header>
        <h2>偏好设置</h2>
        <button
          class="icon"
          title="撤销"
          aria-label="撤销"
          :disabled="!past.length"
          @click="history(true)"
        >
          ↶
        </button>
        <button
          class="icon"
          title="重做"
          aria-label="重做"
          :disabled="!future.length"
          @click="history(false)"
        >
          ↷
        </button>
        <button @click="reset()">重置</button>
        <button
          class="icon"
          aria-label="关闭偏好设置"
          @click="show = false"
        >
          ×
        </button>
      </header>
      <nav>
        <button
          v-for="name in tabs"
          :key="name"
          :aria-pressed="tab === name"
          @click="tab = name"
        >
          {{ name }}
        </button>
      </nav>
      <div
        ref="body"
        class="scroll"
      >
        <button
          class="pick"
          @click="pick"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 20 20"
            stroke="currentColor"
            fill="none"
            stroke-width="1.6"
          >
            <path d="M7 3H3v4m10-4h4v4M3 13v4h4M8 8l10 4-4 1.5L12 18Z" />
          </svg>
          从页面选取配置区域
        </button>
        <template v-if="tab === '布局'">
          <h3>布局模式</h3>
          <div class="modes">
            <button
              v-for="(label, key) in modes"
              :key="key"
              :aria-pressed="config.mode === key"
              @click="set('mode', key)"
            >
              <span :class="key">
                <i />
                <i />
                <i />
              </span>
              {{ label }}
            </button>
          </div>
          <label class="pref-field">
            布局预设
            <select
              :value="preset"
              @change="reset(($event.target as HTMLSelectElement).value)"
            >
              <option
                v-for="(_, name) in presets"
                :key="name"
              >
                {{ name }}
              </option>
            </select>
          </label>
          <h3>显示区域</h3>
          <div
            v-for="(label, key) in switches"
            :key="key"
            class="pref-field"
          >
            {{ label }}
            <NSwitch
              :aria-label="label"
              :value="Boolean(get(key + '.enabled') ?? key !== 'footer')"
              @update:value="set(key + '.enabled', $event)"
            />
          </div>
          <div class="pref-field">
            页面缓存
            <NSwitch
              aria-label="页面缓存"
              :value="!!config.content?.keepAlive"
              @update:value="set('content.keepAlive', $event)"
            />
          </div>
          <h3>尺寸与间距</h3>
          <div
            v-for="[label, key, min, max] in ranges"
            :key="key"
            class="range"
          >
            <span>{{ label }}</span>
            <input
              :aria-label="label + '滑块'"
              type="range"
              :min="min"
              :max="max"
              :value="get(key)"
              @input="set(key, Number(($event.target as HTMLInputElement).value))"
            />
            <input
              type="number"
              :aria-label="label"
              :min="min"
              :max="max"
              :value="get(key)"
              @change="
                set(
                  key,
                  Math.max(min, Math.min(max, Number(($event.target as HTMLInputElement).value))),
                )
              "
            />
          </div>
        </template>
        <template v-else-if="tab === '导航'">
          <h3>分组与排列</h3>
          <ConfigFields
            :config="config"
            base=""
            :fields="fields.navigation ?? []"
            @set="set"
          />
          <label class="pref-field">
            分组位置
            <select
              :value="typeof config.navigation?.split === 'number' ? 'manual' : 'auto'"
              @change="
                set(
                  'navigation.split',
                  ($event.target as HTMLSelectElement).value === 'manual' ? 2 : 'auto',
                )
              "
            >
              <option value="auto">自动平分</option>
              <option value="manual">指定分割点</option>
            </select>
          </label>
          <label
            v-if="typeof config.navigation?.split === 'number'"
            class="pref-field"
          >
            左侧菜单数量
            <input
              type="number"
              min="0"
              :value="config.navigation.split"
              @input="
                set(
                  'navigation.split',
                  Math.max(0, Math.floor(Number(($event.target as HTMLInputElement).value))),
                )
              "
            />
          </label>
          <h3>菜单样式</h3>
          <div class="segments">
            <button
              v-for="n in ['菜单项', '左侧菜单组', '右侧菜单组']"
              :key="n"
              :aria-pressed="section === n"
              @click="section = n"
            >
              {{ n }}
            </button>
          </div>
          <ConfigFields
            :config="config"
            :base="navBase"
            :fields="fields[navBase] ?? []"
            @set="set"
          />
          <button
            class="link"
            @click="background(section)"
          >
            设置{{ section }}背景 →
          </button>
        </template>
        <template v-else-if="tab === '标题'">
          <h3>系统标识</h3>
          <ConfigFields
            :config="config"
            base="brand"
            :fields="fields.brand ?? []"
            @set="set"
          />
          <label class="upload">
            <img
              v-if="config.brand?.logo"
              :src="config.brand.logo"
              alt=""
            />
            上传标志
            <input
              type="file"
              hidden
              accept="image/*"
              @change="upload($event, 'logo')"
            />
          </label>
          <button
            class="link"
            @click="background('系统标题')"
          >
            设置标题背景 →
          </button>
        </template>
        <template v-else-if="tab === '背景'">
          <label class="pref-field">
            目标区域
            <select v-model="region">
              <option
                v-for="(_, key) in areas"
                :key="key"
              >
                {{ key }}
              </option>
            </select>
          </label>
          <template v-if="region === '菜单项'">
            <div class="segments">
              <button
                v-for="(label, k) in states"
                :key="k"
                :aria-pressed="state === k"
                @click="state = k"
              >
                {{ label }}
              </button>
            </div>
            <ConfigFields
              v-if="state"
              :config="config"
              :base="'menu.item.' + state"
              :fields="[
                ['文字颜色', 'color'],
                ['透明度', 'opacity', undefined, 0, 1, 0.05],
              ]"
              @set="set"
            />
          </template>
          <h3>背景图层</h3>
          <div class="layers">
            <select
              v-model="index"
              aria-label="选择图层"
            >
              <option
                v-if="!layers.length"
                :value="0"
              >
                默认图层
              </option>
              <option
                v-for="(_, i) in layers"
                :key="i"
                :value="i"
              >
                图层 {{ i + 1 }}
              </option>
            </select>
            <button @click="layer(true)">添加</button>
            <button
              :disabled="!layers.length"
              @click="layer(false)"
            >
              移除
            </button>
          </div>
          <label class="upload">
            <img
              v-if="layers[index]?.image"
              :src="layers[index]?.image"
              alt=""
            />
            选择背景图片
            <input
              hidden
              type="file"
              accept="image/*"
              @change="upload($event, 'image')"
            />
          </label>
          <ConfigFields
            :config="config"
            :base="bgPath"
            :fields="bgFields"
            @set="set"
          />
        </template>
        <template v-else>
          <h3>预览与存储</h3>
          <button
            class="pick"
            :disabled="!saved"
            @click="preview = true"
          >
            分辨率预览
          </button>
          <button
            class="pick"
            @click="clear"
          >
            清除本地配置
          </button>
          <h3>配置代码</h3>
          <textarea
            readonly
            aria-label="配置代码"
            :value="code"
          />
          <button
            class="link"
            @click="download(false)"
          >
            保存 JSON
          </button>
        </template>
      </div>
      <footer>
        <div
          class="status"
          aria-live="polite"
        >
          {{ !saved ? '存储不可用，请导出配置' : notice || '修改已自动保存在本标签页' }}
        </div>
        <div class="actions">
          <label class="import">
            导入
            <input
              type="file"
              hidden
              accept=".json"
              @change="upload($event, 'json')"
            />
          </label>
          <button @click="copy">复制配置</button>
          <button
            class="primary"
            @click="download(true)"
          >
            导出配置
          </button>
        </div>
        <RouterLink to="/">返回工作台</RouterLink>
      </footer>
    </div>
  </NDrawer>
  <SizePreview
    v-if="preview"
    v-model:show="preview"
  />
  <Teleport to="body">
    <button
      v-if="picking"
      class="pick-hint"
      @click="finish()"
    >
      点击要调整的区域 · Esc 取消
    </button>
  </Teleport>
</template>
<style src="./settings.css" scoped></style>
