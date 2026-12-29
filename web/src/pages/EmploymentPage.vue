<script setup>
import { computed, onMounted, ref } from 'vue'
import { useEmploymentData } from '../composables/useEmploymentData.js'
import GraduatesChart from '../components/employment/GraduatesChart.vue'
import EnrollmentRateChart from '../components/employment/EnrollmentRateChart.vue'
import IndustryChart from '../components/employment/IndustryChart.vue'
import UnemploymentChart from '../components/employment/UnemploymentChart.vue'
import SourceNote from '../components/ui/SourceNote.vue'

const {
  graduates,
  forecast,
  industry,
  unemployment,
  meta,
  loading,
  error,
  ensureLoaded,
  firstGraduates,
  latestGraduates,
  latestIndustry,
  latestUnemployment,
  graduatesYoy,
  graduatesMultiple,
  kpis,
} = useEmploymentData()

const industryMetric = ref('pct')
const industryNote = computed(() => {
  const r = latestIndustry.value
  if (!r) return '单位：%'
  return `2024 年：第一产业 ${r.primary_pct.toFixed(1)}%、第二产业 ${r.secondary_pct.toFixed(1)}%、第三产业 ${r.tertiary_pct.toFixed(1)}%`
})

const TONE_CLASS = {
  primary: 'text-[#2563eb]',
  purple: 'text-[#7c3aed]',
  neutral: 'text-[#0f172a]',
  warning: 'text-[#d97706]',
  danger: 'text-[#dc2626]',
}

const forecastSummary = computed(() => {
  const f = forecast.value
  if (!f.length) return null
  const peak = f.reduce((best, r) => (r.graduates_wan > best.graduates_wan ? r : best), f[0])
  const get = y => f.find(r => r.year === y)
  return {
    first: f[0],
    peak,
    y2030: get(2030),
    y2035: get(2035),
    y2040: get(2040),
    last: f[f.length - 1],
    ku: f[0]?.undergrad_coefficient_pct,
    kp: f[0]?.postgrad_coefficient_pct,
  }
})

const sourceText = computed(
  () =>
    (meta.value?.source || '教育部《全国教育事业发展统计公报》；国家统计局《中国统计年鉴》') +
    '；毕业生预测另取本站 full_population_projection.csv 分年龄人口投影',
)
const asOfText = computed(() => {
  const c = meta.value?.cutoff
  if (!c) return '毕业生、毛入学率、失业率截至 2025 年；三次产业截至 2024 年；毕业生预测推演至 2045 年'
  return `毕业生与毛入学率截至 ${c.graduates}；毕业生预测 ${c.graduates_forecast || '2026–2045 年（情景推演）'}；三次产业截至 ${c.employment_industry}；城镇调查失业率截至 ${c.unemployment}`
})

const headline = computed(() => {
  if (!firstGraduates.value || !latestGraduates.value) return '从大学毕业生到劳动力市场'
  return `${firstGraduates.value.year} 年 ${firstGraduates.value.graduates_wan.toFixed(0)} 万 → ${latestGraduates.value.year} 年 ${latestGraduates.value.graduates_wan.toFixed(0)} 万大学毕业生`
})

onMounted(() => {
  ensureLoaded().catch(() => {})
})

