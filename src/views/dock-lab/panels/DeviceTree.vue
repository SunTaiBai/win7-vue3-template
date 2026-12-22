<script setup lang="ts">
import { computed, ref } from 'vue'

import { useDockPanel } from '@/components/DockLayout'
import AppIcon from '@/components/icons/AppIcon.vue'

import { devices, useDevice, workshops } from '../devices'

const { publish } = useDockPanel<string>()
const device = useDevice()
const keyword = ref('')
const filtered = computed(() =>
  devices.filter((d) =>
    (d.name + d.zone + d.id).toLowerCase().includes(keyword.value.trim().toLowerCase()),
  ),
)
</script>

<template>
  <div class="lab-tree">
    <label>
      <AppIcon name="ion:search-outline" />
      <input
        v-model="keyword"
        placeholder="搜索设备名称、编号"
        aria-label="搜索设备"
      />
    </label>
    <template
      v-for="zone in workshops"
      :key="zone"
    >
      <details
        v-if="filtered.some((d) => d.zone === zone)"
        open
      >
        <summary>
          <AppIcon name="ion:folder-outline" />
          {{ zone }}
        </summary>
        <button
          v-for="d in filtered.filter((t) => t.zone === zone)"
          :key="d.id"
          type="button"
          :aria-pressed="d.id === device.id"
          @click="publish(d.id)"
        >
          <AppIcon
            :name="d.name.startsWith('风') ? 'ion:cog-outline' : 'ion:hardware-chip-outline'"
          />
          {{ d.name }}
          <i />
        </button>
      </details>
    </template>
    <p v-if="!filtered.length">未找到设备</p>
  </div>
</template>

<style scoped>
.lab-tree {
  padding: 12px;
}
.lab-tree label,
.lab-tree button {
  display: flex;
  align-items: center;
}
.lab-tree button .app-icon,
.lab-tree label .app-icon {
  margin-right: 8px;
}
.lab-tree label {
  border: 1px solid var(--dk-line);
  border-radius: var(--dk-radius);
  color: var(--dk-muted);
  padding: 5px 8px;
  margin-bottom: 10px;
}
input {
  background: none;
  outline: none;
  width: 100%;
  min-width: 0;
}
label:focus-within {
  border-color: var(--dk-blue);
}
summary {
  cursor: pointer;
  user-select: none;
  font-weight: 600;
}
.lab-tree summary {
  padding: 6px;
}
.lab-tree .app-icon {
  font-size: 1.3em;
}
summary .app-icon {
  color: var(--dk-blue);
  margin: 0 9px 0 5px;
}
.lab-tree button {
  padding: 6px 10px 6px 20%;
  width: 100%;
  border-radius: var(--dk-radius);
}
.lab-tree button:hover {
  background: var(--dk-soft);
}
.lab-tree button[aria-pressed='true'] {
  background: rgb(var(--color-selected));
  color: var(--dk-blue);
}
i {
  display: inline-block;
  width: 0.7em;
  height: 0.7em;
  border-radius: 50%;
  margin-right: 7px;
  background: #20aa45;
}
.lab-tree i {
  margin-left: auto;
  margin-right: 0;
}
</style>
