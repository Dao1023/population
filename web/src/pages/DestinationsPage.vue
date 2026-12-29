<script setup>
import { computed, onMounted } from 'vue'
import { useDestinationsData } from '../composables/useDestinationsData.js'
import SurveySplitChart from '../components/destinations/SurveySplitChart.vue'
import PostgradChart from '../components/destinations/PostgradChart.vue'
import StudyAbroadChart from '../components/destinations/StudyAbroadChart.vue'
import CivilServiceChart from '../components/destinations/CivilServiceChart.vue'
import SalaryChart from '../components/destinations/SalaryChart.vue'
import IndustryWageChart from '../components/destinations/IndustryWageChart.vue'
import SourceNote from '../components/ui/SourceNote.vue'

const {
  survey,
  postgrad,
  civilService,
  studyAbroad,
  salary,
  wages,
  meta,
  loading,
  error,
  ensureLoaded,
  surveyLatest,
  postgradSummary,
  civilSummary,
  abroadSummary,
  salarySummary,
  wageTotal,
  kpis,
} = useDestinationsData()

const TONE_CLASS = {
  primary: 'text-[#2563eb]',
  purple: 'text-[#7c3aed]',
  neutral: 'text-[#0f172a]',
  warning: 'text-[#d97706]',
  teal: 'text-[#0d9488]',
  danger: 'text-[#dc2626]',
}

const headline = computed(() => {
  const s = surveyLatest.value
  if (!s) return '从毕业去向分流，到考研、留学、国考三大缓冲池，再到学历与行业工资'
  return `${s.year} 届抽样调查：去向落实率 ${s.implementation_rate_pct.toFixed(1)}%，单位就业 ${s.unit_employment_pct.toFixed(1)}%，继续深造 ${s.further_study_pct.toFixed(1)}%`
})

const sourceText = computed(
  () =>
    meta.value?.source ||
    '北京大学教育经济研究所全国高校毕业生就业状况调查；教育部统计公报与研考报名发布；国家公务员局；教育部留学服务中心；麦可思就业蓝皮书；国家统计局',
)

const asOfText = computed(() => {
  const c = meta.value?.cutoff
  if (!c) {
    return '毕业去向为 2025 届抽样调查；考研报名截至 2026 年、硕士招生截至 2025 年；国考为 2023–2026 年度；留学为 2023–2025 年度；麦可思月收入为 2021–2025 届；分行业工资为 2025 年'
  }
  return `毕业去向为 ${c.destinations_survey}；考研 ${c.destinations_postgrad}；国考 ${c.destinations_civil_service}；留学 ${c.destinations_study_abroad}；麦可思 ${c.destinations_salary}；分行业工资 ${c.destinations_wages}`
})

