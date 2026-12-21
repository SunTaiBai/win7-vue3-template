/**
 * @file 组件示例卡片标识与检索目录。
 * @author SGJ
 */
// 组合型组件与子组件放在同一张预览卡中。测试会对照当前安装的 Naive UI 导出检查遗漏。
export const categories = {
  BasicSamples: '基础与排版',
  FormSamples: '表单输入',
  DataSamples: '数据展示',
  LayoutSamples: '布局导航',
  FeedbackSamples: '反馈与弹层',
} as const
/** 按卡片标识记录所属分类、标题与组件名。 */
export const cards = {
  buttons: { category: 'BasicSamples', title: '按钮组', names: 'NSpace NButtonGroup NButton' },
  icons: {
    category: 'BasicSamples',
    title: '图标与徽标',
    names: 'NSpace NBadge NIconWrapper NIcon NAvatar NAvatarGroup',
  },
  typography: {
    category: 'BasicSamples',
    title: '标题与正文',
    names: 'NH1 NH2 NH3 NH4 NH5 NH6 NP NText NA NHr NBlockquote NOl NLi NUl',
  },
  text: {
    category: 'BasicSamples',
    title: '渐变、标记与省略',
    names: 'NGradientText NDivider NHighlight NEllipsis NPerformantEllipsis',
  },
  element: { category: 'BasicSamples', title: '主题元素与标签', names: 'NElement NSpace NTag NEl' },
  code: { category: 'BasicSamples', title: '代码与公式', names: 'NCode NEquation' },
  float: { category: 'BasicSamples', title: '悬浮按钮', names: 'NFloatButtonGroup NFloatButton' },
  inputs: {
    category: 'FormSamples',
    title: '输入框与组合输入',
    names: 'NSpace NInput NInputGroup NInputGroupLabel NInputNumber NInputOtp',
  },
  form: {
    category: 'FormSamples',
    title: '表单与校验',
    names: 'NForm NFormItem NInput NGrid NFormItemGi NFormItemGridItem NFormItemRow NFormItemCol',
  },
  check: {
    category: 'FormSamples',
    title: '单选与复选',
    names: 'NSpace NRadioGroup NRadio NRadioButton NCheckboxGroup NCheckbox',
  },
  slider: {
    category: 'FormSamples',
    title: '开关、滑块与评分',
    names: 'NSpace NSwitch NSlider NRate NColorPicker',
  },
  select: {
    category: 'FormSamples',
    title: '下拉与级联选择',
    names: 'NSpace NSelect NCascader NTreeSelect',
  },
  date: { category: 'FormSamples', title: '日期与时间', names: 'NSpace NDatePicker NTimePicker' },
  suggest: {
    category: 'FormSamples',
    title: '自动完成与提及',
    names: 'NSpace NAutoComplete NMention',
  },
  dynamic: {
    category: 'FormSamples',
    title: '动态输入与标签',
    names: 'NDynamicInput NDivider NDynamicTags',
  },
  upload: {
    category: 'FormSamples',
    title: '上传与拖放',
    names: 'NUpload NUploadTrigger NUploadDragger NUploadFileList',
  },
  transfer: { category: 'FormSamples', title: '穿梭框', names: 'NTransfer' },
  legacy: { category: 'FormSamples', title: '旧版穿梭框', names: 'NLegacyTransfer' },
  table: { category: 'DataSamples', title: '数据表格', names: 'NDataTable' },
  simple: { category: 'DataSamples', title: '普通表格', names: 'NTable NThead NTr NTh NTbody NTd' },
  list: { category: 'DataSamples', title: '列表与条目', names: 'NList NListItem NThing' },
  tree: { category: 'DataSamples', title: '树形数据', names: 'NTree' },
  stat: {
    category: 'DataSamples',
    title: '统计与数值动画',
    names: 'NStatistic NNumberAnimation NProgress',
  },
  time: {
    category: 'DataSamples',
    title: '时间与倒计时',
    names: 'NSpace NTime NCountdown NTimeline NTimelineItem',
  },
  desc: {
    category: 'DataSamples',
    title: '卡片与描述列表',
    names: 'NCard NDescriptions NDescriptionsItem',
  },
  collapse: {
    category: 'DataSamples',
    title: '折叠面板与动画',
    names: 'NCollapse NCollapseItem NButton NCollapseTransition',
  },
  calendar: { category: 'DataSamples', title: '日历', names: 'NCalendar' },
  images: {
    category: 'DataSamples',
    title: '图片与轮播',
    names: 'NImageGroup NImage NCarousel NCarouselItem',
  },
  qr: { category: 'DataSamples', title: '二维码与水印', names: 'NWatermark NQrCode' },
  log: { category: 'DataSamples', title: '日志与跑马灯', names: 'NLog NMarquee' },
  scroll: {
    category: 'DataSamples',
    title: '滚动与虚拟列表',
    names: 'NScrollbar NDivider NVirtualList NInfiniteScroll',
  },
  layout: {
    category: 'LayoutSamples',
    title: '布局与侧栏',
    names: 'NLayout NLayoutHeader NLayoutSider NLayoutContent NLayoutFooter',
  },
  grid: {
    category: 'LayoutSamples',
    title: '网格与栅格',
    names: 'NGrid NGi NGridItem NRow NCol NFlex',
  },
  split: { category: 'LayoutSamples', title: '可拖动分割面板', names: 'NSplit' },
  header: {
    category: 'LayoutSamples',
    title: '页头与面包屑',
    names: 'NPageHeader NBreadcrumb NBreadcrumbItem',
  },
  menu: { category: 'LayoutSamples', title: '菜单与下拉菜单', names: 'NMenu NDropdown NButton' },
  tabs: { category: 'LayoutSamples', title: '标签页', names: 'NTabs NTabPane NTab' },
  steps: {
    category: 'LayoutSamples',
    title: '步骤与分页',
    names: 'NSteps NStep NDivider NPagination',
  },
  anchor: {
    category: 'LayoutSamples',
    title: '锚点与固定区',
    names: 'NAnchor NAnchorLink NAffix NBackTop',
  },
  alert: { category: 'FeedbackSamples', title: '警告提示', names: 'NSpace NAlert' },
  result: { category: 'FeedbackSamples', title: '结果与空状态', names: 'NResult NDivider NEmpty' },
  spin: { category: 'FeedbackSamples', title: '加载与骨架屏', names: 'NSpin NSkeleton' },
  pop: {
    category: 'FeedbackSamples',
    title: '浮层与确认',
    names: 'NSpace NTooltip NButton NPopover NPopselect NPopconfirm',
  },
  dialog: { category: 'FeedbackSamples', title: '对话框', names: 'NDialog' },
  overlay: {
    category: 'FeedbackSamples',
    title: '模态框与抽屉',
    names: 'NSpace NButton NModal NDrawer NDrawerContent',
  },
  providers: {
    category: 'FeedbackSamples',
    title: '消息、通知与加载条',
    names:
      'NConfigProvider NGlobalStyle NLoadingBarProvider NNotificationProvider NMessageProvider NDialogProvider NModalProvider',
  },
  editor: {
    category: 'FeedbackSamples',
    title: '官方主题编辑器',
    names: 'NSwitch NThemeEditor NButton',
  },
} as const
/** 由目录派生的合法卡片标识。 */
export type CardId = keyof typeof cards
/** 目录中收录的组件名称集合。 */
export const componentNames = [
  ...new Set(Object.values(cards).flatMap((card) => card.names.split(' '))),
]
