<script setup lang="ts">
import './demo.css'

import { computed, ref } from 'vue'

import BaseIcon from '@/core/components/BaseIcon.vue'
import { industrial } from '@/layout-presets/industrial'
import BasicLayout from '@/layouts/BasicLayout.vue'
import { mergeLayoutConfig } from '@/layouts/config'

import type { LayoutMenuItem } from '@/layouts/types'

function iconName({ item }: { item?: LayoutMenuItem }) {
  const icon = item?.icon
  return icon === 'system' || icon === 'light' || icon === 'open' ? icon : 'layers'
}

const top = ref(false)
const config = computed(() =>
  mergeLayoutConfig(top.value ? industrial : {}, {
    brand: { title: '园区运维中心' },
    content: { keepAlive: true },
    tabbar: { enabled: true },
  }),
)
</script>
<template>
  <div class="demo-layout">
    <BasicLayout :config="config">
      <template #icon="scope">
        <BaseIcon :name="iconName(scope)" />
      </template>
      <template
        v-if="!top"
        #toolbar
      >
        <button
          class="demo-button"
          @click="top = true"
        >
          切换工业布局
        </button>
      </template>
      <template
        v-if="top"
        #footer
      >
        <div class="demo-footer">
          <button
            class="demo-button"
            @click="top = false"
          >
            切换后台布局
          </button>
        </div>
      </template>
    </BasicLayout>
  </div>
</template>
