import { defineAsyncComponent, markRaw, toRaw } from 'vue'

import type { DockPanel } from '../types'
import type { Component } from 'vue'
import type { RouteRecordNormalized } from 'vue-router'

// 只采用记录本身的 meta，父路由授权不向下传播。
export function routePanels(routes: RouteRecordNormalized[]): DockPanel[] {
  return routes.flatMap((r) => {
    const dock = r.meta.dock
    const component = r.components?.default
    if (!dock || !component || r.redirect || r.aliasOf) return []
    const options = dock === true ? {} : dock
    if (options.enabled === false) return []
    const props = r.props.default
    return [
      {
        ...options,
        id: options.id ?? String(r.name ?? r.path),
        component,
        title: r.meta.title ?? r.path,
        icon: typeof r.meta.icon === 'string' ? r.meta.icon : undefined,
        props: { ...(typeof props === 'object' ? props : {}), ...options.props },
      },
    ]
  })
}
export function catalog(manual: DockPanel[], routes: RouteRecordNormalized[]) {
  const result = new Map<string, DockPanel>()
  for (const panel of [...routePanels(routes), ...manual]) {
    if (panel.enabled === false) {
      result.delete(panel.id)
      continue
    }
    const source = toRaw(panel.component)
    const component =
      typeof source === 'function' &&
      !('props' in source) &&
      !('displayName' in source) &&
      !('render' in source)
        ? defineAsyncComponent(source as () => Promise<Component>)
        : source
    result.set(panel.id, { ...panel, component: markRaw(component) })
  }
  return result
}
