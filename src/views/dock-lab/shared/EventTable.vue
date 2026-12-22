<script setup lang="ts">
defineProps<{
  deviceName: string
  messageTitle: string
  rows: { time: string; message: string; level: string }[]
}>()
</script>

<template>
  <div class="lab-events">
    <table>
      <thead>
        <tr>
          <th>时间</th>
          <th>设备</th>
          <th>{{ messageTitle }}</th>
          <th>等级</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in rows"
          :key="row.time"
        >
          <td>{{ row.time }}</td>
          <td>{{ deviceName }}</td>
          <td>{{ row.message }}</td>
          <td>
            <i :data-level="row.level" />
            {{ row.level }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.lab-events {
  padding: 12px;
}
table {
  border-collapse: collapse;
  width: 100%;
  font-variant-numeric: tabular-nums;
}
td,
th {
  border: 1px solid var(--dk-line);
  padding: 7px 10px;
  text-align: left;
  white-space: nowrap;
}
th {
  background: var(--dk-soft);
  font-weight: 600;
}
i {
  display: inline-block;
  width: 0.7em;
  height: 0.7em;
  border-radius: 50%;
  margin-right: 7px;
  background: #20aa45;
}
i[data-level='严重'] {
  background: #e3423b;
}
i[data-level='重要'] {
  background: #ed8d11;
}
@media (max-width: 1100px) {
  td,
  th {
    padding: 3px 6px;
  }
}
</style>
