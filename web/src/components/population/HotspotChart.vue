<script setup>
import { computed, ref } from 'vue'
import VChart from 'vue-echarts'
import SourceNote from '../ui/SourceNote.vue'
import { HOTSPOT_CORE, buildHotspotDetailOption, buildHotspotHeatmapOption } from '../../lib/hotspotOptions.js'

const props = defineProps({
  // { years: number[], series: [{ name, centerAge, data, peakYear, peakValue }] }
  hotspotData: { type: Object, required: true },
  // 同一年份轴上的总人口指数 [{ year, value }]（参照线，可选）
  populationIndex: { type: Array, default: () => [] },
  currentYear: { type: Number, default: null },
  hotspots: { type: Array, default: () => [] },
  sigma: { type: Number, default: 1 },
})
const emit = defineEmits(['update:sigma'])

const series = computed(() => props.hotspotData.series ?? [])
const years = computed(() => props.hotspotData.years ?? [])

// 默认只突出核心品类「婚房」；点热力矩阵的格子 / 品类胶囊可切换
const selectedName = ref(HOTSPOT_CORE)
const activeSeries = computed(
  () => series.value.find(s => s.name === selectedName.value) || series.value[0] || null,
)
const activeName = computed(() => activeSeries.value?.name ?? '')

const heatmapOption = computed(() =>
  buildHotspotHeatmapOption({ years: years.value, series: series.value, selectedName: activeName.value }),
)

const populationIndexValues = computed(() => {
  if (!props.populationIndex.length) return []
  const byYear = new Map(props.populationIndex.map(d => [d.year, d.value]))
  return years.value.map(y => byYear.get(y) ?? null)
})

const detailOption = computed(() =>
  buildHotspotDetailOption({
    years: years.value,
    series: activeSeries.value,
    populationIndex: populationIndexValues.value,
    currentYear: props.currentYear,
  }),
)

const currentIndex = computed(() => {
  if (!activeSeries.value || props.currentYear == null) return null
  const i = years.value.indexOf(props.currentYear)
  return i >= 0 ? activeSeries.value.data[i] : null
})

// 全期（不受时间窗口影响）峰值年：系列按中心年龄升序，峰值年也随之变晚
const peakSpan = computed(() => {
  if (series.value.length < 2) return ''
  const first = series.value[0]
  const last = series.value[series.value.length - 1]
  return `${first.name} ${first.peakYear} → … → ${last.name} ${last.peakYear}`
})

function onHeatmapClick(params) {
  const v = params?.value
  if (!Array.isArray(v)) return
  const s = series.value[v[1]]
  if (s) selectedName.value = s.name
}

const allOn = computed(() => props.hotspots.length > 0 && props.hotspots.every(h => h.enabled))
function toggleAll() {
  const next = !allOn.value
  props.hotspots.forEach(h => { h.enabled = next })
}

function onSigmaInput(e) {
  emit('update:sigma', Number(e.target.value))
}
</script>

