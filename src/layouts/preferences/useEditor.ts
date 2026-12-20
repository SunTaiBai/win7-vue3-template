import { computed, ref, shallowRef } from 'vue'

import { readImport, updateValue } from './editor'

import type { LayoutConfig, LayoutMode } from '../types'
import type { access, Draft } from './access'
import type { Field } from './fields'
export function useEditor(
  props: { draft: Draft; policy: ReturnType<typeof access>; config: LayoutConfig },
  update: (draft: Draft | null) => void,
  showCode: () => void,
) {
  const notice = ref('')
  const mode = computed(() => props.config.mode ?? 'sidebar')
  const can = (key: string) => props.policy.can(key)
  const past = shallowRef<Draft[]>([]),
    future = shallowRef<Draft[]>([])
  function commit(draft: Draft) {
    past.value = [...past.value.slice(-29), props.draft]
    future.value = []
    notice.value = ''
    update(draft)
  }
  function replace(config: LayoutConfig) {
    const key = config.mode ?? mode.value
    commit({ mode: key, configs: { ...props.draft.configs, [key]: config } })
  }
  function changeMode(key: LayoutMode) {
    if (key !== mode.value && can('mode') && props.policy.list.includes(key))
      commit({ ...props.draft, mode: key })
  }
  function history(undo: boolean) {
    const [from, to] = undo ? [past, future] : [future, past]
    const value = from.value.at(-1)
    if (!value) return
    to.value = [...to.value, props.draft]
    from.value = from.value.slice(0, -1)
    update(value)
  }
  function reset() {
    const configs = { ...props.draft.configs }
    delete configs[mode.value]
    commit({ mode: mode.value, configs })
  }
  function clear() {
    past.value = []
    future.value = []
    update(null)
    notice.value = '已清除保存的布局'
  }
  function change(field: Field, value: unknown) {
    if (!can(field.key)) return
    replace(
      updateValue(
        props.config,
        field.key,
        field.key === 'brand.position' && value === 'index' ? 2 : value,
      ),
    )
  }

  async function upload(event: Event, logo = false) {
    const input = event.target as HTMLInputElement,
      file = input.files?.[0]
    if (!file) return
    input.value = ''
    try {
      if (logo && can('brand.logo')) {
        const reader = new FileReader()
        reader.onload = () => replace(updateValue(props.config, 'brand.logo', reader.result))
        reader.readAsDataURL(file)
      } else if (props.policy.full) {
        const value = readImport(await file.text())
        if (!props.policy.list.includes(value.mode ?? 'sidebar')) throw Error()
        replace(value)
        notice.value = '已导入配置'
      }
    } catch {
      notice.value = '导入失败，请检查配置和允许的模式'
    }
  }
  const json = computed(() => JSON.stringify(props.config, null, 2))
  const code = computed(
    () =>
      `import type {LayoutConfig} from '@/layouts'\n\nexport const layoutConfig = ${json.value} satisfies LayoutConfig\n`,
  )
  function download(ts: boolean) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([ts ? code.value : json.value], { type: 'text/plain' }))
    a.download = `layout.config.${ts ? 'ts' : 'json'}`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code.value)
      notice.value = '已复制配置'
    } catch {
      showCode()
      notice.value = '请手动复制代码'
    }
  }

  return {
    mode,
    can,
    past,
    future,
    notice,
    history,
    reset,
    clear,
    changeMode,
    replace,
    change,
    upload,
    copy,
    download,
    code,
  }
}
