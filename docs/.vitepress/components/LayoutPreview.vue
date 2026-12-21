<!--
  使用真实业务页截图比较导航结构，只加载当前图片，文档无需启动业务服务。
  @author SGJ
-->
<script setup lang="ts">
import { computed, ref } from 'vue'

import { withBase } from 'vitepress'

import type { LayoutConfig } from '../../../src/layouts/types'

/** 截图和对应的布局差异放在一起，路由、插槽和权限由接入示例提供。 */
const examples = [
  {
    id: 'full',
    label: '通栏分离',
    note: '一级菜单放在通栏顶栏，左侧独立显示当前分支。使用品牌风格。',
    config: {
      mode: 'mixed',
      header: { placement: 'full' },
      sidebar: { detached: true },
      appearance: { preset: 'brand' },
    },
  },
  {
    id: 'sidebar',
    label: '侧边导航',
    note: '适合多层菜单。顶栏显示路径，收起侧栏可腾出更多空间。',
  },
  {
    id: 'horizontal',
    label: '顶部导航',
    note: '全部入口放在顶部，子菜单下拉展开，横向空间留给表格。',
  },
  {
    id: 'mixed',
    label: '混合导航',
    note: '顶部选择一级入口，左侧只展示该分支，标题留在侧栏顶部。',
  },
  {
    id: 'industrial',
    label: '工业布局',
    note: '标题居中，左右菜单自动分组。默认启用工业蓝深色主题并隐藏标签栏。',
  },
  {
    id: 'screen',
    label: '全屏内容',
    note: '隐藏顶栏、侧栏、标签栏和页脚，适合大屏。需要自行提供返回入口。',
  },
] as const
type Example = (typeof examples)[number]
const selected = ref<Example>(examples[0])
const source = computed(() => withBase(`/layout-demo/${selected.value.id}.png`))
const code = computed(() => {
  const item = selected.value
  const layout: LayoutConfig = {
    ...('config' in item ? item.config : { mode: item.id }),
    brand: { title: '园区运维中心' },
  }
  return `import type { LayoutConfig } from '@/layouts'\n\nconst config = ${JSON.stringify(
    layout,
    null,
    2,
  )} satisfies LayoutConfig`
})
const message = ref('')
const expanded = ref(false)
/** 切换后清除上一个示例的反馈。 */
function select(example: Example) {
  selected.value = example
  message.value = ''
}
/** 非安全上下文可能禁用剪贴板，保留可选中的完整代码。 */
async function copy() {
  try {
    await globalThis.navigator.clipboard.writeText(code.value)
    message.value = '已复制'
  } catch {
    expanded.value = true
    message.value = '请手动复制'
  }
}
</script>
<template>
  <div class="vp-raw preview">
    <div
      class="choices"
      role="group"
      aria-label="比较布局"
    >
      <button
        v-for="item in examples"
        :key="item.id"
        type="button"
        :aria-pressed="selected.id === item.id"
        @click="select(item)"
      >
        {{ item.label }}
      </button>
    </div>
    <a
      :href="source"
      target="_blank"
      rel="noopener"
      :aria-label="'在新标签页查看' + selected.label + '原图'"
    >
      <img
        :src="source"
        :alt="selected.label + '下的设备列表'"
        width="1248"
        height="555"
      />
    </a>
    <div class="description">
      <div aria-live="polite">{{ selected.note }}</div>
      <div class="actions">
        <button
          type="button"
          :aria-expanded="expanded"
          @click="expanded = !expanded"
        >
          {{ expanded ? '收起代码' : '查看代码' }}
        </button>
        <button
          class="primary"
          type="button"
          aria-live="polite"
          @click="copy"
        >
          {{ message || '复制配置' }}
        </button>
      </div>
    </div>
    <pre
      v-if="expanded"
      tabindex="0"
      >{{ code }}</pre
    >
  </div>
</template>
<style scoped>
.preview {
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  margin: 20px 0;
  background: var(--vp-c-bg);
}
.choices {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  padding: 6px;
  background: var(--vp-c-bg-soft);
  gap: 4px;
}
button {
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
  padding: 7px 2px;
  border-radius: 7px;
  color: var(--vp-c-text-2);
  cursor: pointer;
}
button:hover,
.actions button:first-child {
  color: var(--vp-c-brand-1);
}
.choices button[aria-pressed='true'] {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-bg);
  box-shadow: 0 1px 4px rgb(0 0 0 / 12%);
}
a,
img {
  display: block;
  width: 100%;
  height: auto;
  cursor: zoom-in;
}
a:focus-visible,
button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -2px;
}
.description {
  border-top: 1px solid var(--vp-c-divider);
  padding: 14px 16px;
  font-size: 14px;
  line-height: 23px;
  color: var(--vp-c-text-2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}
.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: none;
}
.primary {
  background: var(--vp-button-brand-bg);
  color: var(--vp-button-brand-text);
  padding: 6px 13px;
}
.primary:hover {
  background: var(--vp-button-brand-hover-bg);
  color: var(--vp-button-brand-hover-text);
}
pre {
  margin: 0;
  padding: 16px;
  overflow: auto;
  background: var(--vp-code-block-bg);
  color: var(--vp-c-text-1);
  font: 13px/1.65 var(--vp-font-family-mono);
}
@media (max-width: 680px) {
  .choices {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .description {
    display: grid;
    gap: 9px;
  }
  .actions {
    justify-content: space-between;
  }
}
</style>