function retry() {
  ensureLoaded().catch(() => {})
}
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <!-- 标题区 -->
    <header class="pb-5 pt-9">
      <p class="kick"><i class="block h-1 w-1 rounded-full bg-[#2563eb]"></i>就业</p>
      <h1 class="mt-4 text-3xl font-bold tracking-tight text-[#0f172a]">就业与高等教育</h1>
      <p class="mt-2 text-sm text-[#64748b]">{{ headline }}</p>
      <p class="mt-1 text-[11.5px] text-[#94a3b8]">
        从「教育」到「就业」：毕业生规模、毛入学率、就业结构与城镇调查失业率
      </p>
    </header>

    <!-- 加载态：骨架屏，不白屏 -->
    <div v-if="loading" class="space-y-4" aria-busy="true" aria-live="polite">
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div v-for="i in 4" :key="i" class="panel animate-pulse p-4">
          <div class="h-3 w-20 rounded bg-[#eef2f7]"></div>
          <div class="mt-3 h-7 w-24 rounded bg-[#eef2f7]"></div>
          <div class="mt-2 h-2.5 w-28 rounded bg-[#f1f5f9]"></div>
        </div>
      </div>
      <div class="panel h-[380px] animate-pulse"></div>
      <div class="grid gap-4 lg:grid-cols-2">
        <div class="panel h-[320px] animate-pulse"></div>
        <div class="panel h-[320px] animate-pulse"></div>
      </div>
      <p class="text-center text-xs text-[#94a3b8]">正在加载就业数据…</p>
    </div>

    <!-- 错误态 -->
    <div v-else-if="error" class="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span class="text-sm font-medium text-[#dc2626]">数据加载失败</span>
      <span class="max-w-md break-words text-xs text-[#94a3b8]">{{ error }}</span>
      <button class="btn btn-primary btn-sm" @click="retry">重试</button>
    </div>

    <div v-else class="space-y-4">
      <!-- KPI -->
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div v-for="k in kpis" :key="k.key" class="panel p-4">
          <p class="text-[11.5px] text-[#64748b]">{{ k.label }}</p>
          <p class="mt-2 flex items-baseline gap-1">
            <span class="text-[26px] font-bold leading-none tabular-nums" :class="TONE_CLASS[k.tone]">{{ k.value }}</span>
            <span class="text-[11.5px] text-[#94a3b8]">{{ k.unit }}</span>
          </p>
          <p class="mt-2 text-[11px] leading-snug text-[#94a3b8]">{{ k.note }}</p>
        </div>
      </div>

      <!-- 主图：大学毕业生人数（实测 + 预测） -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 class="text-base font-semibold text-[#0f172a]">每年大学毕业生人数</h2>
          <span class="text-[11px] text-[#94a3b8]">2000–2025 实测 · 2026–2045 预测 · 单位：万人</span>
        </div>
        <GraduatesChart :data="graduates" :forecast="forecast" :height="370" class="mt-2" />
        <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          蓝色实线为实测：全国普通高等学校毕业生人数 = <b>普通、职业本专科毕业生</b> + <b>研究生毕业生</b>，不含成人本专科、网络本专科。
          {{ latestGraduates?.year }} 年为 {{ latestGraduates?.undergrad_graduates_wan.toFixed(2) }} + {{ latestGraduates?.postgraduate_graduates_wan.toFixed(2) }} =
          <b>{{ latestGraduates?.graduates_wan.toFixed(2) }} 万人</b>；2021→2022 年增加 149.7 万，是长序列里最大的一次台阶，读图时不宜直接外推。
        </p>
        <p v-if="forecastSummary" class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b>橙色虚线为预测（{{ forecastSummary.first.year }}–{{ forecastSummary.last.year }}）：</b>按「对应入学队列 18 岁人口 × 毕业生产出系数」推演——
          本专科取 t−4 年为中心的 18 岁人口 3 年均值 × <b>{{ forecastSummary.ku.toFixed(2) }}%</b>，研究生取 t−6 年为中心的 18 岁人口 3 年均值 × <b>{{ forecastSummary.kp.toFixed(2) }}%</b>，
          系数由 {{ latestGraduates?.year }} 年实测反推并冻结。毛入学率（{{ latestGraduates?.gross_enrollment_rate_pct }}%）是「在学人数 ÷ 18–22 岁适龄人口」的存量比，并不等于年度毕业生产出率，故不直接相乘。
          基线预计 {{ forecastSummary.first.year }} 年 {{ forecastSummary.first.graduates_wan.toFixed(0) }} 万、{{ forecastSummary.y2030.year }} 年 {{ forecastSummary.y2030.graduates_wan.toFixed(0) }} 万，于
          <b>{{ forecastSummary.peak.year }} 年见顶 {{ forecastSummary.peak.graduates_wan.toFixed(0) }} 万</b>后回落，{{ forecastSummary.y2040.year }} 年约 {{ forecastSummary.y2040.graduates_wan.toFixed(0) }} 万；浅橙区上下限为系数 ±5% 敏感性情景。
        </p>
        <p v-if="forecastSummary" class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b>回测与不确定性：</b>用冻结的 {{ latestGraduates?.year }} 年系数回测 2015–2025 年，MAPE 为 46.5%（近三年 2.5%）；若每期只用前 3 年系数样本外滚动外推，MAPE 为 15.0% 且逐年低估，反映升学比例持续上行与 2021→2022 年政策台阶。预测同时受人口投影假设、招生/考研政策变化影响，<b>属情景推演，非官方预测</b>。
        </p>
        <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b>口径提醒：</b>这是统计公报的实测「毕业生数」，不是就业工作发布会上更早使用的「高校毕业生规模」（如 2025 届约 1222 万、2024 届约 1179 万，按届预计、统计时点不同）。本站所有数值统一用前者。
        </p>
      </section>

      <!-- 两张副图 -->
      <div class="grid gap-4 lg:grid-cols-2">
        <section class="panel p-4 sm:p-5">
          <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 class="text-base font-semibold text-[#0f172a]">高等教育毛入学率</h2>
            <span class="text-[11px] text-[#94a3b8]">2000–2025 · %</span>
          </div>
          <EnrollmentRateChart :data="graduates" :height="300" class="mt-2" />
          <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
            从 2000 年 12.5% 升至 2025 年 61.3%，2019 年首次跨过 50%。这是毕业生人数持续增长的源头。
          </p>
        </section>

        <section class="panel p-4 sm:p-5">
          <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 class="text-base font-semibold text-[#0f172a]">城镇调查失业率</h2>
            <span class="text-[11px] text-[#94a3b8]">2018–2025 · %</span>
          </div>
          <UnemploymentChart :data="unemployment" :height="300" class="mt-2" />
          <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
            实线为 1–12 月平均、虚线为 12 月值。近几年在 5% 附近波动；2018 年只有年末值。未采用口径中断的 16–24 岁青年失业率。
          </p>
        </section>
      </div>

      <!-- 三次产业就业结构 -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-semibold text-[#0f172a]">全国就业人员与三次产业就业结构</h2>
            <p class="mt-0.5 text-[11px] text-[#94a3b8]">{{ industryNote }} · 2000–2024</p>
          </div>
          <label class="flex items-center gap-2 text-[11px] text-[#94a3b8]">
            显示：
            <select
              v-model="industryMetric"
              class="select select-sm border-[#e2e8f0] bg-white text-xs text-[#0f172a]"
            >
              <option value="pct">占比（%）</option>
              <option value="wan">人数（万人）</option>
            </select>
          </label>
        </div>
        <IndustryChart :data="industry" :metric="industryMetric" :height="340" class="mt-2" />
        <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          第一产业就业占比由 2000 年 50.0% 降至 2024 年 22.2%，第三产业由 27.5% 升至 48.8%；全国就业人员 2014 年达峰（76349 万）后缓慢回落。
          2025 年统计公报只公布总量 72504 万人（城镇就业 47535 万，占 65.6%），没有分产业数，故结构图截至 2024 年。
        </p>
      </section>

      <SourceNote
        :source="sourceText"
        caliber="毕业生人数 = 普通、职业本专科毕业生 + 研究生毕业生，不含成人/网络本专科；这是统计公报实测「毕业生数」，不是「高校毕业生规模」预计数。2026 年起预测按 t−4（本专科）/ t−6（研究生）入学队列 18 岁人口均值 × 2025 年实测反推产出系数（75.35% / 8.11%）推演，非官方预测；就业人员为年末数，三次产业占比合计 100%；城镇调查失业率为 1–12 月平均（2018 年仅有 12 月值）。"
        :asof="asOfText"
      />
    </div>
  </div>
</template>
