<script setup lang="ts">
import { useElementSize, useEventListener } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

import { defaults, mergeLayoutConfig } from '@/layouts/config'

import { areas, bgFields, fields, labels } from './panels'

import type { Field } from './panels'
import type { Layer, LayoutConfig } from '@/layouts/types'
const presets: Record<string, LayoutConfig> = { 默认后台: {} }
const presetNames: Record<string, string> = {
  industrial: '工业布局',
  horizontal: '顶部导航',
  mixed: '混合导航',
  screen: '全屏内容',
}
const modules = import.meta.glob<Record<string, LayoutConfig>>('../../src/layout-presets/*.ts', {
  eager: true,
})
for (const module of Object.values(modules)) {
  for (const [name, value] of Object.entries(module)) {
    presets[presetNames[name] ?? name] = value
  }
}
const preset = ref(presets['工业布局'] ? '工业布局' : '默认后台'),
  area = ref('系统标题'),
  state = ref(''),
  index = ref(0)
const config = ref<LayoutConfig>({})
const past = ref<string[]>([]),
  future = ref<string[]>([])
const notice = ref(''),
  dark = ref(false),
  showCode = ref(false)
const frame = ref<HTMLIFrameElement>(),
  stage = ref<HTMLDivElement>()
const { width, height } = useElementSize(stage)
const size = ref('1366×768')
const w = computed(() => Number(size.value.split('×')[0])),
  h = computed(() => Number(size.value.split('×')[1]))
const ratio = computed(() =>
  Math.max(0.05, Math.min(1, (width.value - 48) / w.value, (height.value - 48) / h.value)),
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
function remember() {
  past.value = [...past.value.slice(-29), json.value]
  future.value = []
  notice.value = ''
}
function restore(from: string[], to: string[]) {
  const value = from.pop()
  if (value) {
    to.push(json.value)
    config.value = JSON.parse(value)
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
function reset() {
  remember()
  config.value = mergeLayoutConfig(defaults, presets[preset.value] ?? {})
  index.value = 0
}
reset()
past.value = []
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
  frame.value?.contentWindow?.postMessage(
    { type: 'layout-config', config: JSON.parse(json.value), dark: dark.value },
    location.origin,
  )
}
useEventListener('message', (e: MessageEvent) => {
  if (e.source === frame.value?.contentWindow && e.data?.type === 'ready') publish()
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
      <strong>
        <span class="mark">◫</span>
        JSJ Layout Studio
      </strong>
      <select
        v-model="preset"
        aria-label="布局预设"
        @change="reset"
      >
        <option
          v-for="(_, k) in presets"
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
      <button @click="reset">重置</button>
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
        <select
          v-model="size"
          aria-label="预览尺寸"
        >
          <option
            v-for="v in [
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
          title="布局预览"
          src="?preview"
          :width="w"
          :height="h"
          :style="{ transform: 'scale(' + ratio + ')' }"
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
        <span aria-live="polite">{{ notice }}</span>
        <button @click="copy">复制配置</button>
      </div>
    </section>
    <aside class="inspector">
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
