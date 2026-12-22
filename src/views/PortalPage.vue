<!--
  工作台首页，提供各功能入口与明暗切换。
  @author SGJ
-->
<script setup lang="ts">
import { RouterLink } from 'vue-router'

import BaseIcon from '@/core/components/BaseIcon.vue'
import { useTheme } from '@/core/composables/useTheme'
/** 首页当前明暗状态及切换入口。 */
const { dark, setMode } = useTheme()
/** 首页入口列表，开发环境额外展示演示工具。 */
const links = [
  {
    path: '/theme',
    title: '主题实验室',
    description: '调整配色、圆角和密度，查看组件效果。',
    art: 'palette',
  },
]
if (import.meta.env.DEV) {
  links.push(
    {
      path: '/layout',
      title: '布局实验室',
      description: '体验菜单和标签页，打开偏好设置实时调整布局。',
      art: 'studio',
    },
    {
      path: '/dock',
      title: '拖拽布局实验室',
      description: '组合悬浮窗口、拖动交点分屏，保存个人工作台。',
      art: 'dock',
    },
    {
      path: '/icons',
      title: '离线图标',
      description: '搜索本地图标，预览样式并复制菜单图标名称。',
      art: 'icons',
    },
  )
}
</script>
<template>
  <div class="portal">
    <header>
      <div class="wrap">
        <strong>
          <BaseIcon name="layers" />
          JSJ 工作台
        </strong>
        <button
          :aria-label="dark ? '切换浅色' : '切换深色'"
          @click="setMode(dark ? 'light' : 'dark')"
        >
          <BaseIcon :name="dark ? 'light' : 'dark'" />
        </button>
      </div>
    </header>
    <main class="wrap">
      <h1>项目导航</h1>
      <nav>
        <RouterLink
          v-for="link in links"
          :key="link.path"
          :to="link.path"
        >
          <div
            class="art"
            :class="link.art"
            aria-hidden="true"
          >
            <div
              v-if="link.art === 'palette'"
              class="swatches"
            >
              <i
                v-for="n in 5"
                :key="n"
                :style="{ '--n': n }"
              />
            </div>
            <div
              v-else-if="link.art === 'icons'"
              class="tiles"
            >
              <BaseIcon
                v-for="name in ['layers', 'light', 'system', 'open'] as const"
                :key="name"
                :name="name"
              />
            </div>
            <div
              v-else
              class="window"
            >
              <div class="rail">
                <b />
                <b />
                <b />
              </div>
              <div class="sheet">
                <b />
                <b />
                <b />
              </div>
              <div class="sliders">
                <b />
                <b />
                <b />
              </div>
            </div>
          </div>
          <section>
            <h2>
              {{ link.title }}
              <span>→</span>
            </h2>
            <p>{{ link.description }}</p>
          </section>
        </RouterLink>
      </nav>
    </main>
  </div>
</template>
<style scoped>
.portal {
  min-height: 100vh;
  background: rgb(var(--color-foreground) / 0.028);
}
.wrap {
  width: 90%;
  max-width: 1080px;
  margin: auto;
}
header {
  background: rgb(var(--color-surface));
  border-bottom: 1px solid rgb(var(--color-default));
}
header .wrap,
strong,
button {
  display: flex;
  align-items: center;
}
header .wrap {
  height: 66px;
  justify-content: space-between;
}
strong {
  font-size: 18px;
}
strong svg {
  margin-right: 10px;
}
strong svg,
h2 span {
  color: rgb(var(--color-accent));
}
button {
  padding: 9px;
  border-radius: 8px;
}
button:hover {
  background: rgb(var(--color-hover));
}
main {
  padding: 10vh 0;
  padding: clamp(42px, 10vh, 110px) 0;
}
h1 {
  font-size: 30px;
  margin-bottom: 26px;
}
nav {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(238px, 1fr));
  gap: 22px;
}
@media (max-width: 265px) {
  nav {
    grid-template-columns: minmax(0, 1fr);
  }
}
a {
  color: inherit;
  text-decoration: none;
}
nav a {
  background: rgb(var(--color-surface));
  border: 1px solid rgb(var(--color-default));
  border-radius: 16px;
  overflow: hidden;
  transition:
    box-shadow 0.2s,
    border-color 0.2s;
}
nav a:hover {
  border-color: rgb(var(--color-primary));
  box-shadow: 0 10px 32px rgb(var(--color-primary) / 0.1);
}
section {
  padding: 22px 24px 28px;
}
h2 {
  font-size: 19px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
p {
  color: rgb(var(--color-secondary));
  margin-top: 8px;
  line-height: 1.8;
}
.art {
  height: 194px;
  display: grid;
  place-items: center;
  background: #e5edff;
  --paint: #3c68df;
}
.palette {
  background: #eee9ff;
}
.dock {
  background: #ffefdf;
  --paint: #d5732b;
}
.dock .window {
  transform: rotate(5deg);
}
.dock .sliders {
  background: #ffefdf;
  border: 3px solid white;
  width: 38%;
  height: 80%;
  transform: translateY(24px);
  box-shadow: 0 4px 14px #472b2026;
}
.icons {
  background: #def6f2;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(2, 54px);
  gap: 8px;
  transform: rotate(-8deg);
}
.tiles svg {
  width: 54px;
  height: 54px;
  padding: 12px;
  background: white;
  color: #0b8880;
  border-radius: 12px;
  box-shadow: 0 5px 14px #1359521f;
}
.swatches {
  height: 104px;
  width: 172px;
  border: 7px solid white;
  display: flex;
  transform: rotate(-9deg);
  background: #fff;
}
.swatches,
.window {
  border-radius: 11px;
  overflow: hidden;
  box-shadow: 0 10px 22px #31448720;
}
i {
  flex: 1;
  background: hsl(calc(221 + var(--n) * 9), 80%, calc(36% + var(--n) * 10%));
}
.window {
  display: flex;
  width: 202px;
  height: 118px;
  background: white;
  padding: 8px;
  gap: 7px;
}
.rail {
  width: 21%;
  background: var(--paint);
  border-radius: 5px;
  padding: 14px 5px;
}
b {
  display: block;
  height: 5px;
  background: #ffffffab;
  margin-bottom: 9px;
  border-radius: 3px;
}
.sheet {
  flex: 1;
  padding-top: 5px;
}
.sheet b {
  background: #e4eaff;
  height: 21px;
}
.sheet b:first-child {
  width: 58%;
  height: 7px;
  background: var(--paint);
}
.sheet b:last-child {
  height: 50px;
  background: repeating-linear-gradient(#e8ecf7 0 5px, white 5px 13px);
}
.sliders {
  width: 24%;
  padding: 16px 3px;
  border-left: 1px solid #eee;
}
.sliders b {
  background: #adbef6;
  position: relative;
  margin: 5px 0 15px;
  height: 3px;
}
.sliders b:after {
  content: '';
  position: absolute;
  left: 20%;
  top: -3px;
  background: var(--paint);
  width: 9px;
  height: 9px;
  border-radius: 50%;
}
.sliders b:nth-child(2):after {
  left: 70%;
}
</style>
