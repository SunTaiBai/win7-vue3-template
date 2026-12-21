# 主题配置速查

**启动默认值改 [theme.ts](../src/config/theme.ts)，公共样式改 [common.ts](../src/config/themes/common.ts)，皮肤差异改对应文件，例如 [blue.ts](../src/config/themes/blue.ts)。** 四套预设默认只提供名称和主色。

## 在主题实验室调试

从工作台打开 `/theme`。右侧“自定义组件”展示项目图标、模式切换、7 类渐变按钮、下拉框和表格。“Naive UI 组件”按基础与排版、表单输入、数据展示、布局导航、反馈与弹层分组，可跨组搜索 `NSelect`、`NButton` 或中文名称。子组件在组合示例中展示。公式由本地 KaTeX 渲染，上传示例不会发送文件。

左侧和布局偏好弹窗共用 [ThemePanel](../src/components/ThemePanel.vue)。基础设置仍可选择皮肤、模式、主色、圆角、字号和密度。高级设置按当前浅色或深色模式独立保存，同一模式的所有皮肤共享。输入框按回车或移开焦点应用，颜色选择器直接预览。

- **项目样式**包含语义色和组件配置。搜索 `button.primary` 调整主要按钮的常态、悬停与按下背景。搜索 `selectedBackground` 或 `pendingBackground` 调整下拉框。点击色块切换纯色和渐变，调整角度和各个色标，也可以直接粘贴完整的线性渐变。
- **Naive UI** 读取当前安装版本的全局变量、组件变量及选择器内部变量。每个变量下方有中文说明。支持按分组筛选和多词搜索，例如 `Button 圆角`。尺寸请按示例保留单位。编辑全局变量时，已有组件专属设置的字段仍以组件设置为准。
- **撤销**可用“仅已修改”定位本地改动。清空某项或点“还原”恢复继承。“还原本模式”同时清除该模式的项目样式和组件库变量。页面顶部“恢复默认”还会清除两种模式的本地改动与基础偏好。

### 深色表单边框

切到深色，在「项目样式」搜索 `project.border`，修改普通边框颜色。默认跟随皮肤，也可在皮肤文件的 `dark.border` 中配置。这个颜色还会影响项目内使用普通边框的卡片等元素。若只需调整组件库，可在「Naive UI」设置 `common.borderColor`。

| 调整范围                   | 在「Naive UI」搜索                                                                 | 示例                |
| -------------------------- | ---------------------------------------------------------------------------------- | ------------------- |
| 输入框和使用它的复合控件   | `Input.border`                                                                     | `1px solid #64748B` |
| 禁用输入框、组合输入框标签 | `Input.borderDisabled`、`Input.groupLabelBorder`                                   | `1px solid #475569` |
| 仅日期或时间选择器         | `DatePicker.peers.Input.border`、`TimePicker.peers.Input.border`                   | `1px solid #64748B` |
| 下拉框、级联、树选择       | `Select.peers.InternalSelection.border`，按需将 Select 换成 Cascader 或 TreeSelect | `1px solid #64748B` |
| 穿梭框                     | `Transfer.borderColor`、`LegacyTransfer.borderColor`                               | `#64748B`           |

独立配置优先。清空字段可恢复继承，显式设置透明色会保留。悬停、聚焦、警告和错误状态仍使用各自的变量。开关、评分等没有外框的控件保持原样。右侧选择「Naive UI 组件 → 表单输入」可同时对比。

## 把当前外观设为打包默认值

1. 运行 `npm run dev`，在首页设置皮肤、明暗模式、主色、圆角、字号和密度。选“系统”会保留跟随系统的行为。如需固定深色，请直接选“深色”。
2. 点击“复制主题默认值”。如果浏览器限制剪贴板访问，手动复制按钮下方显示的代码。
3. 打开 [src/config/theme.ts](../src/config/theme.ts)，用复制的内容替换“主题默认值开始”和“主题默认值结束”之间的 6 行。保留两条注释和其余配置，避免重复字段。
4. 若改过高级变量，在“项目样式”或“Naive UI”点击“导出变量”，将下载的 JSON 替换 [variables.json](../src/config/themes/variables.json)。两个入口都导出两种模式下的全部高级覆盖值。用“导入”可在浏览器中试用相同格式的文件，不修改源码。官方编辑器的 JSON 结构不同，不能直接互换。
5. 保存后运行 `npm run build` 和 `npm run preview`，在新隐私窗口验证。已有用户继续使用自己保存的偏好，点击“恢复默认”即可查看新默认值。

