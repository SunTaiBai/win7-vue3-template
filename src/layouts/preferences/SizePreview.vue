<script setup lang="ts">
import { useWindowSize } from '@vueuse/core'
import { computed, ref } from 'vue'

import { NModal } from 'naive-ui'
const show = defineModel<boolean>('show')
const size = ref('1366×768')
const { width, height } = useWindowSize()
const w = computed(() => Number(size.value.split('×')[0])),
  h = computed(() => Number(size.value.split('×')[1]))
const ratio = computed(() =>
  Math.min(1, (width.value - 44) / w.value, (height.value - 108) / h.value),
)
const url = location.href
</script>
<template>
  <NModal v-model:show="show">
    <div class="size-preview">
      <header>
        分辨率预览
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
        <button @click="show = false">关闭</button>
      </header>
      <div :style="{ width: w * ratio + 'px', height: h * ratio + 'px' }">
        <iframe
          name="jsj-size-preview"
          title="分辨率预览"
          :src="url"
          :width="w"
          :height="h"
          :style="{ transform: 'scale(' + ratio + ')' }"
        />
      </div>
    </div>
  </NModal>
</template>
<style scoped>
.size-preview {
  background: rgb(var(--color-surface));
  color: rgb(var(--color-foreground));
  border-radius: 10px;
  padding: 14px;
  overflow: hidden;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}
iframe {
  border: none;
  transform-origin: top left;
}
select {
  color: inherit;
  background: inherit;
}
</style>
