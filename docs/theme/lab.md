---
layout: page
sidebar: false
title: 主题实验室
description: 在文档中试调真实组件，复制默认主题或导出高级变量。
---

<script setup>
import { withBase } from 'vitepress'
import PreviewFrame from '../.vitepress/components/PreviewFrame.vue'
</script>

<main class="theme-lab">
  <div class="lab-tools">
    <h1>在线调试</h1>
    <p>刷新或离开会丢失试调结果，请先复制默认值或导出变量。</p>
    <a href="../theme-guide.html" target="_blank" rel="noopener">调试与发布 ↗</a>
    <a href="./api.html" target="_blank" rel="noopener">主题 API ↗</a>
  </div>
  <PreviewFrame class="lab-preview" title="交互式主题调试" label="主题实验室" :src="withBase('/theme-preview/index.html')" />
</main>

<style scoped>
.theme-lab {
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--vp-nav-height));
  height: calc(100dvh - var(--vp-nav-height));
  min-height: 480px;
}
.lab-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 18px;
  padding: 12px 3%;
  font-size: 14px;
  border-bottom: 1px solid var(--vp-c-divider);
}
h1 { font-size: 18px; font-weight: 600; }
p { flex: 1 1 350px; color: var(--vp-c-text-2); }
a { color: var(--vp-c-brand-1); }
.lab-preview { flex: 1; }
@media (max-width: 700px) {
  p { order: 1; font-size: 12px; }
  .lab-tools { gap: 4px 12px; padding-block: 8px; }
}
</style>
