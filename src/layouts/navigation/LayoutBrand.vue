<!--
  展示布局标识与标题，适配侧栏折叠状态。
  @author SGJ
-->
<script setup lang="ts">
import { inject } from 'vue'

import { lengthCss } from '../config'
import LayoutBackground from '../styles/LayoutBackground.vue'
import { layoutStyleKey } from '../styles/menu'

import type { Brand } from '../types'
defineProps<{
  /** 标题、标识及背景配置。 */
  brand: Brand
  /** 侧栏折叠时收起标题文字。 */
  collapsed?: boolean
}>()
const layout = inject(layoutStyleKey, undefined)
</script>
<template>
  <div
    v-if="brand.enabled !== false && brand.position !== false"
    class="jsj-brand"
    :title="brand.title"
    :style="{ width: collapsed ? '100%' : lengthCss(brand.width), height: lengthCss(brand.height) }"
  >
    <LayoutBackground
      :paint="layout?.brand.background"
      :background="brand.background"
    />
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
  background-color: var(--_jsj-brand-background, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  height: 100%;
  font-size: 18px;
  font-weight: 650;
  white-space: nowrap;
}
.jsj-brand > :deep(:not(.jsj-paint) + *) {
  margin-inline-start: var(--brand-gap, 10px);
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
