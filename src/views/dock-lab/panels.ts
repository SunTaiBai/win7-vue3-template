import type { DockPanel } from '@/components/DockLayout'

export const panels = (
  [
    {
      id: 'tree',
      title: '设备树',
      icon: 'ion:git-network-outline',
      component: () => import('./panels/DeviceTree.vue'),
      position: 'left',
      width: 300,
      minWidth: 184,
    },
    {
      id: 'trend',
      title: '实时曲线',
      icon: 'ion:analytics-outline',
      component: () => import('./panels/LiveTrend.vue'),
      defaultMode: 'float',
      width: 610,
      height: 410,
      minWidth: 275,
      minHeight: 185,
    },
    {
      id: 'history',
      title: '历史趋势',
      icon: 'ion:calendar-outline',
      component: () => import('./panels/HistoryTrend.vue'),
      minWidth: 260,
      minHeight: 180,
    },
    {
      id: 'info',
      title: '设备属性',
      icon: 'ion:settings-outline',
      component: () => import('./panels/DeviceInfo.vue'),
      position: 'right',
      minWidth: 208,
    },
    {
      id: 'alarm',
      title: '报警记录',
      icon: 'ion:notifications-outline',
      component: () => import('./panels/AlarmList.vue'),
      position: 'bottom',
      minWidth: 254,
    },
    {
      id: 'log',
      title: '系统日志',
      icon: 'ion:document-text-outline',
      component: () => import('./panels/SystemLog.vue'),
      position: 'bottom',
    },
    {
      id: 'live',
      title: '实时数据',
      icon: 'ion:pulse-outline',
      component: () => import('./panels/LiveData.vue'),
      position: 'right',
      minWidth: 208,
    },
  ] satisfies DockPanel[]
).map((p) => ({ ...p, group: '设备监控' }))
