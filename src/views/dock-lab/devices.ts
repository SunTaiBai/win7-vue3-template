import { computed } from 'vue'

import { useDockPanel } from '@/components/DockLayout'

export const workshops = ['一号车间', '二号车间', '三号车间']
export const devices = workshops.flatMap((zone, index) =>
  ['水泵 01', '水泵 02', '风机 01'].map((name, i) => ({
    zone,
    name,
    id: `${i === 2 ? 'F' : 'P'}-0${index + 1}0${i + 1}`,
    offset: index * 3 + i,
  })),
)

export type Device = (typeof devices)[number]

// 实验室打开即展示第一台设备。收到同组的设备编号后，所有读数一起更新。
export function useDevice() {
  const { selection } = useDockPanel<string>()
  return computed(() => devices.find((d) => d.id === selection.value) ?? (devices[0] as Device))
}
