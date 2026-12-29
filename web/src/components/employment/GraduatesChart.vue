<script setup>
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { buildGraduatesOption } from '../../lib/employmentOptions.js'

const props = defineProps({
  data: { type: Array, default: () => [] },
  forecast: { type: Array, default: () => [] },
  height: { type: Number, default: 340 },
})

const option = computed(() => buildGraduatesOption(props.data, props.forecast))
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
    暂无毕业生数据
  </div>
</template>
