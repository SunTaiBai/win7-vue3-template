/**
 * @file 组件示例共用的树结构与图片数据。
 * @author SGJ
 */
// 预览全部使用本地数据，上传组件关闭自动提交。
export const options = ['东区', '南区', '西区', '北区'].map((label, i) => ({
  label,
  value: String.fromCharCode(97 + i),
  key: String.fromCharCode(97 + i),
  count: 12 + i * 7,
}))
/** 树形控件共用的层级样本。 */
export const tree = options.map((row) => ({
  ...row,
  children: [1, 2].map((i) => ({
    label: `${row.label + i}号线`,
    key: row.key + i,
    value: row.value + i,
  })),
}))
/** 图片类控件使用的示例资源。 */
export const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" width="120" height="80"><rect width="120" height="80" fill="#c8e6ff"/><circle cx="88" cy="22" r="13" fill="#ffb233"/><path fill="#187864" d="M0 80V53L32 15L67 54L88 36L120 64V80Z"/></svg>')}`
