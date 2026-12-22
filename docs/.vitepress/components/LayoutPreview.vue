<!--
  可直接操作的真实布局。小示例和设计页共用预览、编辑及交付逻辑。
  @author SGJ
-->
<script setup lang="ts">
import { computed, defineAsyncComponent, h, onMounted, onUnmounted, ref, watch } from 'vue'

import { withBase } from 'vitepress'

import { readTextFile } from '../../../src/core/utils/readTextFile'
import { downloadFile } from '../../../src/layouts/preferences/editor/transfer'
import { modeNames } from '../../../src/layouts/preferences/fields/definitions'
import PreviewFrame from './PreviewFrame.vue'
import { route, shell } from './samples'
import { useStudio } from './useStudio'

import type { LayoutProject } from '../../../src/layouts/project'

const props = defineProps<{ designer?: boolean; initial?: LayoutProject }>()
const LayoutFields = defineAsyncComponent({
  loader: () => import('./LayoutFields.vue'),
  loadingComponent: () => h('div', { role: 'status', class: 'status' }, '正在加载字段 API…'),
})
const original: LayoutProject = props.initial ?? {
  mode: 'mixed',
  common: { brand: { title: '园区运维中心' }, content: { keepAlive: true } },
  modes: {
    mixed: {
      header: { placement: 'full' },
      sidebar: { detached: true },
      appearance: { preset: 'brand' },
    },
  },
  preferences: false,
}
const {
  frame,
  menus,
  project,
  mode,
  full,
  currentOnly,
  tab,
  query,
  design,
  ready,
  validating,
  error,
  code,
  previous,
  draft,
  edit,
  change,
  setMode,
  toggleDesign,
  locate,
  reset,
} = useStudio(original)
const stage = ref<HTMLElement>()
const root = ref<HTMLElement>()
const input = ref<HTMLInputElement>()
const source = ref<HTMLTextAreaElement>()
const device = ref(0)
const width = ref(0)
/** 以整个设计器决定分栏，以画布宽度决定缩放，避免展开源码时反复切换。 */
const studioWidth = ref(0)
const wide = ref(false)
const expanded = ref(!!props.designer)
const notice = ref('')
const examples = ref('路由')
const displays = ['桌面', '平板', '手机']
const tabs = ['layout.ts', 'JSON', '接入示例', '字段 API']
const sizes = computed(() => {
  const w =
    device.value === 2
      ? 390
      : device.value === 1
        ? 820
        : Math.max(mode.value === 'industrial' ? 1280 : 1060, width.value)
  const h =
    device.value === 2 ? 760 : device.value === 1 ? 850 : Math.max(680, Math.round(w * 0.56))
  const scale = Math.min(1, width.value / w, device.value ? 690 / h : 1)
  return { w, h, scale, height: Math.round(h * scale) }
})
let observer: ResizeObserver
let timer: ReturnType<typeof setTimeout>
onMounted(() => {
  if (window.innerWidth < 640) device.value = 2
  observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === root.value) studioWidth.value = entry.contentRect.width
      else width.value = entry.contentRect.width
    }
  })
  if (root.value) observer.observe(root.value)
  if (stage.value) observer.observe(stage.value)
  document.addEventListener('fullscreenchange', syncFullscreen)
})
onUnmounted(() => {
  observer?.disconnect()
  clearTimeout(timer)
  document.removeEventListener('fullscreenchange', syncFullscreen)
})
function syncFullscreen() {
  wide.value = document.fullscreenElement === root.value
}
/** 支持原生全屏和不支持该 API 的移动浏览器。 */
async function fullscreen() {
  if (document.fullscreenElement === root.value) await document.exitFullscreen()
  else if (!wide.value && root.value?.requestFullscreen)
    await root.value.requestFullscreen().catch(() => (wide.value = true))
  else wide.value = !wide.value
}
watch(tab, () => {
  expanded.value = true
  notice.value = ''
})
watch(error, (value) => {
  if (value) tab.value = 'JSON'
})
const text = computed(() =>
  tab.value === 'JSON'
    ? draft.value
    : tab.value === '接入示例'
      ? examples.value === '路由'
        ? route
        : shell
      : code.value,
)
const filename = computed(() =>
  tab.value === 'JSON'
    ? 'layout.json'
    : tab.value === '接入示例'
      ? examples.value === '路由'
        ? 'route.txt'
        : 'AdminShell.vue'
      : 'layout.ts',
)
const lines = computed(() => {
  const before = new Set(previous.value.split('\n'))
  return text.value
    .split('\n')
    .map((line) => ({ line, changed: tab.value === 'layout.ts' && !before.has(line) }))
})
const permission = computed(() => {
  const p = project.value.preferences
  if (!p) return '关闭'
  if (p === true) return '全部开放'
  if (JSON.stringify(p) === JSON.stringify(limited)) return '仅内容边距'
  return '自定义'
})
const limited = { allow: ['content.padding'] } as const
function setPermission(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  change({ ...project.value, preferences: value === '仅内容边距' ? limited : value === '全部开放' })
}
function info(message: string) {
  clearTimeout(timer)
  notice.value = message
  timer = setTimeout(() => (notice.value = ''), 2600)
}
async function copy() {
  try {
    await navigator.clipboard.writeText(text.value)
    info(`已复制 ${filename.value}`)
  } catch {
    expanded.value = true
    if (source.value) source.value.select()
    else {
      const pre = root.value?.querySelector('pre')
      if (pre) window.getSelection()?.selectAllChildren(pre)
    }
    info('请选中代码手动复制')
  }
}
async function upload(event: Event) {
  const el = event.target as HTMLInputElement
  const file = el.files?.[0]
  el.value = ''
  if (!file) return
  tab.value = 'JSON'
  expanded.value = true
  try {
    edit(await readTextFile(file), true)
  } catch {
    info('无法读取文件')
  }
}
function settings() {
  if (!props.designer) expanded.value = true
  locate()
}
</script>