<template>
  <div class="px-4 pb-4 pt-5">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="text-base font-semibold text-[#0f172a]">消费热点指数</h2>
        <p class="mt-1 text-[13px] leading-5 text-[#64748b]">
          每个品类以 2020 年 = 100 折算。看格子深浅：越深，那一年相对 2020 年越热。
        </p>
      </div>
      <span class="rounded-full border border-[#dbeafe] bg-[#eff6ff] px-2.5 py-1 text-[11px] font-semibold text-[#2563eb]">2020 = 100</span>
    </div>

    <template v-if="series.length">
      <p v-if="peakSpan" class="mt-2 text-[12px] text-[#64748b]">
        行按中心年龄从小到大排：年龄越大，峰值年份越晚 —— {{ peakSpan }}。
      </p>

      <v-chart
        class="mt-1"
        :option="heatmapOption"
        style="height: 400px; width: 100%"
        autoresize
        @click="onHeatmapClick"
      />
      <p class="text-[11px] text-[#94a3b8]">点任意格子（或下方品类）看该品类的走势。</p>

      <div class="mt-3 border-t border-[#eef2f7] pt-3">
        <div class="flex flex-wrap gap-1.5" role="group" aria-label="选择品类">
          <button
            v-for="s in series"
            :key="s.name"
            type="button"
            class="rounded-full border px-2.5 py-1 text-[12px] transition-colors"
            :class="s.name === activeName
              ? 'border-[#2563eb] bg-[#2563eb] font-semibold text-white'
              : 'border-[#e2e8f0] bg-white text-[#475569] hover:border-[#93c5fd]'"
            :aria-pressed="s.name === activeName"
            @click="selectedName = s.name"
          >
            {{ s.name }} <span :class="s.name === activeName ? 'text-[#dbeafe]' : 'text-[#94a3b8]'">{{ s.centerAge }}岁</span>
          </button>
        </div>

        <div class="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h3 class="text-[15px] font-semibold text-[#0f172a]">{{ activeSeries.name }} · {{ activeSeries.centerAge }} 岁</h3>
          <span class="text-[12px] text-[#64748b]">全期峰值 {{ activeSeries.peakYear }} 年 · {{ activeSeries.peakValue.toFixed(0) }}</span>
          <span v-if="currentIndex !== null" class="text-[12px] text-[#64748b]">{{ currentYear }} 年 · {{ currentIndex.toFixed(1) }}</span>
        </div>
        <v-chart :option="detailOption" style="height: 300px; width: 100%" autoresize />
      </div>
    </template>
    <p v-else class="mt-3 text-sm text-[#94a3b8]">没有启用的品类。请到下方「模型参数」里勾选。</p>

    <details class="mt-3 rounded-xl border border-[#e7ebf1] bg-[#fbfcfe] px-4 py-3">
      <summary class="cursor-pointer select-none text-[13px] font-semibold text-[#334155]">
        模型参数
        <span class="ml-1 font-normal text-[#94a3b8]">中心年龄 · 分布宽度 σ · 显示开关</span>
      </summary>
      <p class="mt-2 text-[11.5px] leading-5 text-[#64748b]">
        热度 = Σ 各年龄人口 × 正态权重，权重 = exp(−½((年龄 − 中心年龄) / σ)²)；指数 = 当年热度 ÷ 2020 年热度 × 100。
        中心年龄和 σ 是模型假设，不是实测消费数据。
      </p>
      <div class="mt-3 flex items-center gap-3">
        <span class="whitespace-nowrap text-sm text-[#334155]">分布宽度 σ = {{ sigma }}</span>
        <input
          type="range"
          :value="sigma"
          min="0.1"
          max="3"
          step="0.1"
          class="range range-sm range-accent max-w-xs flex-1"
          @input="onSigmaInput"
        />
      </div>
      <div class="mt-2 flex items-center justify-between">
        <span class="text-[12px] text-[#64748b]">中心年龄（岁）与显示</span>
        <button class="btn btn-xs btn-ghost" type="button" @click="toggleAll">{{ allOn ? '全不选' : '全选' }}</button>
      </div>
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="h in hotspots" :key="h.name">
          <label class="flex cursor-pointer items-center gap-2 py-1">
            <input type="checkbox" v-model="h.enabled" class="checkbox checkbox-sm checkbox-accent" />
            <span class="label-text text-sm">{{ h.name }} {{ h.centerAge }} 岁</span>
          </label>
          <input v-model.number="h.centerAge" type="range" min="0" max="100" step="1" class="range range-sm range-accent" />
        </div>
      </div>
    </details>

    <SourceNote
      class="mt-3"
      source="国家统计局人口普查与年度人口数据（2020 年年龄结构）；本站消费热点模型"
      caliber="消费热点热度 = 按中心年龄、σ 岁的正态权重加权的人口数；指数 = 当年热度 ÷ 2020 年热度 × 100（2020 年 = 100）。中心年龄、σ 可在「模型参数」调整；该指数是人口结构推演，不是实测消费。"
      asof="2020 年为基期；1951–2200 为人口推演值"
    />
  </div>
</template>
