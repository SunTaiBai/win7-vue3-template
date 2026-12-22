<script setup lang="ts">
import { computed } from 'vue'

import { useData, withBase } from 'vitepress'
import { VPLink } from 'vitepress/theme'

import type { DocsTheme } from './types'

const { theme, frontmatter } = useData<DocsTheme>()
const guides = computed(() => theme.value.sidebar.filter((group) => group.summary))
const references = computed(() =>
  theme.value.sidebar.filter((group) => group.items.some((item) => item.short)),
)
</script>

<template>
  <main class="docs-home">
    <header class="intro">
      <div>
        <h1>
          <span>Vue 3</span>
          业务开发模板
        </h1>
        <p>{{ frontmatter.description }}</p>
        <div class="actions">
          <VPLink
            href="/getting-started"
            class="primary"
          >
            快速开始
            <span
              class="vpi-arrow-right"
              aria-hidden="true"
            />
          </VPLink>
          <VPLink href="/layout/designer">
            <svg
              viewBox="0 0 24 24"
              class="topic-icon"
              aria-hidden="true"
            >
              <rect
                x="3"
                y="3"
                width="7"
                height="7"
                rx="1"
              />
              <rect
                x="14"
                y="3"
                width="7"
                height="7"
                rx="1"
              />
              <rect
                x="3"
                y="14"
                width="7"
                height="7"
                rx="1"
              />
              <rect
                x="14"
                y="14"
                width="7"
                height="7"
                rx="1"
              />
            </svg>
            布局设计器
          </VPLink>
        </div>
      </div>
      <img
        :src="withBase('/layout-layers.webp')"
        width="1774"
        height="887"
        alt=""
      />
    </header>

    <section>
      <h2>核心指南</h2>
      <div class="guides">
        <section
          v-for="group in guides"
          :key="group.id"
          class="guide"
        >
          <div class="topic">
            <svg
              class="topic-icon"
              :class="group.id"
              aria-hidden="true"
            >
              <use :href="`#topic-${group.id}`" />
            </svg>
            <div>
              <h3>{{ group.title }}</h3>
              <p>{{ group.summary }}</p>
            </div>
          </div>
          <ul>
            <li
              v-for="item in group.items.slice(0, 3)"
              :key="item.link"
            >
              <VPLink :href="item.link">
                {{ item.text }}
                <span
                  class="vpi-chevron-right"
                  aria-hidden="true"
                />
              </VPLink>
            </li>
          </ul>
        </section>
      </div>
    </section>

    <section>
      <h2>常用参考</h2>
      <div class="references">
        <section
          v-for="group in references"
          :key="group.id"
        >
          <h3>
            <svg
              class="topic-icon"
              aria-hidden="true"
            >
              <use :href="`#topic-${group.id}`" />
            </svg>
            {{ group.title }}
          </h3>
          <ul>
            <li
              v-for="item in group.items"
              :key="item.link"
            >
              <VPLink :href="item.link">{{ item.short ?? item.text }}</VPLink>
            </li>
          </ul>
        </section>
      </div>
    </section>
  </main>
</template>

<style scoped>
.docs-home {
  max-width: 1440px;
  padding: 0 32px 48px;
  margin: auto;
  --gap: 24px;
}
@supports (width: clamp(20px, 2.4vw, 34px)) {
  .docs-home {
    --gap: clamp(20px, 2.4vw, 34px);
  }
}

.intro {
  display: grid;
  grid-template-columns: 49% 51%;
  align-items: center;
  padding: 12px 0;
}
.intro > div {
  padding-left: var(--gap);
}
.intro img {
  width: 100%;
  height: auto;
}
h1,
h2,
h3 {
  font-weight: 700;
  line-height: 1.35;
}
h1 {
  font-size: 4.3vw;
  font-size: clamp(34px, 4.3vw, 64px);
  letter-spacing: -0.015em;
}
h1 span {
  margin-right: 0.08em;
  color: var(--vp-c-brand-1);
  font-size: 1.1em;
}
p {
  color: var(--vp-c-text-2);
  line-height: 1.75;
  text-wrap: balance;
}
.intro p {
  margin-top: 14px;
  font-size: 18px;
  font-size: clamp(16px, 1.4vw, 21px);
}
.actions,
.actions a,
.topic,
.references h3 {
  display: flex;
  align-items: center;
}
.actions {
  margin-top: 30px;
}
.actions a + a {
  margin-left: 16px;
}
.actions .topic-icon {
  margin-right: 10px;
}
.actions a {
  justify-content: center;
  min-height: 52px;
  padding: 0 28px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 9px;
  font-size: 17px;
  font-weight: 600;
  transition:
    background-color 0.18s,
    border-color 0.18s;
}
.actions a:hover {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-bg-soft);
}
.actions .primary {
  background: var(--vp-c-brand-3);
  border-color: transparent;
  color: white;
}
.actions .primary:hover {
  background: #0349be;
}
.actions .vpi-arrow-right {
  font-size: 21px;
  margin-left: 10px;
}

