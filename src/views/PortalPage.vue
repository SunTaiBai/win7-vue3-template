<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'

import BaseIcon from '@/core/components/BaseIcon.vue'
import { useTheme } from '@/core/composables/useTheme'
const router = useRouter()
const { dark, setMode } = useTheme()
const links = [
  {
    path: '/theme',
    title: '主题实验室',
    description: '调整配色、圆角和密度，查看组件效果。',
    art: 'palette',
  },
  {
    path: '/layout-studio',
    title: '布局工作台',
    description: '调整导航、标题和背景，实时查看页面变化。',
    art: 'studio',
  },
  {
    path: '/layout-demo',
    title: '布局演示',
    description: '体验当前布局，切换菜单和多标签页。',
    art: 'demo',
  },
].filter((item) => router.getRoutes().some((r) => r.path === item.path))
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
              <div
                v-if="link.art === 'studio'"
                class="sliders"
              >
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
      <RouterLink
        v-if="links.some((l) => l.art === 'demo')"
        class="guide"
        to="/layout-demo/guide"
      >
        <BaseIcon name="open" />
        了解如何接入布局和子路由
      </RouterLink>
    </main>
  </div>
</template>
<style scoped>
.portal {
  min-height: 100vh;
  background: rgb(var(--color-foreground) / 0.028);
}
.wrap {
  width: min(1080px, 90%);
  margin: auto;
}
header {
  background: rgb(var(--color-surface));
  border-bottom: 1px solid rgb(var(--color-default));
}
header .wrap,
strong,
button,
.guide {
  display: flex;
  align-items: center;
  gap: 10px;
}
header .wrap {
  height: 66px;
  justify-content: space-between;
}
strong {
  font-size: 18px;
}
strong svg,
.guide,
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
  padding: clamp(42px, 10vh, 110px) 0;
}
h1 {
  font-size: 30px;
  margin-bottom: 26px;
}
nav {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(290px, 100%), 1fr));
  gap: 22px;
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
.guide {
  width: fit-content;
  margin-top: 30px;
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
.demo {
  background: #def4ef;
  --paint: #13786e;
}
.demo .window {
  position: relative;
  padding-top: 32px;
}
.demo .window:before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 23px;
  background: #134b55;
}
.demo .rail {
  background: #b6e5df;
}
.demo .sheet b:nth-child(2) {
  background: #d6f5ef;
}
</style>
