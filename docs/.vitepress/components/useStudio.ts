/**
 * @file 管理文档设计稿与隔离预览之间的同步。只有外部输入才重新装载布局。
 * @author SGJ
 */
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'

import { layoutFile, snapshot } from '../../../src/layouts/preferences/editor/transfer'
import { parseProject } from './validation'

import type { LayoutProject } from '../../../src/layouts/project'
import type { LayoutMenuItem, LayoutMode } from '../../../src/layouts/types'

/** 嵌入示例和完整设计器各自维护独立会话。 */
export function useStudio(initial: LayoutProject) {
  const frame = ref<Pick<HTMLIFrameElement, 'contentWindow'>>()
  const menus = shallowRef<LayoutMenuItem[]>([])
  const project = shallowRef(initial)
  const design = ref(true)
  const ready = ref(false)
  const validating = ref(false)
  const error = ref('')
  const query = ref('')
  const tab = ref('layout.ts')
  const full = ref(false)
  const currentOnly = ref(false)
  const draft = ref(JSON.stringify(initial, null, 2))
  const mode = computed(() => project.value.mode ?? 'sidebar')
  const code = computed(() =>
    layoutFile(snapshot(project.value, undefined, full.value, currentOnly.value)),
  )
  const previous = ref(code.value)
  let revision = 0
  let focusAfterMount: string | undefined
  let connected = false
  let timer: ReturnType<typeof setTimeout>
  let editId = 0

  function cancelValidation() {
    clearTimeout(timer)
    editId++
    validating.value = false
  }

  /** 只发往本示例自己的同源窗口。 */
  function send(type: string, key?: string) {
    frame.value?.contentWindow?.postMessage(
      {
        channel: 'jsj-layout',
        revision,
        type,
        key,
        ...(type === 'render' ? { project: project.value, design: design.value } : {}),
      },
      location.origin,
    )
  }
  function render() {
    if (!connected) return
    ready.value = false
    revision++
    send('render')
  }
  /** 避免回送抽屉的编辑消息，保留聚焦、拖动和撤销历史。 */
  function change(next: LayoutProject, source: 'visual' | 'json' | 'external' = 'external') {
    previous.value = code.value
    project.value = next
    if (source !== 'json') {
      cancelValidation()
      error.value = ''
      draft.value = JSON.stringify(next, null, 2)
    }
    if (source !== 'visual') render()
  }
  function message(event: MessageEvent) {
    if (
      event.origin !== location.origin ||
      event.source !== frame.value?.contentWindow ||
      event.data?.channel !== 'jsj-layout'
    )
      return
    const { type, revision: id, value } = event.data
    if (type === 'ready') {
      connected = true
      render()
      return
    }
    if (id !== revision) return
    if (type === 'mounted') {
      menus.value = value
      ready.value = true
      if (focusAfterMount !== undefined) send('focus', focusAfterMount)
      focusAfterMount = undefined
    } else if (design.value && type === 'change') change(value, 'visual')
    else if (design.value && type === 'inspect') {
      query.value = value
      tab.value = '字段 API'
    }
  }
  onMounted(() => window.addEventListener('message', message))
  onUnmounted(() => {
    cancelValidation()
    window.removeEventListener('message', message)
  })
  /** 切换交付体验时剥离沙盒权限，不回写测试用户的操作。 */
  function toggleDesign() {
    design.value = !design.value
    render()
  }
  function locate(key = '', target = mode.value) {
    if (!design.value || target !== mode.value || !ready.value) {
      focusAfterMount = key
      design.value = true
      change({ ...project.value, mode: target })
    } else send('focus', key)
  }
  /** 导入或编辑失败时保留文本和最后一次成功预览。 */
  function edit(text: string, immediate = false) {
    cancelValidation()
    const id = editId
    draft.value = text
    async function apply() {
      validating.value = true
      try {
        // 仅编辑 JSON 时才需要 TypeScript 生成的类型图。等待期间可能已切换模式或再次输入。
        const { data: rules } = await import('./layout.data')
        if (id !== editId) return
        const next = parseProject(text, rules)
        error.value = ''
        change(next, 'json')
      } catch (cause) {
        if (id === editId) error.value = cause instanceof Error ? cause.message : 'JSON 格式错误'
      } finally {
        if (id === editId) validating.value = false
      }
    }
    if (immediate) void apply()
    else timer = setTimeout(() => void apply(), 350)
  }
  function setMode(next: LayoutMode) {
    if (next !== mode.value) change({ ...project.value, mode: next })
  }
  function reset() {
    design.value = true
    full.value = currentOnly.value = false
    change(initial)
  }
  return {
    frame,
    menus,
    project,
    mode,
    full,
    currentOnly,
    tab,
    query,
    design,
    ready,
    validating,
    error,
    code,
    previous,
    draft,
    edit,
    change,
    setMode,
    toggleDesign,
    locate,
    reset,
  }
}
