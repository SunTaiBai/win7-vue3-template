<!--
  主题偏好面板，编辑基础外观和高级变量并复制项目默认值。
  @author SGJ
-->
<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref } from 'vue'

import { NButton, NColorPicker, NInputNumber, NSlider, useMessage } from 'naive-ui'

import { formatThemeDefaults, limits, ModeSwitch, presets, useTheme } from '@/core'

import HelpTip from './HelpTip.vue'
defineProps<{
  /** 嵌入布局弹窗时关闭实验室专用样式。 */
  embedded?: boolean
}>()
/** 按需加载高级变量编辑器。 */
const VariableEditor = defineAsyncComponent(() => import('./theme/VariableEditor.vue'))
/** 按索引排列的主题设置分区。 */
const sections = ['基础设置', '项目样式', 'Naive UI']
/** 当前分区索引。 */
const section = ref(0)
// Chromium 72 能调用 matchMedia，但深浅两种查询都不会命中。保留「系统」以便跨设备导出。
const supportsScheme =
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-color-scheme: dark), (prefers-color-scheme: light)').matches
/** 读取当前作用域的主题并通过统一入口更新。 */
const {
  preferences: p,
  tokens,
  setPreset,
  setRadius,
  setFontSize,
  setDensity,
  setPrimaryColor,
} = useTheme()
/** 反馈配置复制结果。 */
const message = useMessage()
/** 可粘贴到项目配置的主题默认值片段。 */
const snippet = computed(() => formatThemeDefaults(p.value))
/** 剪贴板不可用时显示手动复制框。 */
const manualCopy = ref(false)
/** 用于全选配置片段的文本框。 */
const copyField = ref<HTMLTextAreaElement>()