高级变量文件默认为 `{}`。其中 `project.` 开头的字段覆盖皮肤样式，Naive UI 同名组件变量在适配完成后生效。若渐变不显示，检查是否另设了原生按钮或下拉选项纯色。要完全恢复手写配置，请清空对应 JSON 字段并清除浏览器偏好。

`primaryColor: null` 表示跟随皮肤原色。自定义主色会复制为六位 HEX，选择任一预设可以切回其原色。固定的皮肤组件样式仍按原配置生效。复制不会修改源码，也不会覆盖高度、存储策略和组件样式。

## 手动修改配置

| 想做什么                                 | 打开哪里                                                                               | 改什么                                                                                   |
| ---------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 换默认皮肤、模式、主色、圆角、字号、密度 | [默认配置](../src/config/theme.ts)                                                     | 修改两条标记之间的 6 个字段                                                              |
| 调整三档高度，或关闭偏好保存             | [默认配置](../src/config/theme.ts)                                                     | 改 `heights` 或 `persist`                                                                |
| 改所有皮肤共用的样式                     | [公共样式](../src/config/themes/common.ts)                                             | 修改 `components`、`light` 或 `dark`，按需启用注释示例                                   |
| 只改一套皮肤                             | [对应的皮肤文件](../src/config/themes/)                                                | 修改 `primary`，或增加颜色和组件差异。[蓝色](../src/config/themes/blue.ts)带逐项中文示例 |
| 新增皮肤                                 | [复制绿色](../src/config/themes/green.ts)，再改[注册表](../src/config/themes/index.ts) | 照下方两步操作即可，面板和测试自动读取注册表                                             |

## 让所有皮肤使用相同的下拉渐变

在 [common.ts](../src/config/themes/common.ts) 的 `light.components` 内启用下列配置。这里的 `180deg` 表示从上到下。鼠标经过时看高亮背景，选中后再次打开菜单看选中背景。

```ts
select: {
  selectedBackground: 'linear-gradient(180deg, #DBEAFE, #CCCCCC)',
  pendingBackground: 'linear-gradient(180deg, #EFF6FF, #DBEAFE)',
},
```

深色模式单独写在 `dark.components`。若两种模式使用相同的值，可写在最外层 `components`。同一对象已有 `select` 时合并字段，避免重复定义。

旧项目升级时，把 `theme.ts` 的 `components`、`light`、`dark` 按原层级移入 `common.ts`，再删除旧字段。公共样式无需在注册表中添加。若某一套皮肤仍有不同效果，检查该皮肤文件是否覆盖了相应字段。

## 例一 · 新增青色皮肤

**第一步**，新建 `src/config/themes/cyan.ts`。

```ts
import { defineTheme } from '../../core/theme/define'

export default defineTheme({
  name: '青色',
  primary: '#0891B2',
})
```

**第二步**，在 `src/config/themes/index.ts` 顶部加入 `import cyan from './cyan'`，把 `cyan` 追加到已有的注册对象中。保留原有的导入和其他皮肤。

```ts
export const presets = Object.freeze({ blue, green, purple, orange, cyan })
```

现在首页会多出一个色块。要让新用户默认使用它，将全局配置中的 `preset` 改为 `'cyan'`，并将 `primaryColor` 设为 `null`。键名用于保存偏好，发布后建议保持稳定。想改显示名称，只修改 `name`。

## 例二 · 单独改青色皮肤的按钮、表头和下拉框

在上述 `cyan.ts` 中保留导入，将配置替换成下面的内容。未定制的字段继承 `common.ts`。

