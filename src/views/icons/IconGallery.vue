<!--
  浏览离线图标并复制选中的图标名称。
  @author SGJ
-->
<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { NButton, NCard } from 'naive-ui'

import AppIcon from '@/components/icons/AppIcon.vue'
import IconBrowser from '@/components/icons/IconBrowser.vue'
import IconPicker from '@/components/icons/IconPicker.vue'
/** 当前选中的完整图标名。 */
const selected = ref('ion:layers-outline')
/** 用于从图标库返回工作台。 */
const router = useRouter()
/** 复制图标名称并反馈复制状态。 */
const { copy, copied } = useClipboard({ source: selected, legacy: true })
</script>
<template>
  <main class="gallery">
    <header>
      <NButton
        quaternary
        @click="router.push('/')"
      >
        ← 项目导航
      </NButton>
      <h1>离线图标</h1>
    </header>
    <NCard
      class="catalog"
      :content-style="{ display: 'flex', flexDirection: 'column', minHeight: '0' }"
    >
      <div class="preview">
        <AppIcon
          v-if="selected"
          :name="selected"
          :size="38"
        />
        <div class="choice"><IconPicker v-model:value="selected" /></div>
        <NButton
          type="primary"
          :disabled="!selected"
          @click="copy(selected)"
        >
          {{ copied ? '已复制' : '复制名称' }}
        </NButton>
      </div>
      <IconBrowser
        :value="selected"
        @select="selected = $event"
      />
    </NCard>
  </main>
</template>
<style scoped>
.gallery {
  max-width: 1480px;
  margin: auto;
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 20px clamp(10px, 3vw, 44px);
  box-sizing: border-box;
  gap: 16px;
}
header,
.preview {
  display: flex;
  gap: 16px;
  align-items: center;
}
h1 {
  font-size: 22px;
  font-weight: 600;
}
.catalog {
  flex: 1;
  min-height: 0;
  border-radius: 14px;
}
.preview {
  padding: 16px;
  background: rgb(var(--color-primary) / 7%);
  border-radius: 10px;
  margin-bottom: 20px;
  color: rgb(var(--color-accent));
}
.choice {
  flex: 1;
  min-width: 0;
}
@media (max-width: 540px) {
  .preview {
    flex-wrap: wrap;
    gap: 8px;
    padding: 10px;
  }
  .choice {
    flex-basis: 75%;
  }
}
</style>