<template>
  <section
    ref="root"
    :class="[
      'vp-raw',
      'studio',
      {
        wide,
        split: (designer || wide) && expanded && studioWidth >= 1050,
        narrow: studioWidth <= 600,
      },
    ]"
    aria-label="布局设计器"
  >
    <div class="tools">
      <div
        class="choices"
        aria-label="布局模式"
      >
        <button
          v-for="(label, id) in modeNames"
          :key="id"
          :aria-pressed="mode === id"
          @click="setMode(id)"
        >
          {{ label }}
        </button>
      </div>
      <div class="actions">
        <button @click="reset">重置</button>
        <button
          :aria-pressed="!design"
          @click="toggleDesign"
        >
          {{ design ? '体验交付版' : '返回设计' }}
        </button>
        <button
          :aria-label="wide ? '退出全屏' : '全屏'"
          :title="wide ? '退出全屏' : '全屏'"
          @click="fullscreen"
        >
          <svg viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" /></svg>
        </button>
        <button
          v-if="design"
          class="primary"
          :disabled="!ready"
          @click="settings"
        >
          <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4" /></svg>
          调整布局
        </button>
      </div>
    </div>
    <div class="workspace">
      <div class="canvas">
        <div class="bar">
          <div class="choices">
            <button
              v-for="(item, i) in displays"
              :key="item"
              :aria-pressed="device === i"
              @click="device = i"
            >
              {{ item }}
            </button>
          </div>
          <span>{{ sizes.w }} × {{ sizes.h }}</span>
          <button
            v-if="designer"
            @click="expanded = !expanded"
          >
            {{ expanded ? '收起代码' : '展开代码' }}
          </button>
        </div>
        <div
          ref="stage"
          class="stage"
          :style="{ height: sizes.height ? sizes.height + 'px' : '360px' }"
        >
          <PreviewFrame
            ref="frame"
            title="实际布局预览"
            label="布局预览"
            :ready="ready"
            :src="withBase('/layout-preview/index.html')"
            :frame-style="{
              width: sizes.w + 'px',
              height: sizes.h + 'px',
              transform: 'translateX(-50%) scale(' + sizes.scale + ')',
            }"
          />
        </div>
        <div class="foot">
          <label>
            交付偏好设置
            <select
              aria-label="交付偏好设置"
              :value="permission"
              @change="setPermission"
            >
              <option>关闭</option>
              <option>仅内容边距</option>
              <option>全部开放</option>
              <option
                v-if="permission === '自定义'"
                disabled
              >
                自定义
              </option>
            </select>
          </label>
          <span>{{ design ? '设计时开放全部控件' : '体验中，修改不会写入设计稿' }}</span>
          <button
            v-if="!designer"
            @click="expanded = !expanded"
          >
            {{ expanded ? '收起代码' : '查看代码' }}
          </button>
          <a
            v-if="!designer"
            :href="withBase('/layout/designer.html')"
          >
            完整设计器 ↗
          </a>
        </div>
      </div>
      <div
        v-if="expanded"
        class="editor"
      >
        <div class="tabs">
          <button
            v-for="item in tabs"
            :key="item"
            :aria-pressed="tab === item"
            @click="tab = item"
          >
            {{ item }}
          </button>
        </div>
        <LayoutFields
          v-if="tab === '字段 API'"
          :project="project"
          :query="query"
          :menus="menus"
          @locate="locate"
        />
        <template v-else>
          <div
            v-if="tab === 'layout.ts'"
            class="options"
          >
            <label>
              <input
                v-model="full"
                type="checkbox"
              />
              展开默认值
            </label>
            <label>
              <input
                v-model="currentOnly"
                type="checkbox"
              />
              仅当前模式
            </label>
          </div>
          <div
            v-if="tab === '接入示例'"
            class="options"
          >
            <button
              v-for="name in ['路由', 'Vue 外壳']"
              :key="name"
              :aria-pressed="examples === name"
              @click="examples = name"
            >
              {{ name }}
            </button>
          </div>
          <template v-if="tab === 'JSON'">
            <div class="options">
              <button @click="input?.click()">导入 JSON</button>
              <input
                ref="input"
                hidden
                type="file"
                accept=".json"
                @change="upload"
              />
              <button @click="edit(JSON.stringify(project, null, 2), true)">恢复有效值</button>
            </div>
            <textarea
              ref="source"
              spellcheck="false"
              aria-label="编辑布局 JSON"
              :value="draft"
              @input="edit(($event.target as HTMLTextAreaElement).value)"
            />
          </template>
          <pre
            v-else
            tabindex="0"
          ><code><span v-for="(item,i) in lines" :key="i" :class="{changed:item.changed,comment:item.line.trim().startsWith('*')||item.line.startsWith('/')}">{{item.line || ' '}}</span></code></pre>
          <div
            class="status"
            :class="{ invalid: error && !validating && tab === 'JSON' }"
            role="status"
          >
            {{
              notice ||
              (tab === 'JSON' && validating && '正在校验布局配置…') ||
              (tab === 'JSON'
                ? error || '编辑后自动预览，备份包含全部模式。'
                : tab === 'layout.ts'
                  ? '替换 src/config/layout.ts，路由使用 AppLayout。'
                  : '首次接入添加父路由，Vue 外壳可选。')
            }}
          </div>
          <div class="buttons">
            <button @click="downloadFile(filename, text)">下载 {{ filename }}</button>
            <button
              class="primary"
              @click="copy"
            >
              复制{{ tab === 'JSON' ? ' JSON' : '代码' }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>
<style scoped src="./studio.css"></style>
