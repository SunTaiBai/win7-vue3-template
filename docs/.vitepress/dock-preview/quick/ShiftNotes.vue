<script setup lang="ts">
import { ref } from 'vue'
const notes = ref('')
</script>

<template>
  <label>
    <strong>本班备注</strong>
    <textarea
      v-model="notes"
      rows="4"
      placeholder="记录需要下一班跟进的事项"
    />
  </label>
</template>

<style scoped>
label {
  display: block;
  padding: 16px;
}
textarea {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin-top: 12px;
  padding: 8px 10px;
  resize: vertical;
  line-height: 1.6;
  color: inherit;
  background: transparent;
  border: 1px solid var(--dk-line);
  border-radius: 5px;
}
</style>