```ts
export default defineTheme({
  name: '青色',
  primary: '#0891B2',
  components: {
    button: {
      radius: 10,
      primary: { background: 'linear-gradient(110deg, #115E59, #0F766E)' },
      success: {
        background: 'linear-gradient(110deg, #15803D, #166534)',
        pressedBackground: '#14532D',
      },
      warning: { background: '#A35305' },
    },
    input: { radius: 4 },
  },
  light: {
    background: '#F0FDFA',
    components: {
      dataTable: { headerBackground: '#CCFBF1', rowSelected: '#D2F7F2' },
      select: { selectedBackground: 'linear-gradient(90deg, #CCFBF1, #F0FDFA)' },
    },
  },
  dark: {
    background: '#0B1D22',
    components: {
      dataTable: { headerBackground: '#16404B', rowSelected: '#153B43' },
      select: { selectedBackground: '#16404B' },
    },
  },
})
```

**同一字段以最后提供的值为准。** 内置样式 → 公共样式 → 当前皮肤 → 用户明确设置的组件偏好。公共样式和皮肤内均先读共用的 `components`，再读当前模式的 `light.components` 或 `dark.components`。只改表头会保留已有行颜色。固定的按钮圆角优先于通用圆角，删除该字段即可重新跟随圆角滑块。

### 常用字段

- `mode` 可用 `system`、`light`、`dark`。通用圆角与组件圆角为 0–18 的整数，字号为 12–20 的整数。单位均为 px，填写数字即可。
- `density` 可用 `compact`、`medium`、`loose`。三档高度由 `heights` 控制，分别默认为 30、36、44。改高度会同步改变表格间距。
- `light`、`dark` 支持页面 `background`、容器 `surface`、浮层 `elevated`、正文 `text`、辅助文字 `secondary`、禁用 `disabled`、边框 `border`、分割线 `divider`、悬浮 `hover`、选中 `selected`，以及 `success`、`warning`、`error`、`info`。
- 所有纯色均填六位 `#RRGGBB`。实心按钮和下拉选项还接受线性渐变，使用可选的角度和至少两个六位 HEX 色标。
- 所有 `NSelect` 和实心 `NButton` 自动应用主题，无需添加类名。按按钮的 `type` 选择 `default`（未指定类型）、`primary`、`info`、`success`、`warning`、`error` 或 `tertiary`。完整示例见 [common.ts](../src/config/themes/common.ts)。
- 每种类型只填 `background` 即可生成悬停和按下背景，填纯色可关闭该类型的渐变。只改深色成功按钮悬停背景时，设置 `dark.components.button.success.hoverBackground` 即可，其余状态继续继承。文字自动选择黑或白，请避免同一渐变混用极亮和极暗的颜色。
- 旧写法 `button.background`、`button.hoverBackground`、`button.pressedBackground` 仍仅作用于主按钮。同层同字段优先使用 `button.primary` 的设置。

| `components` 下的组件 | 可填字段                                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `button` 按钮         | `radius` 共用圆角。每种类型可设 `background` 常态和聚焦背景、`hoverBackground` 悬停背景、`pressedBackground` 按下背景 |
| `input` 输入框        | `radius` 圆角、`focusBorder` 聚焦边框色                                                                               |
| `select` 下拉框       | `radius` 圆角、`selectedBackground` 选中背景、`pendingBackground` 鼠标或键盘高亮背景                                  |
| `dataTable` 表格      | `headerBackground` 表头背景、`rowHover` 悬浮行、`rowSelected` 选中行、`rowStriped` 隔行背景                           |
| `modal` 弹窗          | `background` 容器背景                                                                                                 |
| `menu` 菜单           | `activeBackground` 当前项背景                                                                                         |

## 改完如何验证

1. 在新隐私窗口查看默认外观，或在测试窗口点击“恢复默认”。后者会清掉该站点已保存的主题偏好。旧版保存过整套外观，升级时会保留这些值。
2. 切换浅色与深色，分别打开弹窗和下拉框，检查文字、选中行、按键高亮。若自定义主色遮住预设色，重新点一次预设。若新页面缺少渐变或选中背景，查看[组件接入](theme.md#新页面的组件接入)。
3. 运行 `npm test` 查看所有皮肤的对比度和首屏测试。遇到 `皮肤「青色」.light.components.select.selectedBackground` 这样的提示，按路径找到相应字段。提交前运行 `npm run check` 和 `npm run build`。

关闭 `persist` 后，刷新会重新使用项目配置。关闭期间不会读取、修改或删除原记录，重新启用时旧偏好仍在。详见[偏好与迁移](theme.md#偏好与迁移)。
