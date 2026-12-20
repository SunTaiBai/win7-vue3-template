<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ name: string; size?: number | string }>()
const width = computed(() =>
  typeof props.size === 'number' ? `${props.size}px` : (props.size ?? '1em'),
)
const image = computed(() =>
  /^(ion|custom):[a-z0-9-]+$/.test(props.name)
    ? `url("${import.meta.env.BASE_URL}icon-library/${props.name.replace(':', '/')}.svg")`
    : undefined,
)
</script>
<template>
  <span
    v-if="image"
    aria-hidden="true"
    class="app-icon"
    :style="{ width, height: width, maskImage: image, WebkitMaskImage: image }"
  />
</template>
<style scoped>
.app-icon {
  display: inline-block;
  flex: none;
  vertical-align: -0.125em;
  background: currentColor;
  -webkit-mask: center/contain no-repeat;
  mask: center/contain no-repeat;
}
</style>
