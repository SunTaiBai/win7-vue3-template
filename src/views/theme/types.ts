/**
 * @file 主题实验室示例数据类型。
 * @author SGJ
 */
/** 预览表格中的一条示例记录。 */
export interface DemoRow {
  /** 用于行选择的唯一编号。 */
  key: number
  /** 示例功能的显示名称。 */
  name: string
  /** 功能所属类型。 */
  kind: string
  /** 控制行内状态标签的配色。 */
  active: boolean
}
