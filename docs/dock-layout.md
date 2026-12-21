# 拖拽布局工作台

开发时从首页进入 [拖拽布局实验室](../src/views/dock-lab/index.vue)，地址为 `/dock`。实验室和两条示例路由仅在开发模式注册。业务页面可单独引入 [DockLayout](../src/components/DockLayout/index.ts)，也可以把它放进 BasicLayout 内容区。

## 先试一次

1. 在设备树搜索「水泵」，选择水泵 02。观察曲线、属性、报警和实时数据同步切换。
2. 拖动实时曲线、属性、报警、实时数据之间的圆点，同时调整四块区域。左边的 T 字交点也可拖动。相邻分隔线靠近时会吸附，双击分隔线或交点可以均分。
3. 在左侧勾选「设备列表」，它会先浮在工作区中央。拖动标题时，待停靠的浮窗会半透明地跟随指针。拖到面板中心的指示器合并标签，拖到边缘分屏。蓝色区域提示松手后的落点。Esc 可取消拖动。
4. 点标题栏的「切换为悬浮」或按住 Alt 拖出设备树。自由悬浮时，拖动只改变位置，贴边也会保持悬浮。四边和四角可缩放。按住 Shift 将实时数据拖到悬浮设备树的下方指示器，形成上下组合。拖左上角的移动手柄可搬动整个组合，拖单个标签可拆出面板。点图钉启用拖拽停靠，再拖到所需位置。
5. 右键标签可以固定、刷新、切换联动组、自动隐藏到四边、最小化、独立悬浮或在独立浏览器窗口打开。独立窗口支持组合、拆分和跨窗口拖动，需要浏览器允许本站弹窗。
6. 点击「自由布局」切换到「固定中心」，实验室中的主实时曲线不能单独移走、关闭或随组移走。仍能在旁边分屏、切换标签和调整大小。锁形按钮可锁定整个布局，保留内容操作、标签切换和临时最大化。
7. 在「布局方案」另存当前布局，再试试均分、撤销、重做、恢复默认、导出和导入。恢复默认不会删除已命名方案。窄于 680px 时改用单面板选择器，恢复宽屏时保留分屏结构。

## 从左侧添加组件

点击工作区左侧中间的网格图标展开「添加组件」抽屉。图标闲置 5 秒后半透明，指针移入或键盘聚焦时恢复。图标和抽屉都覆盖在工作区上方，打开或收起时不会挤压面板。再次点击、点击外部或按 Esc 收起。输入组件名、分组名或注册 ID 可以筛选。

- 先选择「停靠」或「悬浮」，再勾选组件。主屏和每个副屏分别判断。当前窗口没有停靠分区时，默认的「停靠」会直接铺满工作区。已有浮窗也可点击图钉直接停靠。
- 已有停靠分区时，选择「停靠」会在中央浮出组件，再拖动选择落点。「悬浮」始终在中央浮出，拖动时不显示停靠指示器。代码调用 `open()` 仍遵循组件注册时配置的 `defaultMode`。
- 勾选代表当前浏览器窗口已使用该实例，包括非活动标签、最小化和自动隐藏的面板。点名称可定位，点另一种显示方式可直接切换，取消勾选会按组件的关闭规则关闭此实例。
- 「从主屏移入」或「从副屏移入」表示组件已在另一个窗口使用。点击移入按钮或勾选复选框即可把原组件搬到当前窗口，保留组件状态。实验室的「实时曲线」只允许打开一个实例。其他明确配置为可多开的组件仍可用加号新增实例。
- 多个标签成组后，标签名旁的 × 只关闭该标签。标题栏最右侧的 × 关闭整组，相邻分区不受影响。组中有固定或禁止关闭的标签时，整组关闭按钮不可用。关闭整组后可一次撤销恢复。

## 独立窗口与跨窗口拖动

