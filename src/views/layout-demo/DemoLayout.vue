<script setup lang="ts">
import './demo.css'

import BaseIcon from '@/core/components/BaseIcon.vue'
import BasicLayout from '@/layouts/BasicLayout.vue'

import type { LayoutMenuItem } from '@/layouts/types'
const config = { brand: { title: '园区运维中心' }, content: { keepAlive: true } }
const preferences = { allow: 'all', storageKey: 'jsj:layout-lab:v2' } as const
function iconName({ item }: { item?: LayoutMenuItem }) {
  const icon = item?.icon
  return icon === 'system' || icon === 'light' || icon === 'open' ? icon : 'layers'
}
</script>
<template>
  <div class="demo-layout">
    <BasicLayout
      :config="config"
      :preferences="preferences"
    >
      <template #icon="scope"><BaseIcon :name="iconName(scope)" /></template>
      <template #sidebar-logo>
        <img
          src="/layers.svg"
          width="28"
          height="28"
          alt=""
        />
      </template>
    </BasicLayout>
  </div>
</template>
