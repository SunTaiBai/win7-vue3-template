<script setup lang="ts">
import { NColorPicker, NSlider } from 'naive-ui'

import ModeSwitch from '@/components/common/ModeSwitch.vue'
import { useTheme } from '@/composables/useTheme'
import { presets } from '@/theme'
import { limits } from '@/theme/define'
const {
  preferences: p,
  tokens,
  setPreset,
  setRadius,
  setFontSize,
  setDensity,
  setPrimaryColor,
} = useTheme()
const densities = { compact: '紧凑', medium: '标准', loose: '宽松' }
const sliders = [
  { key: 'radius', name: '圆角', ...limits.radius, update: setRadius },
  { key: 'fontSize', name: '字号', ...limits.fontSize, update: setFontSize },
] as const
function changeHex(event: Event) {
  const field = event.target as HTMLInputElement
  setPrimaryColor(field.value)
  field.value = tokens.value.colors.primary
}
</script>
<template>
  <aside class="rounded-lg border border-default bg-surface">
    <h2 class="border-b border-default px-5 py-4">主题设置</h2>
    <div class="grid gap-6 p-5">
      <section>
        <h3>主题模式</h3>
        <ModeSwitch />
      </section>
      <section>
        <h3>预设主题</h3>
        <div class="flex flex-wrap gap-4 p-1">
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
        <h3>自定义主色</h3>
        <div class="control flex items-center gap-3 border border-default px-2">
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
        <h3>{{ s.name }}</h3>
        <div class="flex items-center gap-4">
          <NSlider
            :min="s.min"
            :max="s.max"
            :value="p[s.key]"
            @update:value="s.update"
          />
          <output class="rounded-control bg-hover px-3">{{ p[s.key] }}px</output>
        </div>
      </section>
      <section>
        <h3>密度</h3>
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
    </div>
  </aside>
</template>
<style scoped>
h3 {
  font-size: 1em;
  margin: 0 0 10px;
}
</style>
