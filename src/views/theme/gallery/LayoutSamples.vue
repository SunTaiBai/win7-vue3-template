<!--
  布局组件主题示例。
  @author SGJ
-->
<script setup lang="ts">
import {
  NAffix,
  NAnchor,
  NAnchorLink,
  NBackTop,
  NBreadcrumb,
  NBreadcrumbItem,
  NButton,
  NCol,
  NDivider,
  NDropdown,
  NFlex,
  NGi,
  NGrid,
  NGridItem,
  NLayout,
  NLayoutContent,
  NLayoutFooter,
  NLayoutHeader,
  NLayoutSider,
  NMenu,
  NPageHeader,
  NPagination,
  NRow,
  NSplit,
  NStep,
  NSteps,
  NTab,
  NTabPane,
  NTabs,
} from 'naive-ui'

import PreviewCard from './PreviewCard.vue'
import { options, tree } from './samples'
</script>
<template>
  <PreviewCard id="layout">
    <NLayout>
      <NLayoutHeader
        bordered
        class="p-2"
      >
        顶部导航
      </NLayoutHeader>
      <NLayout has-sider>
        <NLayoutSider
          bordered
          :width="78"
          class="p-2"
        >
          侧栏
        </NLayoutSider>
        <NLayoutContent class="bg-hover p-5">内容区</NLayoutContent>
      </NLayout>
      <NLayoutFooter
        bordered
        class="p-2"
      >
        页脚
      </NLayoutFooter>
    </NLayout>
  </PreviewCard>
  <PreviewCard id="grid">
    <NGrid
      :cols="2"
      :x-gap="8"
    >
      <NGi class="bg-hover p-3">左栏</NGi>
      <NGridItem class="bg-selected p-3">右栏</NGridItem>
    </NGrid>
    <NRow :gutter="8">
      <NCol :span="8">1 / 3</NCol>
      <NCol :span="16">2 / 3</NCol>
    </NRow>
    <NFlex justify="space-between">
      <span>弹性布局</span>
      <span>两端对齐</span>
    </NFlex>
  </PreviewCard>
  <PreviewCard id="split">
    <NSplit
      style="height: 100px"
      :min="0.2"
      :max="0.8"
    >
      <template #1><div class="h-full bg-hover p-2">左侧</div></template>
      <template #2><div class="h-full bg-selected p-2">右侧</div></template>
    </NSplit>
  </PreviewCard>
  <PreviewCard id="header">
    <NPageHeader
      title="生产概览"
      subtitle="本周"
    >
      <template #header>
        <NBreadcrumb>
          <NBreadcrumbItem>工作台</NBreadcrumbItem>
          <NBreadcrumbItem>概览</NBreadcrumbItem>
        </NBreadcrumb>
      </template>
    </NPageHeader>
  </PreviewCard>
  <PreviewCard id="menu">
    <NMenu
      :options="tree"
      default-value="a"
    />
    <NDropdown
      trigger="click"
      :options="options"
    >
      <NButton>选择区域</NButton>
    </NDropdown>
  </PreviewCard>
  <PreviewCard id="tabs">
    <NTabs type="line">
      <NTabPane
        name="info"
        tab="概览"
      >
        运行数据
      </NTabPane>
      <NTabPane
        name="history"
        tab="历史"
      >
        历史记录
      </NTabPane>
    </NTabs>
    <NTabs type="segment">
      <NTab name="day">日</NTab>
      <NTab name="week">周</NTab>
    </NTabs>
  </PreviewCard>
  <PreviewCard id="steps">
    <NSteps
      :current="2"
      size="small"
    >
      <NStep title="填写" />
      <NStep title="核对" />
      <NStep title="提交" />
    </NSteps>
    <NDivider />
    <NPagination
      :page-count="8"
      :page-slot="5"
    />
  </PreviewCard>
  <PreviewCard id="anchor">
    <NAnchor>
      <NAnchorLink
        title="回到组件预览"
        href="#preview"
      />
    </NAnchor>
    <div
      id="affix-box"
      style="height: 100px; overflow: auto"
    >
      <NAffix
        :top="0"
        listen-to="#affix-box"
        :trigger-top="0"
      >
        <div class="bg-hover p-2">固定标题</div>
      </NAffix>
      <p
        v-for="i in 8"
        :key="i"
      >
        内容 {{ i }}
      </p>
    </div>
    <NBackTop
      :show="true"
      :right="22"
      :bottom="24"
    />
  </PreviewCard>
</template>
