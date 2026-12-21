/**
 * @file 校验主题变量编辑与配置导出。
 * @author SGJ
 */
import * as naive from 'naive-ui'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'

import { nativeFields, projectFields } from '@/components/theme/variables'
import { defaults } from '@/config/theme'
import { presets } from '@/config/themes'
import { resolveTheme } from '@/core/theme'
import { toCssVariables } from '@/core/theme/adapters/css'
import { createNaiveTheme } from '@/core/theme/adapters/naive'
import { readEdits } from '@/core/theme/edits'
import { normalize } from '@/core/theme/preferences'
import { cards, componentNames } from '@/views/theme/gallery/catalog'

void test('深色表单常态边框跟随各皮肤与项目边框，浅色保留原生规则', () => {
  for (const preset of Object.keys(presets) as (keyof typeof presets)[]) {
    const t = resolveTheme({ ...defaults, preset, mode: 'dark' }, false).tokens
    // 测试未覆盖时的继承规则，避免打包配置中已有的个性化边框干扰断言。
    const fields = new Map(
      nativeFields({ ...t, edits: {} }).map((field) => [field.path, field.value]),
    )
    const color = t.colors.default
    for (const path of [
      'Input.border',
      'Input.borderDisabled',
      'Input.groupLabelBorder',
      'DatePicker.peers.Input.border',
      'TimePicker.peers.Input.border',
      'InputNumber.peers.Input.border',
      'InputOtp.peers.Input.border',
      'AutoComplete.peers.Input.border',
      'Mention.peers.Input.border',
      'DynamicInput.peers.Input.border',
      'DynamicTags.peers.Input.border',
      'Select.peers.InternalSelection.border',
      'Cascader.peers.InternalSelection.border',
      'TreeSelect.peers.InternalSelection.border',
      'Checkbox.border',
      'ColorPicker.border',
    ])
      assert.equal(fields.get(path), `1px solid ${color}`, path)
    for (const path of [
      'Transfer.borderColor',
      'LegacyTransfer.borderColor',
      'Radio.buttonBorderColor',
    ])
      assert.equal(fields.get(path), color, path)
    assert.equal(fields.get('Upload.draggerBorder'), `1px dashed ${color}`)
    assert.equal(fields.get('Slider.dotBorder'), `2px solid ${color}`)
  }
  const light = createNaiveTheme({
    ...resolveTheme({ ...defaults, mode: 'light' }, false).tokens,
    edits: {},
  })
  assert.equal(light.Input?.border, undefined)
  assert.equal(light.Select?.peers?.InternalSelection?.border, undefined)
  assert.equal(light.Transfer?.borderColor, undefined)
})

void test('项目、全局、组件和内部输入框边框逐层覆盖，保留透明色和校验状态', () => {
  const resolve = (changes: Record<string, string>) => ({
    ...resolveTheme(
      {
        ...defaults,
        mode: 'dark',
        edits: { dark: { 'project.border': '#556677', ...changes } },
      },
      false,
    ).tokens,
    edits: changes,
  })
  const base = resolve({})
  assert.equal(createNaiveTheme(base).Input?.border, '1px solid #556677')
  const custom = resolve({
    'common.borderColor': '#778899',
    'Input.border': '2px solid #abcdef',
    'Input.borderDisabled': 'none',
    'DatePicker.peers.Input.border': '1px solid transparent',
    'Select.peers.InternalSelection.border': 'none',
    'Transfer.borderColor': '#123456',
  })
  const values = new Map(nativeFields(custom).map((field) => [field.path, field.value]))
  assert.equal(values.get('Input.borderDisabled'), 'none')
  assert.equal(values.get('TimePicker.peers.Input.border'), '2px solid #abcdef')
  assert.equal(values.get('DatePicker.peers.Input.border'), '1px solid transparent')
  assert.equal(values.get('Select.peers.InternalSelection.border'), 'none')
  assert.equal(values.get('Cascader.peers.InternalSelection.border'), '1px solid #778899')
  assert.equal(values.get('TreeSelect.peers.InternalSelection.border'), '1px solid #778899')
  assert.equal(values.get('Transfer.borderColor'), '#123456')
  assert.equal(values.get('LegacyTransfer.borderColor'), '#778899')
  for (const { path, value } of nativeFields(base)) {
    if (/\.border(Hover|Focus|Warning|Error|Active)/.test(path))
      assert.equal(values.get(path), value, path)
  }
})

