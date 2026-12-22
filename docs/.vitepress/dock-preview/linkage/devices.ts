// 两棵设备树共用同一份设备目录，选择状态由各自的联动组维护。
export const devices = [
  { id: 'P-01', name: '水泵 01', area: '泵房', rated: 75, rpm: 1480, phase: 0 },
  { id: 'P-02', name: '水泵 02', area: '泵房', rated: 90, rpm: 1460, phase: 1 },
  { id: 'P-03', name: '水泵 03', area: '泵房', rated: 110, rpm: 1490, phase: 2 },
  { id: 'F-01', name: '风机 01', area: '风机房', rated: 22, rpm: 960, phase: 3 },
  { id: 'F-02', name: '风机 02', area: '风机房', rated: 37, rpm: 980, phase: 4 },
]

export type Device = (typeof devices)[number]
