<script setup lang="ts">
import { useElementSize, useEventListener, useMediaQuery } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { useTheme } from '@/core/composables/useTheme'
import { resolveTheme } from '@/core/theme'
import { toCssVariables } from '@/core/theme/adapters/css'
import { mergeLayoutConfig } from '@/layouts/config'
import { config, createConfig, preset, presetNames, saved } from '@/views/layout-demo/workspace'

import { areas, bgFields, fields, labels } from './panels'

import type { Field } from './panels'
import type { Layer } from '@/layouts/types'
const router = useRouter(),
  route = useRoute()
const { preferences, dark: themeDark } = useTheme()
function demoPath(path: unknown) {
  return typeof path === 'string' &&
    path.startsWith('/layout-demo/') &&
    router.resolve(path).matched.some((r) => r.path === '/layout-demo') &&
    path !== '/layout-demo/home'
    ? path
    : '/layout-demo/overview'
}
const initialPage = demoPath(route.query.page)
const page = ref(initialPage)
const picking = ref(false)
function togglePicking() {
  picking.value = !picking.value
  showCode.value = false
}
const inspector = ref<HTMLElement>()
// 选取模式仅在工作台内拦截一次点击，不向业务组件添加编辑逻辑。
const regions: Record<string, string> = {
  '.jsj-brand': '系统标题',
  '.jsj-menu button': '菜单项',
  '.jsj-tabs': '标签页',
  '.jsj-layout > aside': '侧边栏',
  '.jsj-body > header': '顶部导航',
  '.jsj-body > main': '内容区域',
  '.jsj-layout': '布局',
}
const highlight = ref<HTMLElement>()
function mark(el?: HTMLElement) {
  highlight.value?.style.removeProperty('outline')
  highlight.value?.style.removeProperty('outline-offset')
  highlight.value = el
  if (el) {
    el.style.outline = '2px solid rgb(var(--color-primary))'
    el.style.outlineOffset = '-2px'
  }
}
function pick(event: MouseEvent) {
  if (!picking.value) return
  const target = event.target as HTMLElement
  for (const [selector, label] of Object.entries(regions)) {
    const el = target.closest<HTMLElement>(selector)
    if (!el) continue
    if (event.type === 'click') {
      event.preventDefault()
      event.stopImmediatePropagation()
      area.value = label
      picking.value = false
      inspector.value?.scrollTo(0, 0)
    } else mark(el)
    break
  }
}
function connect() {
  const doc = frame.value?.contentDocument
  doc?.addEventListener('mousemove', pick, true)
  doc?.addEventListener('click', pick, true)
  doc?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') picking.value = false
  })
}
watch(picking, () => mark())
useEventListener('keydown', (e) => {
  if (e.key === 'Escape') picking.value = false
})
const area = ref('系统标题'),
  state = ref(''),
  index = ref(0)
const past = ref<string[]>([]),
  future = ref<string[]>([])
const notice = ref(''),
  dark = ref(themeDark.value),
  showCode = ref(false)
const frame = ref<HTMLIFrameElement>(),
  stage = ref<HTMLDivElement>()