1. 右键「设备树」选择「在独立窗口打开」。保持两个窗口同时可见，也可以把独立窗口移到另一个显示器。多标签区域支持「整组在独立窗口打开」。点击悬浮组合左上角的移动手柄，可从组合菜单整体移出。
2. 把主工作台的「设备属性」标签拖到独立窗口中设备树的右侧指示器，再将「实时数据」拖到属性下方、「历史趋势」拖到设备树下方。拖动四个区域之间的交点可以同时调整宽高。独立窗口缩小时保留分区，超出最小尺寸时可滚动查看。
3. 拖动单个标签移动一个面板，拖动标签栏空白处移动整个标签组，拖动顶栏「独立工作区」可移动全部停靠分区。停靠拖动时，指针旁会显示所拖动的组件名，整组拖动时会列出组内名称。主工作台和它打开的多个独立窗口可以互相拖放。停靠面板拖到中心合并标签，拖到面板边缘分屏，拖到窗口最外侧则拆分整个工作区。悬浮组件跨窗拖动后仍保持悬浮。
4. 自由悬浮时，移动整个浮窗会保持标题和内容不透明。只有启用拖拽停靠时才会出现半透明拖影。将两个浏览器窗口并排放置，浮窗跨过边界时，两侧工作区分别显示各自范围内的部分。浏览器边框和桌面间隙无法显示网页内容。窗口重叠时只在鼠标所在的工作区显示浮窗。松手才转移组件，目标空间不足时会自动调整到可见范围内。按 Esc 可取消。
5. 独立窗口左侧也有「添加组件」。将最后一个停靠组件切换为悬浮后，仍可在该窗口拖动、缩放、添加新组件或重新停靠。固定、锁定和禁止悬浮等限制仍然生效。
6. 删除或移出最后一个面板后，副屏保持打开。可直接拖入组件、从左侧添加或撤销删除。关闭标签或整组只删除选中的内容，其他分区保持原位。
7. 点击「收回到工作台」可带回副屏的内容。直接关闭独立浏览器窗口时，会一并关闭里面的组件，可在主屏撤销。如果布局已锁定、包含受保护的组件或关闭检查未通过，工作台会保留这些内容。浏览器窗口句柄不会写入布局，刷新主页面后独立窗口中的分区以页内悬浮组合恢复。

## 在路由里注册

在 [路由表](../src/router/index.ts) 添加页面。只有显式配置 `meta.dock` 的记录才进入组件列表，菜单是否隐藏与此独立。简写为 `dock: true`，设为 `false` 或 `{ enabled: false }` 可隐藏。别名和重定向不重复注册。默认使用路由名或路径作为注册 ID，也可以指定稳定的 ID。

```ts
{
  path: '/devices',
  name: 'DeviceList',
  component: () => import('@/views/layout-demo/DevicePage.vue'),
  props: { maintenance: false },
  meta: {
    title: '设备列表',
    icon: 'ion:list-outline',
    dock: {
      id: 'DeviceList',
      group: '设备管理',
      order: 1,
      position: 'left',
      width: 360,
      minWidth: 200,
      minHeight: 120,
      multiple: false,
      keepAlive: true,
    },
  },
}
```

注册复用默认视图、标题、图标和静态 props，打开面板不会导航。组件中的 `useRoute()` 仍指向工作台页面。依赖动态路由参数的页面请通过 props 接收参数。只把当前用户有权使用的组件传给工作台，业务授权应在应用和接口层完成。

## 手动注册和初始布局

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { DockLayout, group, split, workspace } from '@/components/DockLayout'
import type { DockPanel } from '@/components/DockLayout'

const dock = ref<InstanceType<typeof DockLayout>>()
const panels: DockPanel[] = [
  {
    id: 'tasks',
    title: '检修记录',
    component: () => import('@/views/layout-demo/DevicePage.vue'),
    props: { maintenance: true },
    multiple: true,
    defaultMode: 'float',
    width: 720,
    height: 440,
  },
]
const initial = workspace(
  split(
    group({ id: 'DeviceList', type: 'DeviceList' }),
    group({ id: 'tasks-main', type: 'tasks' }),
    'x',
    0.55,
  ),
)
</script>

