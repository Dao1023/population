<script setup>
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { buildSupplyOption } from '../../lib/cohortOptions.js'

const props = defineProps({
  age18: { type: Array, default: () => [] },
  graduates: { type: Array, default: () => [] },
  forecast: { type: Array, default: () => [] },
  height: { type: Number, default: 370 },
})

const option = computed(() => buildSupplyOption(props.age18, props.graduates, props.forecast))
const hasData = computed(() => Boolean(option.value.series?.length))
</script>

<template>
  <v-chart
    v-if="hasData"
    :option="option"
    :style="{ height: height + 'px', width: '100%' }"
    autoresize
  />
  <div v-else class="flex items-center justify-center text-xs text-[#94a3b8]" :style="{ height: height + 'px' }">
    暂无 18 岁人口或毕业生数据
  </div>
</template>
