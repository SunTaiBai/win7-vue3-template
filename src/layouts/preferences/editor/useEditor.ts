/**
 * @file 管理布局草稿、撤销重做和配置导入导出。
 * @author SGJ
 */
import {
  computed,
  getCurrentScope,
  inject,
  onScopeDispose,
  provide,
  ref,
  shallowRef,
  watch,
} from 'vue'

import { readTextFile } from '@/core/utils/readTextFile'

import { editorHostKey } from '../bridge'
import { readBackup } from './backup'
import { downloadFile, layoutFile, snapshot } from './transfer'
import { updateValue } from './values'

import type { LayoutProject } from '../../project'
import type { LayoutConfig, LayoutMode } from '../../types'
import type { access, Draft } from '../access'
import type { Field } from '../fields/definitions'
/** 集中处理布局草稿变更，历史记录最多保留三十步。 */
export function useEditor(
  props: {
    /** 当前可撤销的编辑快照。 */
    project?: LayoutProject
    draft: Draft
    /** 当前允许的字段与布局模式。 */
    policy: ReturnType<typeof access>
    /** 已合并默认值的配置。 */
    config: LayoutConfig
  },
  update: (draft: Draft | null) => void,
  showCode: () => void,
) {
  /** 最近一次导入、复制或清除操作的反馈。 */
  const notice = ref('')
  /** 当前编辑的模式，缺省时采用侧边导航。 */
  const mode = computed(() => props.config.mode ?? 'sidebar')
  /** 复用外层权限策略，避免越权修改字段。 */
  const can = (key: string) => props.policy.can(key)
  /** 撤销和重做分别保存完整草稿，支持跨模式回退。 */
  const past = shallowRef<Draft[]>([]),
    future = shallowRef<Draft[]>([])
  /** 保存变更前的快照并清空重做记录。 */
  function commit(draft: Draft) {
    past.value = [...past.value.slice(-29), props.draft]
    future.value = []
    notice.value = ''
    update(draft)
  }
  /** 替换目标模式的配置，保留其他模式草稿。 */
  function replace(config: LayoutConfig) {
    const key = config.mode ?? mode.value
    commit({ mode: key, configs: { ...props.draft.configs, [key]: config } })
  }
  /** 仅切换至授权范围内的模式。 */
  function changeMode(key: LayoutMode) {
    if (key !== mode.value && can('mode') && props.policy.list.includes(key))
      commit({ ...props.draft, mode: key })
  }
  /** 在撤销栈和重做栈之间移动快照。 */
  function history(undo: boolean) {
    const [from, to] = undo ? [past, future] : [future, past]
    const value = from.value.at(-1)
    if (!value) return
    to.value = [...to.value, props.draft]
    from.value = from.value.slice(0, -1)
    update(value)
  }
  /** 移除当前模式的个人配置，保留其他模式。 */
  function reset() {
    const configs = { ...props.draft.configs }
    delete configs[mode.value]
    commit({ mode: mode.value, configs })
  }
  /** 清空全部草稿及撤销重做记录。 */
  function clear() {
    past.value = []
    future.value = []
    update(null)
    notice.value = '已清除保存的布局'
  }
  /** 校验字段权限并转换标题序号选项后提交。 */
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

  /** 切换用户或退出布局后，尚未读完的文件不能写入下一份草稿。 */
  const scope = getCurrentScope()
  /** 按授权读取本地标识图片或导入布局配置。 */
  async function upload(event: Event, logo = false) {
    const input = event.target as HTMLInputElement,
      file = input.files?.[0]
    if (!file) return
    input.value = ''
    try {
      if (logo && can('brand.logo')) {
        const reader = new FileReader()
        /** 将标识图片保存为可随配置导出的数据地址。 */
        reader.onload = () => {
          if (scope?.active !== false && can('brand.logo') && typeof reader.result === 'string')
            replace(updateValue(props.config, 'brand.logo', reader.result))
        }
        reader.readAsDataURL(file)
      } else if (props.policy.full) {
        if (/\.ts$/i.test(file.name)) {
          notice.value = 'TS 用于项目接入。请选择“导出配置”中的 JSON 备份。'
          return
        }
        const json = await readTextFile(file)
        if (scope?.active === false || !props.policy.full) return
        commit(readBackup(json, props.policy.list, props.draft))
        notice.value = '已导入配置'
      }
    } catch {
      notice.value = '导入失败，已保留原配置。请检查 JSON 备份、图层和允许的布局模式'
    }
  }
  /** 临时文件只在编辑会话中使用短地址，导出时才把图片嵌入配置。 */
  const files = new Map<string, string>()
  provide('jsj-preview-image', (file: File, data: string) => {
    const url = URL.createObjectURL(file)
    files.set(url, data)
    return url
  })
  onScopeDispose(() => files.forEach((_, url) => URL.revokeObjectURL(url)))
  const host = inject(editorHostKey, undefined)
  const portable = computed(() => {
    const configs = { ...props.draft.configs, [mode.value]: props.config }
    const layout = snapshot(props.project ?? {}, { mode: mode.value, configs })
    const result = host?.prepare(layout) ?? layout
    return files.size
      ? (JSON.parse(
          JSON.stringify(result, (k, v) => (k === 'image' ? (files.get(v) ?? v) : v)),
        ) as LayoutProject)
      : result
  })
  if (host) watch(portable, host.changed)
  const code = computed(() => layoutFile(portable.value))
  /** 导出全部已配置的模式。 */
  function download(format: 'ts' | 'json') {
    downloadFile(
      `layout.${format}`,
      format === 'ts' ? code.value : JSON.stringify(portable.value, null, 2),
    )
  }
  /** 剪贴板不可用时切到可手动复制的源码。 */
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
