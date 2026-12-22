<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'

interface Entry {
  id: string
  kind: string
  name: string
  signature: string
  description: string
  text: string
}

const root = ref<HTMLElement>()
const input = ref<HTMLInputElement>()
const listId = useId()
const query = ref('')
const active = ref(0)
const entries = shallowRef<Entry[]>([])

// initialLayout、initial-layout 和 initial layout 都能找到同一项。
function normalize(value: string) {
  return value.toLowerCase().replace(/[\s_\-()]/g, '')
}

onMounted(() => {
  // 直接索引已渲染的 Markdown 表格，不维护第二份接口清单。
  const article = root.value?.closest<HTMLElement>('.vp-doc')
  if (!article) return
  const rows = article.querySelectorAll<HTMLTableRowElement>('tbody tr[id]')
  entries.value = Array.from(rows, (row) => {
    const [kind, ...key] = row.id.split('-')
    return {
      id: row.id,
      kind: kind ?? '',
      name: normalize(key.join('')),
      signature: row.cells[0]?.textContent ?? '',
      description: row.cells[1]?.textContent ?? '',
      text: normalize(row.id + row.textContent),
    }
  })
  article.addEventListener('click', focusRow)
})
onBeforeUnmount(() => {
  root.value?.closest<HTMLElement>('.vp-doc')?.removeEventListener('click', focusRow)
})

// VitePress 更新哈希并滚动后，键盘和读屏也要从目标行继续。
function focusRow(event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const anchor =
    event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]')
  if (!anchor) return
  const row = document.getElementById(decodeURIComponent(anchor.hash.slice(1)))
  if (row instanceof HTMLTableRowElement) row.focus({ preventScroll: true })
}

const term = computed(() => normalize(query.value))
const matches = computed(() => {
  const key = term.value
  if (!key) return []
  const rank = (entry: Entry) => {
    if (entry.name === key) return 0
    if (entry.name.startsWith(key)) return 1
    if (entry.name.includes(key)) return 2
    return 3
  }
  return entries.value.filter((entry) => entry.text.includes(key)).sort((a, b) => rank(a) - rank(b))
})
watch(term, () => {
  active.value = 0
  const results = document.getElementById(listId)
  if (results) results.scrollTop = 0
})

function clear() {
  query.value = ''
  input.value?.focus()
}

function handleKey(event: KeyboardEvent) {
  if (event.isComposing || !matches.value.length) return
  if (event.key === 'Enter') {
    event.preventDefault()
    document.getElementById(`${listId}-${active.value}`)?.click()
  }
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault()
    const n = matches.value.length
    const step = event.key === 'ArrowUp' ? -1 : 1
    active.value = (active.value + step + n) % n
    document.getElementById(`${listId}-${active.value}`)?.scrollIntoView({ block: 'nearest' })
  }
}
</script>

<template>
  <div
    ref="root"
    class="api-finder"
  >
    <div class="search-box">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle
          cx="10"
          cy="10"
          r="6.8"
        />
        <path d="M15 15l6 6" />
      </svg>
      <input
        ref="input"
        v-model="query"
        type="text"
        role="combobox"
        aria-label="搜索 DockLayout 接口"
        aria-autocomplete="list"
        :aria-expanded="!!matches.length"
        :aria-controls="listId"
        :aria-activedescendant="matches.length ? `${listId}-${active}` : undefined"
        placeholder="搜索 API，如 openWindow、联动"
        autocomplete="off"
        spellcheck="false"
        @keydown="handleKey"
        @keydown.esc="clear"
      />
      <button
        v-if="query"
        type="button"
        aria-label="清除搜索"
        @click="clear"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M6 18L18 6" />
        </svg>
      </button>
    </div>
    <div
      v-if="term"
      class="summary"
      role="status"
    >
      <template v-if="matches.length">{{ matches.length }} 项匹配，点击或按回车定位</template>
      <template v-else>未找到匹配项。试试「停靠」「副屏」或方法名。</template>
    </div>
    <div
      v-show="matches.length"
      :id="listId"
      role="listbox"
      aria-label="匹配的接口"
      class="results"
    >
      <a
        v-for="(entry, i) in matches"
        :id="`${listId}-${i}`"
        :key="entry.id"
        :href="'#' + entry.id"
        role="option"
        tabindex="-1"
        :aria-selected="i === active"
        @mousemove="active = i"
      >
        <span class="kind">{{ entry.kind }}</span>
        <span class="description">
          <strong>{{ entry.signature }}</strong>
          {{ entry.description }}
        </span>
      </a>
    </div>
  </div>
</template>

<style scoped>
.api-finder {
  margin: 20px 0;
  color: var(--vp-c-text-2);
  font-size: 14px;
  line-height: 1.6;
}
.search-box {
  display: flex;
  align-items: center;
  padding: 0 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}
.search-box:focus-within {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-bg);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}
.search-box input {
  flex: 1;
  min-width: 0;
  padding: 10px;
  color: var(--vp-c-text-1);
  line-height: 22px;
}
.search-box input::placeholder {
  color: var(--vp-c-text-2);
}
.search-box svg {
  width: 18px;
  height: 18px;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  fill: none;
}
.search-box button {
  padding: 6px;
  margin-right: -6px;
}
.search-box button:hover {
  color: var(--vp-c-brand-1);
}
.summary {
  font-size: 13px;
  margin: 10px 0 6px;
}
.results {
  max-height: 288px;
  overflow-y: auto;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}
.results a {
  display: flex;
  padding: 10px 12px;
  font-weight: 400;
  color: var(--doc-ink);
  text-decoration: none;
}
.results a + a {
  border-top: 1px solid var(--vp-c-divider);
}
.results a[aria-selected='true'] {
  background: var(--vp-c-brand-soft);
}
.kind {
  margin-right: 12px;
  font-size: 13px;
  white-space: nowrap;
  color: var(--vp-c-text-2);
}
.description {
  overflow-wrap: break-word;
  min-width: 0;
}
.description strong {
  margin-right: 10px;
  color: var(--vp-c-brand-1);
  font: 600 13px/1.6 var(--vp-font-family-mono);
}
@media (max-width: 600px) {
  .search-box input {
    font-size: 13px;
  }
  .description strong {
    display: block;
  }
}
</style>
