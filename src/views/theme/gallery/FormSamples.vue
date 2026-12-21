<!--
  表单控件主题示例。
  @author SGJ
-->
<script setup lang="ts">
import {
  NAutoComplete,
  NCascader,
  NCheckbox,
  NCheckboxGroup,
  NColorPicker,
  NDatePicker,
  NDivider,
  NDynamicInput,
  NDynamicTags,
  NForm,
  NFormItem,
  NFormItemCol,
  NFormItemGi,
  NFormItemGridItem,
  NFormItemRow,
  NGrid,
  NInput,
  NInputGroup,
  NInputGroupLabel,
  NInputNumber,
  NInputOtp,
  NLegacyTransfer,
  NMention,
  NRadio,
  NRadioButton,
  NRadioGroup,
  NRate,
  NSelect,
  NSlider,
  NSpace,
  NSwitch,
  NTimePicker,
  NTransfer,
  NTreeSelect,
  NUpload,
  NUploadDragger,
  NUploadFileList,
  NUploadTrigger,
} from 'naive-ui'

import PreviewCard from './PreviewCard.vue'
import { options, tree } from './samples'
</script>
<template>
  <PreviewCard id="inputs">
    <NSpace vertical>
      <NInput
        placeholder="输入设备名称"
        clearable
      />
      <NInputGroup>
        <NInputGroupLabel>编号</NInputGroupLabel>
        <NInput default-value="A-301" />
      </NInputGroup>
      <NInputNumber :default-value="12" />
      <NInputOtp :length="4" />
    </NSpace>
  </PreviewCard>
  <PreviewCard id="form">
    <NForm>
      <NFormItem
        label="项目名称"
        required
        validation-status="error"
        feedback="请填写项目名称"
      >
        <NInput />
      </NFormItem>
      <NGrid
        :cols="2"
        :x-gap="12"
      >
        <NFormItemGi label="负责人"><NInput placeholder="姓名" /></NFormItemGi>
        <NFormItemGridItem label="工号"><NInput placeholder="工号" /></NFormItemGridItem>
      </NGrid>
      <NFormItemRow label="备注">
        <NFormItemCol
          :span="24"
          :show-label="false"
        >
          <NInput placeholder="补充说明" />
        </NFormItemCol>
      </NFormItemRow>
    </NForm>
  </PreviewCard>
  <PreviewCard id="check">
    <NSpace vertical>
      <NRadioGroup default-value="a">
        <NRadio value="a">在线</NRadio>
        <NRadio value="b">离线</NRadio>
      </NRadioGroup>
      <NRadioGroup default-value="a">
        <NRadioButton value="a">按天</NRadioButton>
        <NRadioButton value="b">按周</NRadioButton>
      </NRadioGroup>
      <NCheckboxGroup :default-value="['a']">
        <NCheckbox value="a">温度</NCheckbox>
        <NCheckbox value="b">湿度</NCheckbox>
      </NCheckboxGroup>
    </NSpace>
  </PreviewCard>
  <PreviewCard id="slider">
    <NSpace vertical>
      <NSwitch default-value />
      <NSlider :default-value="65" />
      <NRate
        :default-value="4"
        allow-half
      />
      <NColorPicker default-value="#2563EB" />
    </NSpace>
  </PreviewCard>
  <PreviewCard id="select">
    <NSpace vertical>
      <NSelect
        :options="options"
        default-value="a"
      />
      <NCascader
        :options="tree"
        placeholder="选择区域"
      />
      <NTreeSelect
        :options="tree"
        placeholder="选择节点"
      />
    </NSpace>
  </PreviewCard>
  <PreviewCard id="date">
    <NSpace vertical>
      <NDatePicker
        type="date"
        clearable
      />
      <NTimePicker clearable />
    </NSpace>
  </PreviewCard>
  <PreviewCard id="suggest">
    <NSpace vertical>
      <NAutoComplete
        :options="options"
        placeholder="输入或选择区域"
      />
      <NMention
        :options="options"
        placeholder="输入 @ 提及区域"
      />
    </NSpace>
  </PreviewCard>
  <PreviewCard id="dynamic">
    <NDynamicInput :default-value="['生产一线']" />
    <NDivider />
    <NDynamicTags :default-value="['实时', '巡检']" />
  </PreviewCard>
  <PreviewCard id="upload">
    <NUpload
      abstract
      multiple
      :default-upload="false"
      :custom-request="({ onFinish }) => onFinish()"
    >
      <NUploadTrigger>
        <NUploadDragger>选择或拖入文件，仅作本地预览</NUploadDragger>
      </NUploadTrigger>
      <NUploadFileList />
    </NUpload>
  </PreviewCard>
  <PreviewCard id="transfer">
    <NTransfer
      :options="options"
      :default-value="['a']"
      style="height: 180px"
    />
  </PreviewCard>
  <PreviewCard id="legacy">
    <NLegacyTransfer
      :options="options"
      :default-value="['b']"
      style="height: 180px"
    />
  </PreviewCard>
</template>