void test('组件清单与 Naive UI 的公开导出一致，每个示例实际使用对应组件', () => {
  // Node 的 ESM 命名空间只枚举了部分由 CommonJS 转发的组件。
  const names = Object.keys(createRequire(import.meta.url)('naive-ui')).filter((k) =>
    /^N[A-Z]/.test(k),
  )
  assert.deepEqual([...componentNames].sort(), names.sort())
  for (const [id, card] of Object.entries(cards)) {
    const source = readFileSync(`src/views/theme/gallery/${card.category}.vue`, 'utf8')
    const example = source.split(`<PreviewCard id="${id}">`)[1]?.split('</PreviewCard>')[0]
    assert.ok(example, id)
    for (const name of card.names.split(' ')) {
      const markup =
        name === 'NGlobalStyle'
          ? readFileSync('src/core/providers/AppProvider.vue', 'utf8')
          : example
      assert.match(markup, new RegExp(`<${name}\\b`), name)
    }
  }
})
void test('浅深模式均覆盖官方主题字段，每个变量有中文说明和唯一的编辑路径', () => {
  for (const mode of ['light', 'dark'] as const) {
    const tokens = resolveTheme({ ...defaults, mode }, false).tokens
    const fields = [...nativeFields(tokens), ...projectFields(tokens)]
    const paths = new Set(fields.map((f) => f.path))
    assert.equal(paths.size, fields.length)
    for (const f of fields) assert.match(f.help, /[一-龥]/, f.path)
    const theme = mode === 'light' ? naive.lightTheme : naive.darkTheme
    for (const [name, group] of Object.entries(theme)) {
      if (name === 'name') continue
      const vars =
        name === 'common'
          ? theme.common
          : (group as { self?: (c: unknown) => object }).self?.(theme.common)
      for (const key of Object.keys(vars ?? {}))
        if (key !== 'name') assert.ok(paths.has(`${name}.${key}`), `${name}.${key}`)
    }
    assert.ok(paths.has('Select.peers.InternalSelectMenu.optionColorActive'))
  }
})
void test('项目渐变、原生变量和内部菜单覆盖按明暗模式生效，清空恢复继承', () => {
  const gradient = 'linear-gradient(180deg, #123456, #003366)'
  const edits = {
    light: {
      'project.background': '#FAFBFC',
      'project.components.button.primary.background': gradient,
      'project.components.select.selectedBackground': gradient,
      'Button.borderRadiusMedium': '14px',
      'Select.peers.InternalSelection.fontSizeMedium': '18px',
      'common.primaryColor': '#112233',
    },
  }
  const t = resolveTheme({ ...defaults, mode: 'light', edits }, false).tokens
  const n = createNaiveTheme(t)
  assert.equal(t.colors.background, '#FAFBFC')
  assert.equal(t.components.button.normal.image, gradient)
  assert.equal(toCssVariables(t)['--select-gradient'], gradient)
  assert.equal(n.Button?.borderRadiusMedium, '14px')
  assert.equal(n.common?.primaryColor, '#112233')
  assert.equal(n.Select?.peers?.InternalSelection?.fontSizeMedium, '18px')
  assert.equal(
    n.Select?.peers?.InternalSelectMenu?.optionColorActive,
    t.components.selectActiveColor,
  )
  assert.deepEqual(
    resolveTheme({ ...defaults, mode: 'dark', edits }, true),
    resolveTheme({ ...defaults, mode: 'dark' }, true),
  )
  assert.deepEqual(normalize({ edits: { light: {} } }), defaults)
  assert.equal(
    readEdits({
      light: {
        'project.background': 'bad',
        'Button.color': 'url(bad)',
        'common.primaryColor': 'var(--primary)',
        'Button.__proto__.test': 'x',
        'project.components.input.radius': '32',
      },
    }),
    undefined,
  )
})
