import { ref, computed } from 'vue'

/**
 * 「毕业去向与回报」数据 composable（模块级单例）
 * - 6 份 CSV 转出的 JSON + meta 只 fetch 一次，切页回来不重复请求
 * - ensureLoaded() 幂等；失败后重置，允许重试
 */
const survey = ref([])
const postgrad = ref([])
const civilService = ref([])
const studyAbroad = ref([])
const salary = ref([])
const wages = ref([])
const meta = ref(null)
const loading = ref(true)
const error = ref(null)

let loadPromise = null

async function fetchJson(name) {
  const base = import.meta.env.BASE_URL
  const res = await fetch(`${base}data/${name}`)
  if (!res.ok) throw new Error(`加载 ${name} 失败（HTTP ${res.status}）`)
  return res.json()
}

function ensureLoaded() {
  if (loadPromise) return loadPromise
  loading.value = true
  error.value = null
  loadPromise = Promise.all([
    fetchJson('destinations_survey.json'),
    fetchJson('destinations_postgrad.json'),
    fetchJson('destinations_civil_service.json'),
    fetchJson('destinations_study_abroad.json'),
    fetchJson('destinations_salary.json'),
    fetchJson('destinations_wages.json'),
    fetchJson('destinations_meta.json'),
  ])
    .then(([s, p, c, a, sal, w, m]) => {
      survey.value = Array.isArray(s) ? s : []
      postgrad.value = Array.isArray(p) ? p : []
      civilService.value = Array.isArray(c) ? c : []
      studyAbroad.value = Array.isArray(a) ? a : []
      salary.value = Array.isArray(sal) ? sal : []
      wages.value = Array.isArray(w) ? w : []
      meta.value = m
      loading.value = false
    })
    .catch(e => {
      error.value = e?.message || '数据加载失败'
      loading.value = false
      loadPromise = null // 允许重试
      throw e
    })
  return loadPromise
}

/* ---------------- 1. 毕业去向分流结构（2025 届，北大 CCGES） ---------------- */
const surveyLatest = computed(() => survey.value[0] || null)

/* ---------------- 2. 三大缓冲池 ---------------- */
const postgradSummary = computed(() => {
  const rows = [...postgrad.value].sort((a, b) => a.year - b.year)
  if (!rows.length) return null
  const peak = rows.reduce((m, r) => (r.exam_registrants_wan > m.exam_registrants_wan ? r : m), rows[0])
  const latest = rows[rows.length - 1]
  const latestAdmission = [...rows].reverse().find(r => Number.isFinite(r.master_admissions_wan))
  return {
    rows,
    peak,
    latest,
    latestAdmission,
    dropFromPeakWan: latest.exam_registrants_wan - peak.exam_registrants_wan,
    dropFromPeakPct: (latest.exam_registrants_wan / peak.exam_registrants_wan - 1) * 100,
  }
})

const civilSummary = computed(() => {
  const rows = [...civilService.value].sort((a, b) => a.exam_year - b.exam_year)
  if (!rows.length) return null
  const latest = rows[rows.length - 1]
  return {
    rows,
    latest,
    first: rows[0],
    qualifiedToPlan: latest.qualified_wan / latest.plan_wan,
    actualToPlan: latest.actual_examinees_wan / latest.plan_wan,
    freshSharePct: latest.fresh_grad_plan_wan ? (latest.fresh_grad_plan_wan / latest.plan_wan) * 100 : null,
    qualifiedGrowthWan: latest.qualified_wan - rows[0].qualified_wan,
  }
})

const abroadSummary = computed(() => {
  const rows = [...studyAbroad.value].sort((a, b) => a.year - b.year)
  if (!rows.length) return null
  const latest = rows[rows.length - 1]
  const prev = rows.find(r => r.year === latest.year - 1) || null
  return {
    rows,
    latest,
    prev,
    returnedYoY: prev ? (latest.returned_wan / prev.returned_wan - 1) * 100 : null,
  }
})

/* ---------------- 3. 学历溢价与行业工资 ---------------- */
// 麦可思公布的 2025 届较 2021 届「剔除价格因素」实际涨幅（原文口径，非计算值）
const MICOS_ACTUAL_GROWTH = { undergrad: 7.7, vocational: 5.8 }
// 2025 年城镇居民月均可支配收入 = 56502 元/年 ÷ 12 ≈ 4709 元（麦可思引用统计局数）
const URBAN_MONTHLY_DISPOSABLE_2025 = 4709

const salarySummary = computed(() => {
  const rows = [...salary.value].sort((a, b) => a.cohort_year - b.cohort_year)
  if (rows.length < 2) return null
  const first = rows[0]
  const last = rows[rows.length - 1]
  const nominal = (cur, old) => (cur / old - 1) * 100
  return {
    rows,
    first,
    last,
    undergradNominalPct: nominal(last.undergraduate_monthly_yuan, first.undergraduate_monthly_yuan),
    vocationalNominalPct: nominal(last.vocational_monthly_yuan, first.vocational_monthly_yuan),
    undergradDiffYuan: last.undergraduate_monthly_yuan - first.undergraduate_monthly_yuan,
    vocationalDiffYuan: last.vocational_monthly_yuan - first.vocational_monthly_yuan,
    undergradActualPct: MICOS_ACTUAL_GROWTH.undergrad,
    vocationalActualPct: MICOS_ACTUAL_GROWTH.vocational,
    urbanDisposable: URBAN_MONTHLY_DISPOSABLE_2025,
    gapYuan: last.undergraduate_monthly_yuan - last.vocational_monthly_yuan,
  }
})

const wageTotal = computed(() => wages.value.find(r => r.industry === '合计') || null)
const wageRows = computed(() => wages.value.filter(r => r.industry !== '合计'))

const kpis = computed(() => {
  const s = surveyLatest.value
  if (!s) return []
  return [
    {
      key: 'implementation',
      label: `${s.year} 届毕业去向落实率`,
      value: s.implementation_rate_pct.toFixed(1),
      unit: '%',
      note: `北大 CCGES 抽样调查 · 有效问卷 ${s.sample_size.toLocaleString('en-US')} 份`,
      tone: 'primary',
    },
    {
      key: 'unit',
      label: '单位就业',
      value: s.unit_employment_pct.toFixed(1),
      unit: '%',
      note: '较 2023 届 +3.2 个百分点 · 较 2021 届 +5.9 个百分点',
      tone: 'primary',
    },
    {
      key: 'study',
      label: '继续深造',
      value: s.further_study_pct.toFixed(1),
      unit: '%',
      note: `国内升学 ${s.domestic_study_pct.toFixed(1)}% + 出国出境 ${s.abroad_study_pct.toFixed(1)}%`,
      tone: 'purple',
    },
    {
      key: 'flexible',
      label: '灵活就业',
      value: s.flexible_employment_pct.toFixed(1),
      unit: '%',
      note: '自由职业、自主创业、其他灵活就业',
      tone: 'warning',
    },
    {
      key: 'unplaced',
      label: '未落实',
      value: s.unplaced_pct.toFixed(1),
      unit: '%',
      note: '待就业、不就业拟升学、其他暂不就业 · 抽样比例，非实测人数',
      tone: 'neutral',
      wide: true,
    },
  ]
})

export function useDestinationsData() {
  return {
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
    wageRows,
    kpis,
  }
}
