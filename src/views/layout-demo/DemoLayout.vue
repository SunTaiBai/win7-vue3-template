<script setup lang="ts">
import './demo.css'

import BasicLayout from '@/layouts/BasicLayout.vue'

const config = { brand: { title: '园区运维中心' }, content: { keepAlive: true } }
const preferences = { allow: 'all', storageKey: 'jsj:layout-lab:v2' } as const
</script>
<template>
  <div class="demo-layout">
    <BasicLayout
      :config="config"
      :preferences="preferences"
    >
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