.docs-home > section {
  padding-top: 28px;
  border-top: 1px solid var(--vp-c-divider);
}
h2 {
  font-size: 28px;
  font-size: clamp(24px, 2.2vw, 32px);
  margin-bottom: 22px;
}
.guides {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin-bottom: var(--gap);
}
.guide {
  display: flex;
  flex-direction: column;
  padding: 8px var(--gap) 0;
}
.guide ul {
  margin-top: auto;
}
.guide:first-child {
  padding-left: 8px;
}
.guide:last-child {
  padding-right: 8px;
}
.guide + .guide {
  border-left: 1px solid var(--vp-c-divider);
}
.topic {
  margin-bottom: 20px;
}
.topic .topic-icon,
.references .topic-icon {
  margin-right: 16px;
  width: 64px;
  height: 64px;
  padding: 14px;
  border-radius: 12px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
.topic .dock {
  color: var(--doc-teal);
  background: var(--doc-teal-bg);
}
.topic .theme {
  color: var(--doc-purple);
  background: var(--doc-purple-bg);
}
.topic h3 {
  font-size: 21px;
  font-size: clamp(20px, 1.6vw, 24px);
}
.topic p {
  font-size: 15px;
  margin-top: 6px;
}
.guide li + li {
  border-top: 1px solid var(--vp-c-divider);
}
.guide a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 46px;
  gap: 8px;
  color: var(--vp-c-brand-1);
  font-size: 17px;
  font-weight: 500;
}
.guide .vpi-chevron-right {
  color: var(--vp-c-text-2);
  transition: transform 0.18s;
}
.guide a:hover,
.references a:hover {
  color: var(--vp-c-brand-2);
  text-decoration: underline;
  text-underline-offset: 4px;
}
.guide a:hover span {
  transform: translateX(3px);
  color: currentColor;
}

.references {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}
.references section {
  display: flex;
  align-items: center;
  padding: 14px 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
}
.references h3 {
  flex: none;
  margin-right: 24px;
  font-size: 19px;
}
.references .topic-icon {
  width: 42px;
  height: 42px;
  border-radius: 8px;
  padding: 8px;
}
.references ul {
  display: flex;
  flex-wrap: wrap;
  margin: -2px -8px;
  font-size: 15px;
  color: var(--vp-c-text-2);
}
.references a {
  display: block;
  padding: 6px 0;
  margin: 2px 8px;
}

@media (max-width: 1199px) {
  .intro {
    padding: 28px 0;
  }
  .intro > div {
    padding: 0;
  }
  .topic .topic-icon {
    margin-right: 12px;
    width: 46px;
    height: 46px;
    padding: 10px;
  }
  .topic p {
    font-size: 14px;
  }
  .references section {
    flex-direction: column;
    align-items: flex-start;
  }
  .references h3 {
    margin: 0 0 8px;
  }
}
@media (max-width: 959px) {
  .intro {
    grid-template-columns: 56% 44%;
  }
  .intro p {
    max-width: 21em;
  }
  .actions a {
    min-height: 44px;
    padding: 0 16px;
    font-size: 15px;
  }
  .topic {
    flex-direction: column;
    align-items: flex-start;
  }
  .topic .topic-icon {
    margin: 0 0 12px;
  }
  .guide a {
    font-size: 15px;
  }
  .references ul {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    width: 100%;
  }
}
@media (max-width: 767px) {
  .docs-home {
    padding: 0 20px 32px;
  }
  .intro {
    display: flex;
    flex-direction: column;
    padding: 32px 0 10px;
    text-align: center;
  }
  h1 {
    font-size: 32px;
    font-size: clamp(26px, 8vw, 38px);
  }
  .intro p {
    max-width: 20em;
    margin: 12px auto 20px;
  }
  .actions {
    margin: 0;
    justify-content: center;
  }
  .actions a + a {
    margin-left: 10px;
  }
  .actions .topic-icon {
    margin-right: 6px;
  }
  .actions .vpi-arrow-right {
    margin-left: 6px;
  }
  .actions a {
    padding: 0 12px;
  }
  .intro img {
    max-width: 380px;
    margin-top: 16px;
  }
  .guides,
  .references {
    grid-template-columns: 1fr;
    gap: 18px;
  }
  .docs-home > section {
    padding-top: 22px;
  }
  .guides .guide {
    border: 0;
    padding: 0;
  }
  .topic {
    flex-direction: row;
    align-items: center;
    margin-bottom: 8px;
  }
  .topic .topic-icon {
    margin: 0 12px 0 0;
  }
  .topic p {
    margin-top: 2px;
  }
  .guide a {
    min-height: 44px;
    font-size: 16px;
  }
}
</style>
