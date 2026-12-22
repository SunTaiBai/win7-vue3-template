<script setup lang="ts">
import { ref } from 'vue'

const tasks = ['检查水泵压力', '记录风机转速', '核对报警记录']
const done = ref<string[]>([])
</script>

<template>
  <div class="checklist">
    <strong>已完成 {{ done.length }} / {{ tasks.length }}</strong>
    <label
      v-for="task in tasks"
      :key="task"
    >
      <input
        v-model="done"
        type="checkbox"
        :value="task"
      />
      {{ task }}
    </label>
  </div>
</template>

<style scoped>
.checklist {
  padding: 16px;
}
label {
  display: flex;
  align-items: center;
  margin-top: 12px;
  cursor: pointer;
}
input {
  margin-right: 8px;
}
</style>
