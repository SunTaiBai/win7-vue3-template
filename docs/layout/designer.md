---
layout: page
sidebar: false
title: 布局设计器
description: 在真实路由中试用布局，双向编辑配置并导出项目文件。
---

<script setup>
import LayoutPreview from '../.vitepress/components/LayoutPreview.vue'
</script>

<main class="design-page">
  <div class="design-title">
    <h1>布局设计器</h1>
    <a href="./quick-start.html">路由接入指南 ↗</a>
  </div>
  <p>点“调整布局”实时修改，点带虚线的字段名查看 API。首次接入先添加父路由，以后只需替换 <code>src/config/layout.ts</code>。</p>
  <LayoutPreview designer />
</main>

<style scoped>
.design-page{max-width:1720px;margin:auto;padding:26px 2.6vw 40px;padding:26px clamp(12px,2.6vw,44px) 40px}
.design-title{display:grid;grid-template-columns:1fr auto;align-items:center;gap:12px}
.design-title h1{font-size:24px;line-height:1.5;font-weight:650}
.design-title a{font-size:14px;color:var(--vp-c-brand-1)}
.design-page p{margin-top:6px;font-size:14px;line-height:1.6;color:var(--vp-c-text-2)}
</style>
