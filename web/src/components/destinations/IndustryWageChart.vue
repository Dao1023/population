<script setup>
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { buildIndustryWageOption } from '../../lib/destinationsOptions.js'

const props = defineProps({
  data: { type: Array, default: () => [] },
  height: { type: Number, default: 520 },
})

const option = computed(() => buildIndustryWageOption(props.data))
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
    暂无分行业工资数据
  </div>
</template>
