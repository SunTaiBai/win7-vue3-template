<!--
  数据展示组件主题示例。
  @author SGJ
-->
<script setup lang="ts">
import { ref } from 'vue'

import {
  NButton,
  NCalendar,
  NCard,
  NCarousel,
  NCarouselItem,
  NCollapse,
  NCollapseItem,
  NCollapseTransition,
  NCountdown,
  NDataTable,
  NDescriptions,
  NDescriptionsItem,
  NDivider,
  NImage,
  NImageGroup,
  NInfiniteScroll,
  NList,
  NListItem,
  NLog,
  NMarquee,
  NNumberAnimation,
  NProgress,
  NQrCode,
  NScrollbar,
  NSpace,
  NStatistic,
  NTable,
  NTbody,
  NTd,
  NTh,
  NThead,
  NThing,
  NTime,
  NTimeline,
  NTimelineItem,
  NTr,
  NTree,
  NVirtualList,
  NWatermark,
} from 'naive-ui'

import PreviewCard from './PreviewCard.vue'
import { options, picture, tree } from './samples'
/** 示例时间基准、折叠开关与滚动加载数量。 */
const now = Date.now(),
  open = ref(true),
  count = ref(12)
/** 用于演示设备数量排序的列配置。 */
const columns = [
  { title: '区域', key: 'label' },
  { title: '设备数', key: 'count', sorter: 'default' as const },
]
/** 从样本记录中提取稳定的表格行键。 */
const rowKey = (row: (typeof options)[number]) => row.key
/** 日志组件的示例文本行。 */
const lines = Array.from(
  { length: 12 },
  (_, i) => `09:${String(i).padStart(2, '0')}  设备记录同步完成`,
)
/** 虚拟滚动组件的记录集合。 */
const items = Array.from({ length: 200 }, (_, key) => ({
  key,
  label: `虚拟列表 · 设备 ${key + 1}`,
}))
</script>
<template>
  <PreviewCard id="table">
    <NDataTable
      :columns="columns"
      :data="options"
      :row-key="rowKey"
      striped
      :pagination="{ pageSize: 3 }"
    />
  </PreviewCard>
  <PreviewCard id="simple">
    <NTable striped>
      <NThead>
        <NTr>
          <NTh>名称</NTh>
          <NTh>数量</NTh>
        </NTr>
      </NThead>
      <NTbody>
        <NTr
          v-for="row in options"
          :key="row.key"
        >
          <NTd>{{ row.label }}</NTd>
          <NTd>{{ row.count }}</NTd>
        </NTr>
      </NTbody>
    </NTable>
  </PreviewCard>
  <PreviewCard id="list">
    <NList bordered>
      <NListItem
        v-for="row in options.slice(0, 2)"
        :key="row.key"
      >
        <NThing
          :title="row.label"
          description="最近更新 · 10 分钟前"
        >
          运行设备 {{ row.count }} 台
        </NThing>
      </NListItem>
    </NList>
  </PreviewCard>
  <PreviewCard id="tree">
    <NTree
      :data="tree"
      checkable
      default-expand-all
    />
  </PreviewCard>
  <PreviewCard id="stat">
    <NStatistic label="累计运行时长">
      <NNumberAnimation
        :from="0"
        :to="1286"
      />
      <template #suffix>小时</template>
    </NStatistic>
    <NProgress
      type="line"
      :percentage="72"
    />
    <NProgress
      type="circle"
      :percentage="88"
      style="width: 86px"
    />
  </PreviewCard>
  <PreviewCard id="time">
    <NSpace vertical>
      <NTime :time="now" />
      <NCountdown :duration="3600000" />
      <NTimeline>
        <NTimelineItem
          title="检查完成"
          type="success"
          time="09:20"
        />
        <NTimelineItem
          title="开始巡检"
          type="info"
          time="09:00"
        />
      </NTimeline>
    </NSpace>
  </PreviewCard>
  <PreviewCard id="desc">
    <NCard
      title="机房概况"
      size="small"
    >
      <NDescriptions
        :column="2"
        label-placement="top"
      >
        <NDescriptionsItem label="责任人">李明</NDescriptionsItem>
        <NDescriptionsItem label="设备数">24 台</NDescriptionsItem>
      </NDescriptions>
    </NCard>
  </PreviewCard>
  <PreviewCard id="collapse">
    <NCollapse default-expanded-names="base">
      <NCollapseItem
        title="基础信息"
        name="base"
      >
        设备巡检记录
      </NCollapseItem>
      <NCollapseItem
        title="更多信息"
        name="more"
      >
        两项任务待确认
      </NCollapseItem>
    </NCollapse>
    <NButton
      size="small"
      @click="open = !open"
    >
      切换动画
    </NButton>
    <NCollapseTransition :show="open">可展开的补充说明</NCollapseTransition>
  </PreviewCard>
  <PreviewCard id="calendar"><NCalendar style="height: 340px" /></PreviewCard>
  <PreviewCard id="images">
    <NImageGroup>
      <NImage
        :src="picture"
        width="100"
        alt="山景"
      />
    </NImageGroup>
    <NCarousel
      style="height: 135px; margin-top: 12px"
      show-arrow
    >
      <NCarouselItem
        v-for="i in 3"
        :key="i"
      >
        <div class="grid h-full place-items-center bg-primary text-on-primary">第 {{ i }} 张</div>
      </NCarouselItem>
    </NCarousel>
  </PreviewCard>
  <PreviewCard id="qr">
    <NWatermark
      content="主题实验室"
      :width="110"
      :height="65"
    >
      <NQrCode value="JSJ · 主题实验室" />
    </NWatermark>
  </PreviewCard>
  <PreviewCard id="log">
    <NLog
      :rows="4"
      :lines="lines"
    />
    <NMarquee>运行状态正常，下一次计划巡检时间为明天上午九点。</NMarquee>
  </PreviewCard>
  <PreviewCard id="scroll">
    <NScrollbar style="max-height: 80px">
      <div
        v-for="line in lines"
        :key="line"
      >
        {{ line }}
      </div>
    </NScrollbar>
    <NDivider />
    <NVirtualList
      style="height: 110px"
      :item-size="28"
      :items="items"
    >
      <template #default="{ item }">
        <div style="height: 28px">{{ item.label }}</div>
      </template>
    </NVirtualList>
    <NDivider />
    <NInfiniteScroll
      style="height: 84px"
      @load="count += 10"
    >
      <div
        v-for="i in count"
        :key="i"
      >
        滚动加载 · {{ i }}
      </div>
    </NInfiniteScroll>
  </PreviewCard>
</template>
