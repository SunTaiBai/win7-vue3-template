<!--
  基础组件主题示例。
  @author SGJ
-->
<script setup lang="ts">
import 'katex/dist/katex.min.css'

import katex from 'katex'
import {
  NA,
  NAvatar,
  NAvatarGroup,
  NBadge,
  NBlockquote,
  NButton,
  NButtonGroup,
  NCode,
  NDivider,
  NEl,
  NElement,
  NEllipsis,
  NEquation,
  NFloatButton,
  NFloatButtonGroup,
  NGradientText,
  NH1,
  NH2,
  NH3,
  NH4,
  NH5,
  NH6,
  NHighlight,
  NHr,
  NIcon,
  NIconWrapper,
  NLi,
  NOl,
  NP,
  NPerformantEllipsis,
  NSpace,
  NTag,
  NText,
  NUl,
} from 'naive-ui'

import { BaseIcon } from '@/core'

import PreviewCard from './PreviewCard.vue'
import { picture } from './samples'
</script>
<template>
  <PreviewCard id="buttons">
    <NSpace vertical>
      <NButtonGroup>
        <NButton>前一天</NButton>
        <NButton type="primary">今天</NButton>
        <NButton>后一天</NButton>
      </NButtonGroup>
      <NSpace>
        <NButton
          secondary
          type="success"
        >
          已通过
        </NButton>
        <NButton
          ghost
          type="primary"
        >
          描边
        </NButton>
        <NButton text>文字</NButton>
        <NButton loading>加载中</NButton>
      </NSpace>
    </NSpace>
  </PreviewCard>
  <PreviewCard id="icons">
    <NSpace align="center">
      <NBadge :value="6">
        <NIconWrapper :size="36">
          <NIcon :size="20"><BaseIcon name="layers" /></NIcon>
        </NIconWrapper>
      </NBadge>
      <NBadge dot><NAvatar>周</NAvatar></NBadge>
      <NAvatarGroup :options="[{ src: picture }, { src: picture }]" />
    </NSpace>
  </PreviewCard>
  <PreviewCard id="typography">
    <NH1>一级标题</NH1>
    <NH2>二级标题</NH2>
    <NH3>三级标题</NH3>
    <NH4>四级标题</NH4>
    <NH5>五级标题</NH5>
    <NH6>六级标题</NH6>
    <NP>
      这是一段
      <NText type="success">强调文字</NText>
      和
      <NA href="#preview">页内链接</NA>
      。
    </NP>
    <NHr />
    <NBlockquote>保持文字与背景的对比度。</NBlockquote>
    <NOl><NLi>选择皮肤</NLi></NOl>
    <NUl><NLi>查看预览</NLi></NUl>
  </PreviewCard>
  <PreviewCard id="text">
    <NGradientText
      type="info"
      :size="24"
    >
      主题实验室
    </NGradientText>
    <NDivider />
    <NHighlight
      text="搜索并高亮主题变量"
      :patterns="['主题']"
    />
    <div><NEllipsis style="max-width: 140px">鼠标悬停查看被省略的完整文字</NEllipsis></div>
    <NPerformantEllipsis style="max-width: 130px">适合长列表的高性能省略文字</NPerformantEllipsis>
  </PreviewCard>
  <PreviewCard id="element">
    <NElement>
      <NSpace>
        <NTag
          type="info"
          closable
        >
          进行中
        </NTag>
        <NTag type="warning">待检查</NTag>
        <NTag
          type="success"
          round
        >
          已完成
        </NTag>
      </NSpace>
    </NElement>
    <NEl style="margin-top: 12px; color: var(--primary-color)">跟随主题的文字</NEl>
  </PreviewCard>
  <PreviewCard id="code">
    <NCode
      internal-no-highlight
      code="const total = price * count"
    />
    <NEquation
      value="a^2 + b^2 = c^2"
      :katex="katex"
    />
  </PreviewCard>
  <PreviewCard id="float">
    <NFloatButtonGroup
      position="relative"
      style="width: max-content"
    >
      <NFloatButton type="primary">＋</NFloatButton>
      <NFloatButton>？</NFloatButton>
    </NFloatButtonGroup>
  </PreviewCard>
</template>