<template>
  <DockLayout
    ref="dock"
    style="height: 80vh"
    :panels="panels"
    :initial-layout="initial"
    center-id="DeviceList"
    fixed-center
    storage-key="operations"
    auto-register-routes
    auto-save
  />
</template>
```

- 组件需要有确定高度的父容器。手动注册与路由同名时，手动配置优先。可只使用其中一种注册方式。
- `type` 是注册 ID，`id` 是实例 ID。单例建议二者相同，多实例自行分配互不重复的 ID。一个 `group` 中可写多个标签，第一个默认激活。`split(a, b, 'x', 0.55)` 表示左右分屏且左侧占可分配宽度的 55%。`'y'` 表示上下分屏。
- `center-id` 指向需要保护的实例，`fixed-center` 指定默认模式。省略 `center-id` 时工作台隐藏模式切换按钮。
- `defaultMode` 可选 `dock` 或 `float`。`position` 可选 `left`、`right`、`top`、`bottom`、`center`。可按组件关闭 `closable`、`draggable`、`resizable`、`floatable`、`maximizable` 或 `keepAlive`。组件或工作台的 `beforeClose(tab)` 返回 false，或返回解析为 false 的 Promise，可阻止关闭。
- `#brand`、`#tools`、`#status` 分别扩展标题、右侧工具和底部状态栏。颜色、圆角、字号及控件高度使用项目主题变量，可在工作台上覆盖 `--dk-head` 指定标签栏高度。

## 业务接口

通过父组件的 `dock.value` 调用，面板内部可用 `useDockLayout()` 获取同一控制器。打开多实例时请保存返回的实例 ID。

```ts
const id = dock.value?.open('tasks', { maintenance: true }, '检修对比')
if (id) dock.value?.merge(id, 'DeviceList')
```

| 场景       | 方法                                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| 打开与操作 | `open(type, params?, title?)`、`activate(id)`、`refresh(id)`、`close(id)`                                                  |
| 位置与显示 | `float(id)`、`popout(id)`、`dock(id, side, target?)`、`merge(id, target)`、`park(id, edge)`、`restore(id)`、`maximize(id)` |
| 布局操作   | `setFixed(true)`、`toggleLock()`、`equalize()`、`undo()`、`redo()`                                                         |
| 方案       | `getLayout()`、`loadLayout(jsonString)`、`saveLayout(name?)`、`resetLayout()`                                              |

已注册面板可使用下列接口。联动数据按当前工作台及 A、B、C、D 分组隔离。可通过右键菜单改变标签所属组。

```ts
import { watch } from 'vue'
import { useDockPanel } from '@/components/DockLayout'

const { tab, size, visible, publish, selection, setTitle } = useDockPanel()
publish('P-0102')
watch(selection, (device) => setTitle('设备 ' + String(device)))
watch([size, visible], ([{ width, height }, shown]) => {
  if (shown) console.log(tab.value.id, width, height)
})
```

## 保存与恢复

`storage-key` 默认使用页面路径。同页多个工作台请指定不同的键。登录后传入稳定的 `user-id` 区分用户。默认使用 localStorage，开启 `auto-save` 后在操作结束时保存。每次完整拖动只占一次撤销记录，最多保留 40 步。

要保存到后端，可传入 [DockStorage](../src/components/DockLayout/types.ts) 对象。实现 `load(key)` 返回上次保存的字符串或 null，`save(key, data)` 保存完整字符串。两者都支持异步。工作台按提交顺序写入。导入文件、读取缓存都会校验版本、面板注册、唯一 ID、分割比例和窗口尺寸。

保存内容包括布局树、实例 ID、参数、选中标签、悬浮位置、隐藏状态和锁定状态。参数要能序列化为 JSON，避免放入敏感数据。业务表单、联动数据、独立弹窗句柄和撤销历史不写入布局。默认会在移动、合并和切换标签时保留组件实例，关闭、刷新组件或整页重载会重新创建实例。
