import type { RouteRecordRaw } from 'vue-router'

const devices = () => import('@/views/layout-demo/DevicePage.vue')

export const routes: RouteRecordRaw[] = [
  {
    path: '/workshop-devices',
    name: 'WorkshopDevices',
    component: devices,
    props: { maintenance: false },
    meta: {
      title: '车间设备',
      icon: 'ion:list-outline',
      dock: { group: '设备管理', order: 1, minWidth: 260 },
    },
  },
  {
    path: '/workshop-maintenance',
    name: 'WorkshopMaintenance',
    component: devices,
    props: { maintenance: true },
    meta: { title: '检修记录', dock: false },
  },
]