/** 优先写入剪贴板，失败时选中文本供手动复制。 */
async function copyDefaults() {
  try {
    await navigator.clipboard.writeText(snippet.value)
    manualCopy.value = false
    message.success('已复制，请替换 src/config/theme.ts 中的主题默认值并重新打包')
  } catch {
    // 内网 HTTP 或浏览器拒绝剪贴板权限时，仍可用键盘或右键复制。
    manualCopy.value = true
    await nextTick()
    copyField.value?.select()
  }
}
/** 密度档位与界面名称的对应关系。 */
const densities = { compact: '紧凑', medium: '标准', loose: '宽松' }
/** 圆角和字号的取值范围及更新入口。 */
const sliders = [
  { key: 'radius', name: '圆角', ...limits.radius, update: setRadius },
  { key: 'fontSize', name: '字号', ...limits.fontSize, update: setFontSize },
] as const
/** 提交主色并用校验后的实际颜色回填输入框。 */
function changeHex(event: Event) {
  const field = event.target as HTMLInputElement
  setPrimaryColor(field.value)
  field.value = tokens.value.colors.primary
}
</script>
<template>
  <aside
    class="min-w-0 self-start rounded-lg border border-default bg-surface"
    :class="{ 'lab-panel': !embedded }"
  >
    <h2
      v-if="!embedded"
      class="border-b border-default px-5 py-4"
    >
      主题设置
    </h2>
    <div class="m-3 flex space-x-1 rounded-control bg-hover p-1">
      <button
        v-for="(name, i) in sections"
        :key="name"
        class="flex-1 rounded-control py-2 text-sm"
        :aria-pressed="section === i"
        :class="section === i && 'bg-surface font-semibold text-accent shadow-sm'"
        @click="section = i"
      >
        {{ name }}
      </button>
    </div>
    <div
      v-if="section === 0"
      class="basic grid gap-6 p-5"
    >
      <section>
        <h3>
          主题模式
          <HelpTip
            label="主题模式"
            help="切换浅色、深色或跟随系统，作用于整个应用。"
          />
        </h3>
        <ModeSwitch />
        <p
          v-if="!supportsScheme"
          class="mt-2 text-xs text-secondary"
        >
          当前浏览器无法读取系统外观，选「系统」时使用浅色。
        </p>
      </section>
      <section>
        <h3>
          预设主题
          <HelpTip
            label="预设主题"
            help="应用一套现有皮肤，替换当前自定义主色。"
          />
        </h3>
        <div class="grid grid-cols-[repeat(auto-fill,2.5rem)] gap-4 p-1">
          <button
            v-for="(preset, key) in presets"
            :key="key"
            :title="preset.label"
            :aria-label="preset.label"
            :aria-pressed="p.preset === key && !p.primaryColor"
            class="h-10 w-10 rounded-full"
            :style="{
              background: preset.primary,
              boxShadow:
                p.preset === key && !p.primaryColor
                  ? '0 0 0 3px rgb(var(--color-surface)), 0 0 0 5px ' + preset.primary
                  : undefined,
            }"
            @click="setPreset(key)"
          />
        </div>
      </section>
      <section>
        <h3>
          自定义主色
          <HelpTip
            label="自定义主色"
            help="选择颜色或输入六位 HEX 色值，用于按钮和菜单高亮。"
          />
        </h3>
        <div class="control flex items-center space-x-3 border border-default px-2">
          <NColorPicker
            style="width: 26px; height: 24px"
            :value="tokens.colors.primary"
            :show-alpha="false"
            :modes="['hex']"
            :render-label="() => ''"
            @update:value="setPrimaryColor"
          />
          <input
            :key="tokens.colors.primary"
            class="w-full bg-transparent"
            aria-label="主色 HEX"
            :value="tokens.colors.primary"
            maxlength="7"
            @change="changeHex"
          />
        </div>
      </section>
      <section
        v-for="s in sliders"
        :key="s.key"
      >
        <h3>
          {{ s.name }}
          <HelpTip
            :label="s.name"
            :help="
              s.key === 'radius'
                ? '设置控件的圆角半径，单位为像素。'
                : '调整全局基础文字大小，单位为像素。'
            "
          />
        </h3>
        <div class="flex items-center space-x-4">
          <NSlider
            :min="s.min"
            :max="s.max"
            :value="p[s.key]"
            @update:value="s.update"
          />
          <NInputNumber
            :input-props="{ 'aria-label': s.name }"
            :value="p[s.key]"
            size="small"
            button-placement="both"
            style="width: 118px; flex: none"
            :min="s.min"
            :max="s.max"
            @update:value="s.update($event ?? p[s.key])"
          />
        </div>
      </section>
      <section>
        <h3>
          密度
          <HelpTip
            label="密度"
            help="调整表格、输入框和按钮等控件的高度与留白。"
          />
        </h3>
        <div class="flex rounded-control border border-default bg-hover">
          <button
            v-for="(label, key) in densities"
            :key="key"
            class="control flex-1"
            :class="{ 'bg-primary text-on-primary': p.density === key }"
            :aria-pressed="p.density === key"
            @click="setDensity(key)"
          >
            {{ label }}
          </button>
        </div>
      </section>
      <section
        v-if="!embedded"
        class="min-w-0 border-t border-default pt-4"
      >
        <NButton
          block
          type="primary"
          @click="copyDefaults"
        >
          复制主题默认值
        </NButton>
        <p class="mt-2 text-xs leading-5 text-secondary">
          替换 src/config/theme.ts 中两条标记之间的 6 行，保存后重新打包。
        </p>
        <template v-if="manualCopy">
          <p
            role="status"
            class="my-2 text-sm"
          >
            无法自动复制，请选中下方代码手动复制。
          </p>
          <textarea
            ref="copyField"
            aria-label="主题默认值代码"
            readonly
            rows="6"
            wrap="off"
            class="w-full rounded-control border border-default bg-background p-2 font-mono text-xs"
            :value="snippet"
          />
        </template>
      </section>
    </div>
    <template v-else>
      <div class="mx-4 mb-3"><ModeSwitch /></div>
      <VariableEditor
        :key="section"
        :in-lab="!embedded"
        :native="section === 2"
      />
    </template>
  </aside>
</template>
<style scoped>
/* 布局偏好抽屉由外层负责滚动，只有实验室使用独立的设置栏。 */
@media (min-width: 768px) {
  .lab-panel {
    display: flex;
    flex-direction: column;
    align-self: stretch;
    min-height: 0;
  }
  .lab-panel > :not(.basic) {
    flex-shrink: 0;
  }
  .lab-panel .basic {
    min-height: 0;
    overflow: auto;
    align-content: start;
    padding-top: 0.5rem;
  }
}
h3 {
  font-size: 1em;
  margin: 0 0 10px;
}
</style>
