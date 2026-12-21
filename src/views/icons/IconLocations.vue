<!--
  开发服务返回的源码行号和片段。点击本地文件路径交给 VS Code 定位。
  @author SGJ
-->
<script setup lang="ts">
import type { IconSite } from '#/icon-analysis'
defineProps<{ sites: IconSite[] }>()
</script>
<template>
  <ul class="locations">
    <li
      v-for="site in sites"
      :key="site.editor"
    >
      <a
        :href="site.editor"
        title="在 VS Code 中定位"
      >
        {{ site.file }}:{{ site.line }}:{{ site.column }}
      </a>
      <code>{{ site.snippet }}</code>
    </li>
  </ul>
</template>
<style scoped>
.locations {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
  color: rgb(var(--color-secondary));
}
li {
  margin-top: 10px;
  overflow-wrap: anywhere;
}
a {
  color: rgb(var(--color-accent));
  text-decoration: none;
}
a:hover {
  text-decoration: underline;
}
code {
  display: block;
  padding: 7px 10px;
  margin-top: 5px;
  border-radius: var(--radius);
  background: rgb(var(--color-background));
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