const { width, height } = useElementSize(stage)
const size = ref('自适应')
const desktop = useMediaQuery('(min-width: 801px)')
const w = computed(() => {
  if (size.value !== '自适应') return Number(size.value.split('×')[0])
  // 桌面工作台为左右面板留出空间后，保持完整的桌面菜单。
  return Math.max(desktop.value ? 1024 : 390, width.value - 32)
})
const h = computed(() =>
  size.value === '自适应'
    ? Math.max(450, Math.round(((height.value - 32) * w.value) / Math.max(1, width.value - 32)))
    : Number(size.value.split('×')[1]),
)
const ratio = computed(() =>
  Math.max(0.05, Math.min(1, (width.value - 32) / w.value, (height.value - 32) / h.value)),
)
const json = computed(() => JSON.stringify(config.value, null, 2))
const code = computed(
  () =>
    `import type { LayoutConfig } from '@/layouts'\n\nexport const layoutConfig = ${json.value} satisfies LayoutConfig\n`,
)
const path = computed(() => areas[area.value] ?? '')
const current = computed(() => [path.value, state.value].filter(Boolean).join('.'))
function get(key: string): unknown {
  return key
    ? key.split('.').reduce<unknown>((v, k) => (v as Record<string, unknown>)?.[k], config.value)
    : config.value
}
function snapshot() {
  return JSON.stringify({ preset: preset.value, config: config.value })
}
function remember() {
  past.value = [...past.value.slice(-29), snapshot()]
  future.value = []
  notice.value = ''
}
function restore(from: string[], to: string[]) {
  const value = from.pop()
  if (value) {
    to.push(snapshot())
    const restored = JSON.parse(value)
    config.value = restored.config
    preset.value = restored.preset
  }
}
function set(key: string, value: unknown) {
  remember()
  const keys = key.split('.')
  let target = config.value as Record<string, unknown>
  keys.forEach((k, i) => {
    if (i === keys.length - 1) {
      if (value === undefined) delete target[k]
      else target[k] = value
    } else {
      target[k] ??= {}
      target = target[k] as Record<string, unknown>
    }
  })
}
function reset(name = preset.value) {
  remember()
  preset.value = name
  config.value = createConfig()
  index.value = 0
}
const bgKey = computed(() => [current.value, 'background'].filter(Boolean).join('.'))
const layers = computed<Layer[]>(() => {
  const bg = get(bgKey.value) as Layer | Layer[] | undefined
  return Array.isArray(bg) ? bg : bg ? [bg] : []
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
watch([area, state], () => {
  index.value = 0
})
watch(area, () => {
  state.value = ''
})
watch(layers, (list) => {
  if (index.value >= list.length) index.value = 0
})
const sections = computed(() => {
  let options: Field[] = fields[path.value] ?? []
  if (state.value)
    options = [
      ['文字颜色', 'color'],
      ['透明度', 'opacity', undefined, 0, 1, 0.05],
    ]
  return [
    { title: area.value, base: current.value, options },
    { title: '背景图层', base: bgPath.value, options: bgFields },
  ]
})
function full(base: string, field: Field) {
  return [base, field[1]].filter(Boolean).join('.')
}
function value(base: string, f: Field) {
  const v = get(full(base, f))
  if (f[2] && ['显示', '开启'].includes(String(f[2][0])))
    return f[2][(v ?? f[1] === 'enabled') ? 0 : 1]
  if (f[2] && typeof v === 'number') return '指定序号'
  if (f[1] === 'image' && String(v).startsWith('data:')) return ''
  return v ?? ''
}
function change(base: string, f: Field, event: Event) {
  const raw = (event.target as HTMLInputElement).value
  const opt = f[2]
  let v: string | number | boolean | undefined = raw || undefined
  if (raw === '指定序号') v = 2
  else if (raw && opt && ['显示', '开启'].includes(String(opt[0]))) v = raw === opt[0]
  else if (
    raw &&
    !opt &&
    !['title', 'logo', 'color', 'clipPath', 'image', 'size', 'position'].includes(f[1]) &&
    Number.isFinite(Number(raw))
  )
    v = Math.max(f[3] ?? -Infinity, Math.min(f[4] ?? Infinity, Number(raw)))
  set(full(base, f), v)
}
function publish() {
  const style = toCssVariables(
    resolveTheme({ ...preferences.value, mode: dark.value ? 'dark' : 'light' }, dark.value).tokens,
  )
  frame.value?.contentWindow?.postMessage(
    { type: 'layout-config', config: JSON.parse(json.value), style },
    location.origin,
  )
}
useEventListener('message', (e: MessageEvent) => {
  if (e.origin !== location.origin || e.source !== frame.value?.contentWindow) return
  if (e.data?.type === 'home') {
    void router.push('/')
    return
  }
  if (e.data?.type === 'ready' || e.data?.type === 'navigate') {
    page.value = demoPath(e.data.path)
    if (e.data.type === 'ready') publish()
  }
})
watch([json, dark], publish)
async function upload(event: Event, kind: string) {
  const input = event.target as HTMLInputElement,
    file = input.files?.[0]
  if (!file) return
  input.value = ''
  try {
    if (kind === 'json') {
      const data = JSON.parse(await file.text())
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error()
      remember()
      config.value = mergeLayoutConfig(data)
      return
    }
    const key = kind === 'logo' ? 'brand.logo' : `${bgPath.value}.image`
    const reader = new FileReader()
    reader.onload = () => set(key, reader.result)
    reader.readAsDataURL(file)
  } catch {
    notice.value = '无法导入，请检查配置文件'
  }
}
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
    notice.value = '已复制配置'
  } catch {
    showCode.value = true
  }
}
</script>
<template>
  <div class="workbench">
    <header class="bar">
      <RouterLink to="/">← 工作台</RouterLink>
      <strong>布局工作台</strong>
      <select
        :value="preset"
        aria-label="布局预设"
        @change="reset(($event.target as HTMLSelectElement).value)"
      >
        <option
          v-for="k in presetNames"
          :key="k"
        >
          {{ k }}
        </option>
      </select>
      <button
        :disabled="!past.length"
        @click="restore(past, future)"
      >
        撤销
      </button>
      <button
        :disabled="!future.length"
        @click="restore(future, past)"
      >
        重做
      </button>
      <span class="grow" />
      <RouterLink
        :to="page"
        class="view-demo"
      >
        查看完整演示 ↗
      </RouterLink>
      <button @click="reset()">重置</button>
      <label class="action">
        导入
        <input
          hidden
          type="file"
          accept=".json"
          @change="upload($event, 'json')"
        />
      </label>
      <button @click="download(false)">保存 JSON</button>
      <button
        class="primary"
        @click="download(true)"
      >
        导出配置 ↓
      </button>
    </header>
    <aside class="tree">
      <h3>布局结构</h3>
      <button
        v-for="(key, label) in areas"
        :key="label"
        :class="{
          selected: area === label,
          child: ['brand', 'navigation.left', 'navigation.right', 'menu.item'].includes(key),
        }"
        @click="area = String(label)"
      >
        <span>{{ key.startsWith('navigation') ? '☰' : key === 'brand' ? 'T' : '▣' }}</span>
        {{ label }}
      </button>
    </aside>
    <section class="canvas">
      <div class="display">
        <button
          :class="{ selected: picking }"
          :aria-pressed="picking"
          @click="togglePicking"
        >
          {{ picking ? '取消选取' : '选取区域' }}
        </button>
        <select
          v-model="size"
          aria-label="预览尺寸"
        >
          <option
            v-for="v in [
              '自适应',
              '390×844',
              '1280×720',
              '1366×768',
              '1600×900',
              '1920×1080',
              '2560×1440',
              '3840×2160',
            ]"
            :key="v"
          >
            {{ v }}
          </option>
        </select>
        <span>{{ Math.round(ratio * 100) }}%</span>
        <button @click="dark = !dark">{{ dark ? '浅色预览' : '深色预览' }}</button>
        <button @click="stage?.requestFullscreen()">全屏预览</button>
      </div>
      <div
        ref="stage"
        class="stage"
      >
        <iframe
          ref="frame"
          name="jsj-layout-preview"
          title="布局预览"
          :src="initialPage"
          :width="w"
          :height="h"
          :style="{ transform: 'scale(' + ratio + ')' }"
          @load="connect"
        />
        <textarea
          v-if="showCode"
          readonly
          :value="code"
          aria-label="配置代码"
        />
      </div>
      <div class="bottom">
        <button @click="showCode = !showCode">{{ showCode ? '返回预览' : '查看代码' }}</button>
        <span aria-live="polite">
          {{ notice || (saved ? '配置已同步至演示' : '当前配置仅在内存中，请导出备份') }}
        </span>
        <button @click="copy">复制配置</button>
      </div>
    </section>
    <aside
      ref="inspector"
      class="inspector"
    >
      <select
        v-if="area === '菜单项'"
        v-model="state"
        aria-label="菜单状态"
      >
        <option value="">普通</option>
        <option value="hover">悬浮</option>
        <option value="active">选中</option>
        <option value="disabled">禁用</option>
      </select>
      <section
        v-for="(part, i) in sections"
        :key="part.title"
      >
        <h3>{{ part.title }}</h3>
        <template v-if="i">
          <div class="choices">
            <select
              v-model="index"
              aria-label="选择图层"
            >
              <option
                v-for="(_, j) in layers"
                :key="j"
                :value="j"
              >
                图层 {{ j + 1 }}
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
        </template>
        <template
          v-for="field in part.options"
          :key="field[1]"
        >
          <label class="field">
            {{ field[0] }}
            <select
              v-if="field[2]"
              :value="value(part.base, field)"
              @change="change(part.base, field, $event)"
            >
              <option value="">默认</option>
              <option
                v-for="v in field[2]"
                :key="v"
                :value="v"
              >
                {{ labels[v] ?? v }}
              </option>
            </select>
            <input
              v-else
              :type="field[5] ? 'number' : 'text'"
              :min="field[3]"
              :max="field[4]"
              :step="field[5]"
              :value="value(part.base, field)"
              placeholder="默认"
              @input="change(part.base, field, $event)"
            />
          </label>
          <label
            v-if="field[1] === 'position' && typeof config.brand?.position === 'number' && !i"
            class="field"
          >
            菜单序号
            <input
              type="number"
              min="0"
              :value="config.brand.position"
              @input="set('brand.position', Number(($event.target as HTMLInputElement).value))"
            />
          </label>
          <label
            v-if="field[1] === 'logo'"
            class="upload"
          >
            上传标志
            <input
              type="file"
              hidden
              accept="image/*"
              @change="upload($event, 'logo')"
            />
          </label>
        </template>
      </section>
    </aside>
  </div>
</template>
<style scoped src="./studio.css"></style>
