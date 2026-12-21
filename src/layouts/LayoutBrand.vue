<!--
  展示布局标识与标题，适配侧栏折叠状态。
  @author SGJ
-->
<script setup lang="ts">
import { lengthCss } from './config'
import LayoutBackground from './LayoutBackground.vue'

import type { Brand } from './types'
defineProps<{
  /** 标题、标识及背景配置。 */
  brand: Brand
  /** 侧栏折叠时收起标题文字。 */
  collapsed?: boolean
}>()
</script>
<template>
  <div
    v-if="brand.enabled !== false && brand.position !== false"
    class="jsj-brand"
    :title="brand.title"
    :style="{ width: collapsed ? '100%' : lengthCss(brand.width), height: lengthCss(brand.height) }"
  >
    <LayoutBackground :background="brand.background" />
    <slot>
      <img
        v-if="brand.logo"
        :src="brand.logo"
        alt=""
      />
      <slot
        v-else
        name="logo"
      />
      <span
        v-if="!collapsed || (!brand.logo && !$slots.logo)"
        :style="{
          color: brand.text?.color,
          fontWeight: brand.text?.fontWeight,
          fontSize: lengthCss(brand.text?.fontSize),
          letterSpacing: lengthCss(brand.text?.letterSpacing),
          transform: `translate(${lengthCss(brand.text?.offsetX) ?? '0'},${lengthCss(brand.text?.offsetY) ?? '0'})`,
        }"
      >
        {{ collapsed ? brand.title?.slice(0, 1) : brand.title }}
      </span>
    </slot>
  </div>
</template>
<style scoped>
.jsj-brand {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-width: 0;
  height: 100%;
  font-size: 18px;
  font-weight: 650;
  white-space: nowrap;
}
img {
  max-height: 80%;
  width: 30px;
  object-fit: contain;
}
span {
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