const caliberText = computed(
  () =>
    '去向分流为北大 CCGES 2025 年抽样调查（有效问卷 32247 份）的「毕业去向落实率」，含单位就业、灵活就业、继续深造（国内升学 21.9% + 出国出境 1.9% = 23.8%）；这是抽样时点指标，不是官方逐年统计序列，不能把各项比例乘以 1221.75 万（2025 年统计公报毕业生数）当作实测人数。考研报名人数含往届生、二战，硕士招生含推免与非全日制，不能相除称「上岸率」或除毕业生数称「应届考研率」；国考过审人数含往届生、在职人员，同样不是应届毕业生子集。出国留学与回国是流量而非同一批人。麦可思「毕业半年后月收入」为抽样跟踪评价的月均现金收入；统计局「城镇单位年平均工资」为城镇 5 人及以上法人单位全年劳动报酬（不含个体工商户与自由职业者），两套口径不同，不可相减算「教育溢价」。',
)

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
      <p class="kick"><i class="block h-1 w-1 rounded-full bg-[#2563eb]"></i>去向</p>
      <h1 class="mt-4 text-3xl font-bold tracking-tight text-[#0f172a]">毕业去向与回报</h1>
      <p class="mt-2 text-sm text-[#64748b]">{{ headline }}</p>
      <p class="mt-1 text-[11.5px] text-[#94a3b8]">
        从「毕业去向分流」到「三大缓冲池」，再到「学历与行业工资」：抽样调查与官方统计分开看，口径不混用
      </p>
    </header>

    <!-- 加载态 -->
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
      <div class="panel h-[260px] animate-pulse"></div>
      <div class="grid gap-4 lg:grid-cols-3">
        <div class="panel h-[420px] animate-pulse"></div>
        <div class="panel h-[420px] animate-pulse"></div>
        <div class="panel h-[420px] animate-pulse"></div>
      </div>
      <div class="panel h-[380px] animate-pulse"></div>
      <div class="panel h-[560px] animate-pulse"></div>
      <p class="text-center text-xs text-[#94a3b8]">正在加载毕业去向数据…</p>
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

      <!-- 1. 毕业去向分流结构 -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 class="text-base font-semibold text-[#0f172a]">毕业去向分流结构（100% 水平堆叠）</h2>
          <span class="text-[11px] text-[#94a3b8]">
            2025 届 · 北大教育经济研究所 CCGES · 有效问卷 {{ surveyLatest?.sample_size?.toLocaleString('en-US') }} 份
          </span>
        </div>
        <SurveySplitChart :data="survey" :height="140" class="mt-3" />

        <div v-if="surveyLatest" class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="flex items-center gap-1.5 text-[11px] text-[#64748b]">
              <span class="inline-block h-2 w-2 rounded-[2px] bg-[#2563eb]"></span>单位就业
            </p>
            <p class="mt-0.5 text-[18px] font-bold leading-none tabular-nums text-[#2563eb]">
              {{ surveyLatest.unit_employment_pct.toFixed(1) }}<span class="ml-0.5 text-[11px] font-medium text-[#94a3b8]">%</span>
            </p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="flex items-center gap-1.5 text-[11px] text-[#64748b]">
              <span class="inline-block h-2 w-2 rounded-[2px] bg-[#7c3aed]"></span>继续深造
            </p>
            <p class="mt-0.5 text-[18px] font-bold leading-none tabular-nums text-[#7c3aed]">
              {{ surveyLatest.further_study_pct.toFixed(1) }}<span class="ml-0.5 text-[11px] font-medium text-[#94a3b8]">%</span>
            </p>
            <p class="mt-1 text-[10.5px] leading-snug text-[#94a3b8]">
              国内升学 {{ surveyLatest.domestic_study_pct.toFixed(1) }}% + 出国出境 {{ surveyLatest.abroad_study_pct.toFixed(1) }}%
            </p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="flex items-center gap-1.5 text-[11px] text-[#64748b]">
              <span class="inline-block h-2 w-2 rounded-[2px] bg-[#f59e0b]"></span>灵活就业
            </p>
            <p class="mt-0.5 text-[18px] font-bold leading-none tabular-nums text-[#d97706]">
              {{ surveyLatest.flexible_employment_pct.toFixed(1) }}<span class="ml-0.5 text-[11px] font-medium text-[#94a3b8]">%</span>
            </p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="flex items-center gap-1.5 text-[11px] text-[#64748b]">
              <span class="inline-block h-2 w-2 rounded-[2px] bg-[#cbd5e1]"></span>未落实
            </p>
            <p class="mt-0.5 text-[18px] font-bold leading-none tabular-nums text-[#475569]">
              {{ surveyLatest.unplaced_pct.toFixed(1) }}<span class="ml-0.5 text-[11px] font-medium text-[#94a3b8]">%</span>
            </p>
          </div>
        </div>

        <p class="mt-2 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">数字结论：</b>2025 届毕业去向落实率
          <b class="text-[#334155]">{{ surveyLatest?.implementation_rate_pct?.toFixed(1) }}%</b> = 单位就业 {{ surveyLatest?.unit_employment_pct?.toFixed(1) }}% + 继续深造
          {{ surveyLatest?.further_study_pct?.toFixed(1) }}% + 灵活就业 {{ surveyLatest?.flexible_employment_pct?.toFixed(1) }}%（合计 70.5%，与 100 − 未落实 29.6% = 70.4% 相差 0.1 个百分点，为原文四舍五入）。单位就业占比较 2023 届提高 3.2 个百分点、较 2021 届提高 5.9 个百分点；继续深造中出国出境仅 1.9%。
        </p>
        <div class="mt-2 flex gap-2 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-[11px] leading-relaxed text-[#92400e]">
          <span class="flex-none" aria-hidden="true">◆</span>
          <span>
            <b>口径提醒：</b>这是北京大学教育经济研究所「全国高校毕业生就业状况调查」（CCGES）的<b>抽样调查</b>（25 个省份 61 所高校，有效问卷 32,247 份，2026-05-01 刊发），口径为「毕业去向落实率」（含升学、灵活就业），<b>不是官方逐年统计序列</b>；
            <b>不能</b>把 38.0%、23.8% 等比例乘以 1221.75 万（2025 年统计公报毕业生数）当作实测人数——样本学历结构（专科 30.5%、本科 58.5%、硕士 10.1%、博士 0.9%）与全国毕业生结构并不一致，且调查届别与公报统计口径不同。
          </span>
        </div>
      </section>

      <!-- 2. 三大缓冲池 -->
      <section class="space-y-4">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1">
          <h2 class="text-base font-semibold text-[#0f172a]">三大「缓冲池」：考研、出国留学、国考</h2>
          <span class="text-[11px] text-[#94a3b8]">三套口径、三套官方来源 · 报名/过审 ≠ 应届毕业生子集</span>
        </div>

        <div class="grid gap-4 lg:grid-cols-3">
          <!-- 考研 -->
          <div class="panel flex flex-col p-4 sm:p-5">
            <div class="flex items-baseline justify-between gap-2">
              <h3 class="text-[15px] font-semibold text-[#0f172a]">考研</h3>
              <span class="text-[10.5px] text-[#94a3b8]">报名人数 vs 硕士招生 · 万人</span>
            </div>
            <p class="mt-2 flex items-baseline gap-1">
              <span class="text-[26px] font-bold leading-none tabular-nums text-[#2563eb]">
                {{ postgradSummary?.latest?.exam_registrants_wan?.toFixed(0) }}
              </span>
              <span class="text-[11.5px] text-[#94a3b8]">万（{{ postgradSummary?.latest?.year }} 考研报名）</span>
            </p>
            <p class="mt-1 text-[11px] text-[#94a3b8]">
              {{ postgradSummary?.latestAdmission?.year }} 硕士招生 {{ postgradSummary?.latestAdmission?.master_admissions_wan?.toFixed(2) }} 万 · 2023 峰值 {{ postgradSummary?.peak?.exam_registrants_wan }} 万，三年累计 {{ postgradSummary?.dropFromPeakWan?.toFixed(0) }} 万
            </p>
            <PostgradChart :data="postgrad" :height="230" class="mt-2" />
            <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
              2026 年考研报名 <b class="text-[#334155]">343 万</b>（教育部 2025-11-24），较 2023 年峰值 474 万连续三年回落；2025 年硕士招生 123.68 万（教育部《2025 年全国教育事业发展统计公报》）。
              <b class="text-[#475569]">报名含往届生、二战/多战考生，招生含推免与非全日制</b>，两者不能直接相除称「上岸率」，也不能拿报名 ÷ 毕业生数称「应届考研率」。
            </p>
          </div>

          <!-- 出国留学 -->
          <div class="panel flex flex-col p-4 sm:p-5">
            <div class="flex items-baseline justify-between gap-2">
              <h3 class="text-[15px] font-semibold text-[#0f172a]">出国留学 / 回国</h3>
              <span class="text-[10.5px] text-[#94a3b8]">2023–2025 年度 · 万人</span>
            </div>
            <p class="mt-2 flex items-baseline gap-1">
              <span class="text-[26px] font-bold leading-none tabular-nums text-[#0ea5e9]">
                {{ abroadSummary?.latest?.students_abroad_wan?.toFixed(2) }}
              </span>
              <span class="text-[11.5px] text-[#94a3b8]">万（{{ abroadSummary?.latest?.year }} 出国留学）</span>
            </p>
            <p class="mt-1 text-[11px] text-[#94a3b8]">
              同年留学回国 {{ abroadSummary?.latest?.returned_wan?.toFixed(2) }} 万 · 2024 年 49.50 万（同比 +19.1%）
            </p>
            <StudyAbroadChart :data="studyAbroad" :height="230" class="mt-2" />
            <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
              2025 年度出国留学 <b class="text-[#334155]">57.06 万</b>、留学回国 <b class="text-[#334155]">53.56 万</b>（教育部留学服务中心 2026-04-10）；2024 年回国 49.5 万（教育部 2025-12-11，同比 +19.1%），2023 年回国 41.56 万（官方差值反推）。
              <b class="text-[#475569]">两者是流量而非同一批人</b>：回国者包含往年出国、完成学业后回国的人群；2024/2023 年出国人数未找到同口径官方发布，图中留空不补。
            </p>
          </div>

          <!-- 国考 -->
          <div class="panel flex flex-col p-4 sm:p-5">
            <div class="flex items-baseline justify-between gap-2">
              <h3 class="text-[15px] font-semibold text-[#0f172a]">国考</h3>
              <span class="text-[10.5px] text-[#94a3b8]">2023–2026 年度 · 万人</span>
            </div>
            <p class="mt-2 flex items-baseline gap-1">
              <span class="text-[26px] font-bold leading-none tabular-nums text-[#2563eb]">
                {{ civilSummary?.latest?.qualified_wan?.toFixed(1) }}
              </span>
              <span class="text-[11.5px] text-[#94a3b8]">万（{{ civilSummary?.latest?.exam_year }} 国考过审）</span>
            </p>
            <p class="mt-1 text-[11px] text-[#94a3b8]">
              招录 {{ civilSummary?.latest?.plan_wan?.toFixed(2) }} 万 · 过审:计划约 {{ civilSummary?.qualifiedToPlan?.toFixed(0) }}:1 · 实际参考 {{ civilSummary?.latest?.actual_examinees_wan?.toFixed(1) }} 万
            </p>
            <CivilServiceChart :data="civilService" :height="230" class="mt-2" />
            <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
              2026 年度国考计划招录 <b class="text-[#334155]">3.81 万</b>、371.8 万人过审（约 98:1）、283.1 万人实际参考（约 74:1，参考率 87.4%）；市（地）级及以下机构设置
              <b class="text-[#334155]">约 2.6 万个计划</b>主要面向应届高校毕业生（占 68% 以上）。<b class="text-[#475569]">过审含往届生、在职人员，不是应届毕业生子集</b>，不能除毕业生数称「应届考公率」；过审:计划 98:1 也不是实际竞争比。
            </p>
          </div>
        </div>
      </section>

      <!-- 3a. 麦可思毕业半年后月收入 -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 class="text-base font-semibold text-[#0f172a]">毕业半年后平均月收入：本科 vs 高职（2021–2025 届）</h2>
          <span class="text-[11px] text-[#94a3b8]">麦可思就业蓝皮书 · 元/月</span>
        </div>
        <SalaryChart :data="salary" :height="300" class="mt-2" />

        <div v-if="salarySummary" class="mt-2 grid gap-2 sm:grid-cols-3">
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">{{ salarySummary.last.cohort_year }} 届本科毕业半年后月收入</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#2563eb]">{{ salarySummary.last.undergraduate_monthly_yuan }}</span>
              <span class="text-[11px] text-[#94a3b8]">元/月</span>
            </p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">{{ salarySummary.last.cohort_year }} 届高职毕业半年后月收入</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#f97316]">{{ salarySummary.last.vocational_monthly_yuan }}</span>
              <span class="text-[11px] text-[#94a3b8]">元/月</span>
            </p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">2021→2025 届涨幅（名义 / 麦可思实际）</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#0f172a]">+{{ salarySummary.undergradNominalPct.toFixed(1) }}%</span>
              <span class="text-[12px] font-semibold leading-none tabular-nums text-[#64748b]">/ +{{ salarySummary.undergradActualPct }}% 本科</span>
            </p>
            <p class="mt-1 text-[11px] leading-snug text-[#94a3b8]">
              高职 +{{ salarySummary.vocationalNominalPct.toFixed(1) }}% / +{{ salarySummary.vocationalActualPct }}% · 实际为剔除价格因素
            </p>
          </div>
        </div>

        <p class="mt-2 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">数字结论：</b>2025 届本科毕业生毕业半年后月收入 <b class="text-[#334155]">6435 元</b>、高职 <b class="text-[#334155]">4882 元</b>，本科比高职高 {{ salarySummary?.gapYuan }} 元；两者均高于同期城镇居民月均可支配收入 4709 元（2025 年城镇居民人均可支配收入 56502 元 ÷ 12）。
          2021→2025 届名义涨幅：本科 5833→6435 元（+{{ salarySummary?.undergradNominalPct?.toFixed(1) }}%，+{{ salarySummary?.undergradDiffYuan }} 元）、高职 4505→4882 元（+{{ salarySummary?.vocationalNominalPct?.toFixed(1) }}%，+{{ salarySummary?.vocationalDiffYuan }} 元）；麦可思公布的「五年来起薪涨幅 7.7% / 5.8%」为<b>剔除价格因素（通货膨胀）后的实际涨幅</b>，与名义涨幅不是同一口径。
        </p>
        <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">口径提醒：</b>麦可思数据来自抽样跟踪评价（2025 届本科样本约 19.5 万人、高职约 17 万人，毕业半年后、2026 年 3 月初完成），是「毕业半年后月均现金收入」的税前月收入抽样均值，不是全量统计，也不是签约起薪；本科高于高职是全体平均的组间差异，不等于同一专业、同一岗位的「学历回报」（麦可思同时指出部分高职专业类起薪高于部分本科专业类）。
        </p>
      </section>

      <!-- 3b. 统计局分行业工资 -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 class="text-base font-semibold text-[#0f172a]">2025 年城镇单位分行业年平均工资</h2>
          <span class="text-[11px] text-[#94a3b8]">国家统计局 · 元/年 · 非私营 vs 私营</span>
        </div>

        <div v-if="wageTotal" class="mt-2 grid gap-2 sm:grid-cols-3">
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">城镇非私营单位合计</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#2563eb]">{{ wageTotal.non_private_yuan.toLocaleString('en-US') }}</span>
              <span class="text-[11px] text-[#94a3b8]">元/年</span>
            </p>
            <p class="mt-1 text-[10.5px] text-[#94a3b8]">名义 +4.3% · 实际 +4.2%</p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">城镇私营单位合计</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#f59e0b]">{{ wageTotal.private_yuan.toLocaleString('en-US') }}</span>
              <span class="text-[11px] text-[#94a3b8]">元/年</span>
            </p>
            <p class="mt-1 text-[10.5px] text-[#94a3b8]">名义 +3.0% · 实际 +2.9%</p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">非私营 ÷ 私营（合计）</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#0f172a]">{{ (wageTotal.non_private_yuan / wageTotal.private_yuan).toFixed(2) }}</span>
              <span class="text-[11px] text-[#94a3b8]">倍</span>
            </p>
            <p class="mt-1 text-[10.5px] text-[#94a3b8]">两个口径的统计范围不同，只作量级对照</p>
          </div>
        </div>

        <IndustryWageChart :data="wages" :height="540" class="mt-2" />
        <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">数字结论：</b>2025 年城镇非私营单位就业人员年平均工资 <b class="text-[#334155]">129,441 元</b>（比上年增加 5331 元）、私营单位 <b class="text-[#334155]">71,590 元</b>（增加 2114 元）。非私营单位中信息传输、软件和信息技术服务业最高（248,752 元），金融业 211,164 元、科学研究和技术服务业 182,064 元次之；住宿和餐饮业最低（62,461 元）。图中选非私营工资最高的 14 个行业门类（不含「合计」）按非私营降序排列；公共管理、社会保障和社会组织仅非私营表列出、私营表未列，图中只显示其非私营条；所有数值为统计局原文照录，未做补齐或估算。
        </p>
        <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">口径提醒：</b>城镇单位指城镇地域内就业人数在 5 人及以上的法人单位（2025 年纳入统计 306.2 万家），<b>不包括个体工商户和自由职业者</b>；工资指<b>全部劳动报酬</b>，包括从单位实际领取的工资、奖金、津补贴等，还包括单位从个人工资中代扣代缴的个人所得税、社会保险基金及住房公积金等。非私营单位包括机关、事业单位、国企、港澳台及外商投资企业等，私营单位为内资私营企业。
        </p>

        <div class="mt-2 flex gap-2 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-[11px] leading-relaxed text-[#92400e]">
          <span class="flex-none" aria-hidden="true">◆</span>
          <span>
            <b>口径不可相减：</b>麦可思「毕业半年后月收入」（2025 届本科 6435 元/月、高职 4882 元/月）与统计局「城镇单位年平均工资」（非私营 129441 元/年、私营 71590 元/年）在调查对象、时间窗口、收入构成上都不是同一口径，
            <b>不能相减算「教育溢价」</b>，也不能把月收入 × 12 与年平均工资直接对比——前者是抽样毕业生起薪，后者是全部城镇单位就业人员的全年劳动报酬。
          </span>
        </div>
      </section>

      <SourceNote :source="sourceText" :caliber="caliberText" :asof="asOfText" />
    </div>
  </div>
</template>
