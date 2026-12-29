<script setup>
import { computed, onMounted, ref } from 'vue'
import { useEmploymentData } from '../composables/useEmploymentData.js'
import GraduatesChart from '../components/employment/GraduatesChart.vue'
import EnrollmentRateChart from '../components/employment/EnrollmentRateChart.vue'
import IndustryChart from '../components/employment/IndustryChart.vue'
import UnemploymentChart from '../components/employment/UnemploymentChart.vue'
import SupplyDemandChart from '../components/employment/SupplyDemandChart.vue'
import SupplyDemandIndexChart from '../components/employment/SupplyDemandIndexChart.vue'
import YouthUnemploymentChart from '../components/employment/YouthUnemploymentChart.vue'
import SourceNote from '../components/ui/SourceNote.vue'

const {
  graduates,
  forecast,
  industry,
  unemployment,
  supplyDemand,
  youthUnemployment,
  meta,
  loading,
  error,
  ensureLoaded,
  firstGraduates,
  latestGraduates,
  latestIndustry,
  latestUnemployment,
  supplySummary,
  latestYouth,
  youthStats,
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
  net: 'text-[#ea580c]',
}

/** 带正负号的百分比变化（负号用 U+2212） */
function signed(value, digits = 1) {
  if (!Number.isFinite(value)) return '—'
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(digits)}`
}

/** 青年失业率任意月份（未发布或超范围返回 null） */
function youthAt(month) {
  return youthUnemployment.value.find(r => r.month === month) || null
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
  return `毕业生与毛入学率截至 ${c.graduates}；毕业生预测 ${c.graduates_forecast || '2026–2045 年（情景推演）'}；三次产业截至 ${c.employment_industry}；城镇调查失业率截至 ${c.unemployment}；供需三口径截至 ${c.supply_demand || '2025 年'}；青年失业率（不含在校生，新口径）截至 ${c.youth_unemployment || '2026-11'}`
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
        从「教育」到「就业」：毕业生规模、毛入学率、供需三口径对照、就业结构与城镇调查失业率、青年失业率（新口径）
      </p>
    </header>

    <!-- 加载态：骨架屏，不白屏 -->
    <div v-if="loading" class="space-y-4" aria-busy="true" aria-live="polite">
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div
          v-for="i in 5"
          :key="i"
          class="panel animate-pulse p-4"
          :class="i === 5 ? 'col-span-2 lg:col-span-1' : ''"
        >
          <div class="h-3 w-20 rounded bg-[#eef2f7]"></div>
          <div class="mt-3 h-7 w-24 rounded bg-[#eef2f7]"></div>
          <div class="mt-2 h-2.5 w-28 rounded bg-[#f1f5f9]"></div>
        </div>
      </div>
      <div class="panel h-[380px] animate-pulse"></div>
      <div class="panel h-[460px] animate-pulse"></div>
      <div class="panel h-[260px] animate-pulse"></div>
      <div class="grid gap-4 lg:grid-cols-2">
        <div class="panel h-[320px] animate-pulse"></div>
        <div class="panel h-[320px] animate-pulse"></div>
      </div>
      <div class="panel h-[440px] animate-pulse"></div>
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
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div
          v-for="k in kpis"
          :key="k.key"
          class="panel p-4"
          :class="k.wide ? 'col-span-2 lg:col-span-1' : ''"
        >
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

      <!-- 新增 ①：毕业生供给 vs 就业吸纳（三口径同坐标系） -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 class="text-base font-semibold text-[#0f172a]">毕业生供给 vs 就业吸纳：三口径同坐标系</h2>
          <span class="text-[11px] text-[#94a3b8]">
            {{ supplySummary?.base.year }}–{{ supplySummary?.last.year }} · 单位：万人
          </span>
        </div>
        <SupplyDemandChart :data="supplyDemand" :height="330" class="mt-2" />
        <div v-if="supplySummary" class="mt-2 grid gap-2 sm:grid-cols-3">
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">{{ supplySummary.last.year }} 毕业生 ÷ 城镇新增就业（毛流量）</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#0f172a]">{{ supplySummary.last.graduates_to_new_jobs_pct.toFixed(1) }}</span>
              <span class="text-[11px] text-[#94a3b8]">%</span>
            </p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">{{ supplySummary.last.year }} 毕业生 ÷ 城镇就业净增（净流量）</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#ea580c]">{{ supplySummary.last.graduates_to_net_multiple?.toFixed(1) ?? '—' }}</span>
              <span class="text-[11px] text-[#94a3b8]">倍</span>
            </p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">{{ supplySummary.base.year }}→{{ supplySummary.last.year }} 毕业生 / 城镇新增就业</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#0f172a]">{{ signed(supplySummary.graduatesGrowthPct) }}%</span>
              <span class="text-[13px] font-semibold leading-none tabular-nums text-[#64748b]">/ {{ signed(supplySummary.newJobsGrowthPct) }}%</span>
            </p>
          </div>
        </div>
        <p v-if="supplySummary" class="mt-2 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">数字结论：</b>{{ supplySummary.last.year }} 年高校毕业生 {{ supplySummary.last.graduates_wan.toFixed(2) }} 万人，相当于当年城镇新增就业（{{ supplySummary.last.urban_new_jobs_wan }} 万，毛流量）的
          <b class="text-[#334155]">{{ supplySummary.last.graduates_to_new_jobs_pct.toFixed(1) }}%</b>、城镇就业人员净增（{{ signed(supplySummary.last.urban_employment_net_wan, 0) }} 万，净流量）的
          <b class="text-[#334155]">{{ supplySummary.last.graduates_to_net_multiple?.toFixed(1) }} 倍</b>。{{ supplySummary.base.year }}→{{ supplySummary.last.year }} 年毕业生从 {{ supplySummary.base.graduates_wan.toFixed(2) }} 万增至
          {{ supplySummary.last.graduates_wan.toFixed(2) }} 万（{{ signed(supplySummary.graduatesGrowthPct) }}%），城镇新增就业 {{ supplySummary.base.urban_new_jobs_wan }}→{{ supplySummary.last.urban_new_jobs_wan }} 万（{{ signed(supplySummary.newJobsGrowthPct) }}%，几乎零增长）；
          五年累计毕业生 {{ supplySummary.cumulativeGraduatesWan.toFixed(2) }} 万、累计城镇新增就业 {{ supplySummary.cumulativeNewJobsWan }} 万，而城镇就业人员五年只净增 {{ supplySummary.fiveYearNetWan }} 万（{{ supplySummary.base.urban_employment_prev_wan }}→{{ supplySummary.last.urban_employment_wan }} 万）。
          {{ supplySummary.worstNet.year }} 年是最直接的例子：城镇新增就业 {{ supplySummary.worstNet.urban_new_jobs_wan }} 万，城镇就业人员却比上年末减少 {{ Math.abs(supplySummary.worstNet.urban_employment_net_wan) }} 万——毛流量与净增可以反向。
        </p>
        <p v-if="supplySummary" class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">口径提醒：</b>城镇新增就业是<b>毛流量</b>（人社部口径 = 报告期城镇累计新就业人员数 − 自然减员人数，{{ supplySummary.last.year }} 年含城镇失业人员再就业 {{ supplySummary.last.urban_reemployment_wan }} 万、就业困难人员就业 {{ supplySummary.last.urban_difficult_jobs_wan }} 万，两者有交叉），<b>不是净增岗位</b>；城镇就业人员净增是<b>净流量</b>（年末存量之差，含农民工进城与返乡、退休、退出劳动力市场等全部变动），<b>不能等价于「给毕业生的岗位」</b>；高校毕业生数还包含升学、出国、灵活就业、返乡等未进入城镇就业的去向。三者统计范围不同，{{ supplySummary.last.graduates_to_new_jobs_pct.toFixed(1) }}% 与 {{ supplySummary.last.graduates_to_net_multiple?.toFixed(1) }} 倍这类比值只作量级对照，<b>不能读作「毕业生挤占多少岗位」</b>。另：{{ supplySummary.last.year }} 年城镇就业净增 {{ supplySummary.last.urban_employment_net_wan }} 万，与当年全国就业人员比上年减少 935 万（73439→72504 万）分属城镇、全国两个口径，本图不混画，全国总量见下方「三次产业就业结构」。
        </p>
      </section>

      <!-- 新增 ① 附：指数化对比（2021 = 100） -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 class="text-base font-semibold text-[#0f172a]">指数化对比（{{ supplySummary?.base.year || 2021 }} = 100）</h2>
          <span class="text-[11px] text-[#94a3b8]">毕业生 vs 城镇新增就业 vs 城镇就业人员年末存量</span>
        </div>
        <SupplyDemandIndexChart :data="supplyDemand" :height="230" class="mt-2" />
        <p v-if="supplySummary" class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          三条线从同一起点出发：毕业生 100 → {{ (100 + supplySummary.graduatesGrowthPct).toFixed(1) }}（{{ signed(supplySummary.graduatesGrowthPct) }}%），城镇新增就业 100 → {{ (100 + supplySummary.newJobsGrowthPct).toFixed(1) }}（{{ signed(supplySummary.newJobsGrowthPct) }}%），城镇就业人员年末存量 100 →
          {{ (100 + supplySummary.stockGrowthPct).toFixed(1) }}（{{ signed(supplySummary.stockGrowthPct) }}%）。毕业生曲线一路向上、新增就业线几乎走平；灰色虚线是年末存量（{{ supplySummary.base.urban_employment_wan }} → {{ supplySummary.last.urban_employment_wan }} 万），只作规模背景，不与前两条流量线比较增速。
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
            实线为 1–12 月平均、虚线为 12 月值。近几年在 5% 附近波动；2018 年只有年末值。16–24 岁青年失业率因 2023 年口径切换（改发「不含在校生」分年龄组）不与此图并线，单独见下方新口径图。
          </p>
        </section>
      </div>

      <!-- 新增 ②：青年失业率（不含在校生，2023-12 起新口径） -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 class="text-base font-semibold text-[#0f172a]">青年失业率（不含在校生，新口径）</h2>
          <span class="text-[11px] text-[#94a3b8]">{{ youthStats?.first.month }}–{{ latestYouth?.month }} · 月度 · %</span>
        </div>
        <div class="mt-2 flex gap-2 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-1.5 text-[11px] leading-relaxed text-[#92400e]">
          <span class="flex-none" aria-hidden="true">◆</span>
          <span>
            <b>口径切换：</b>2023-12 起不再发布「含在校生」的 16–24 岁旧序列（最后值 2023-06 为 21.3%，2023-08～11 暂停），改发「不含在校生」的 16–24、25–29、30–59 岁劳动力失业率。
            新旧口径不可比，本图从 2023-12 新口径起点（金色虚线）开始，不接旧序列。
          </span>
        </div>
        <YouthUnemploymentChart :data="youthUnemployment" :height="320" class="mt-2" />
        <p v-if="youthStats" class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">数字结论：</b>{{ youthStats.last.month }} 16–24 岁（不含在校生）失业率 <b class="text-[#334155]">{{ youthStats.last.youth_16_24_unemployment_pct.toFixed(1) }}%</b>、25–29 岁 {{ youthStats.last.youth_25_29_unemployment_pct.toFixed(1) }}%、30–59 岁 {{ youthStats.last.youth_30_59_unemployment_pct.toFixed(1) }}%；16–24 岁是 25–29 岁的
          {{ (youthStats.last.youth_16_24_unemployment_pct / youthStats.last.youth_25_29_unemployment_pct).toFixed(1) }} 倍、是 30–59 岁的 {{ (youthStats.last.youth_16_24_unemployment_pct / youthStats.last.youth_30_59_unemployment_pct).toFixed(1) }} 倍。区间内最高
          <b class="text-[#334155]">{{ youthStats.max.toFixed(1) }}%</b>（{{ youthStats.maxMonths.join('、') }}），最低 {{ youthStats.min.toFixed(1) }}%（{{ youthStats.minMonths.join('、') }}）；新口径起点 {{ youthStats.first.month }} 为 {{ youthStats.first.youth_16_24_unemployment_pct.toFixed(1) }}%，{{ youthAt('2025-12') ? `2025-12 为 ${youthAt('2025-12').youth_16_24_unemployment_pct.toFixed(1)}%` : '' }}，{{ youthStats.months }} 个月均在 13%–19% 之间。
        </p>
        <p v-if="youthStats" class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">口径提醒：</b>本图是<b>全国城镇</b>「不包含在校生」的分年龄组<b>劳动力调查失业率</b>，分母是该年龄组城镇劳动力（就业 + 失业），<b>不是全部青年人口</b>；发布值为<b>未季调</b>原始值，跨月比较应看同月同比（tooltip 已给出）。旧口径（含在校生）2023-06 的 21.3% 与 2023-12 起的数值不可比，本页不展示为同一序列。此图与上方毕业生规模只做<b>时间并置</b>（毕业生连年走高与青年失业率高位同时出现），不构成因果。
        </p>
      </section>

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
        caliber="毕业生人数 = 普通、职业本专科毕业生 + 研究生毕业生，不含成人/网络本专科；这是统计公报实测「毕业生数」，不是「高校毕业生规模」预计数。2026 年起预测按 t−4（本专科）/ t−6（研究生）入学队列 18 岁人口均值 × 2025 年实测反推产出系数（75.35% / 8.11%）推演，非官方预测；就业人员为年末数，三次产业占比合计 100%；城镇调查失业率为 1–12 月平均（2018 年仅有 12 月值）。城镇新增就业为人社部口径的毛流量（累计新就业人员数 − 自然减员人数，含失业人员再就业、困难人员就业），不是净增岗位；城镇就业人员净增 = 年末数差分，是净流量，两者与毕业生数之比只作量级对照，不是「挤占率」。青年失业率为全国城镇 16–24、25–29、30–59 岁（不含在校生）劳动力调查失业率，2023-12 起新口径，与 2023-06 前含在校生的旧口径不可比；月度值未季调，逐月取自官方发布，不插值。"
        :asof="asOfText"
      />
    </div>
  </div>
</template>
