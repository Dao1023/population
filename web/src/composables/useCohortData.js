import { ref, computed } from 'vue'

/**
 * 「队列联动：教育—婚育」数据 composable（模块级单例）
 * - 18 岁人口（cohort_age18）+ 2025 结婚年龄结构（cohort_marriage_age）+ 复用就业页毕业生实测/预测
 * - ensureLoaded() 幂等；失败后重置，允许重试
 */
const age18 = ref([])
const marriageAge = ref([])
const meta = ref(null)
const graduates = ref([])
const forecast = ref([])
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
    fetchJson('cohort_age18.json'),
    fetchJson('cohort_marriage_age.json'),
    fetchJson('cohort_meta.json'),
    fetchJson('employment_graduates.json'),
    fetchJson('employment_graduates_forecast.json'),
  ])
    .then(([a, m, metaJson, g, f]) => {
      age18.value = Array.isArray(a) ? a : []
      marriageAge.value = Array.isArray(m) ? m : []
      meta.value = metaJson
      graduates.value = Array.isArray(g) ? g : []
      forecast.value = Array.isArray(f) ? f : []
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

/* ---------------- 1. 18 岁人口 vs 高校毕业生（供给拐点） ---------------- */
const supplySummary = computed(() => {
  const ages = [...age18.value].sort((a, b) => a.year - b.year)
  const fc = [...forecast.value].sort((a, b) => a.year - b.year)
  if (!ages.length || !fc.length) return null
  const byYear = y => ages.find(r => r.year === y) || null
  const windowFc = ages.filter(r => r.year >= 2026 && r.year <= 2045)
  const agePeakFc = windowFc.reduce((m, r) => (r.age18_pop_wan > m.age18_pop_wan ? r : m), windowFc[0])
  const ageMaxAll = ages.reduce((m, r) => (r.age18_pop_wan > m.age18_pop_wan ? r : m), ages[0])
  const ageMinFc = windowFc.reduce((m, r) => (r.age18_pop_wan < m.age18_pop_wan ? r : m), windowFc[0])
  const gradPeak = fc.reduce((m, r) => (r.graduates_wan > m.graduates_wan ? r : m), fc[0])
  const lastGrad = graduates.value[graduates.value.length - 1] || null
  return {
    ages,
    fc,
    age2025: byYear(2025),
    age2030: byYear(2030),
    age2039: byYear(2039),
    agePeakFc,
    ageMaxAll,
    ageMinFc,
    gradPeak,
    lastGrad,
    // 峰值年份差（日历年）：毕业生峰值 − 18 岁人口回升峰值
    peakLagYears: gradPeak.year - agePeakFc.year,
  }
})

/* ---------------- 2. 2025 年结婚登记年龄结构 ---------------- */
const marriageSummary = computed(() => {
  const rows = [...marriageAge.value]
  if (!rows.length) return null
  const total = rows.reduce((s, r) => s + r.persons_wan, 0)
  const group = name => rows.find(r => r.age_group === name) || null
  const sumFrom = names => rows.filter(r => names.includes(r.age_group)).reduce((s, r) => s + r.persons_wan, 0)
  const plus25 = sumFrom(['25-29', '30-34', '35-39', '40+'])
  const plus30 = sumFrom(['30-34', '35-39', '40+'])
  const under25 = sumFrom(['20-24'])
  const largest = rows.reduce((m, r) => (r.persons_wan > m.persons_wan ? r : m), rows[0])
  return {
    rows,
    total,
    pairs: total / 2,
    plus25Wan: plus25,
    plus25Pct: (plus25 / total) * 100,
    plus30Wan: plus30,
    plus30Pct: (plus30 / total) * 100,
    under25Wan: under25,
    under25Pct: (under25 / total) * 100,
    largest,
    group,
  }
})

const kpis = computed(() => {
  const s = supplySummary.value
  const m = marriageSummary.value
  if (!s || !m) return []
  return [
    {
      key: 'age18-2030',
      label: `${s.age2030?.year} 年 18 岁人口`,
      value: s.age2030 ? s.age2030.age18_pop_wan.toFixed(1) : '—',
      unit: '万人',
      note: `${s.agePeakFc.year === s.age2030?.year ? '2026–2045 推演段高点' : '推演值'} · 2010 年为 ${s.ageMaxAll.age18_pop_wan.toFixed(1)} 万`,
      tone: 'teal',
    },
    {
      key: 'grad-peak',
      label: `${s.gradPeak.year} 年毕业生峰值（预测）`,
      value: s.gradPeak.graduates_wan.toFixed(2),
      unit: '万人',
      note: `较 ${s.lastGrad?.year} 年实测 ${s.lastGrad?.graduates_wan.toFixed(2)} 万高 ${(s.gradPeak.graduates_wan / s.lastGrad.graduates_wan - 1) * 100 >= 0 ? '+' : ''}${((s.gradPeak.graduates_wan / s.lastGrad.graduates_wan - 1) * 100).toFixed(1)}% · 情景推演`,
      tone: 'warning',
    },
    {
      key: 'age18-2039',
      label: `${s.age2039?.year} 年 18 岁人口`,
      value: s.age2039 ? s.age2039.age18_pop_wan.toFixed(1) : '—',
      unit: '万人',
      note: `较 2030 年高点回落 ${s.age2030 ? ((1 - s.age2039.age18_pop_wan / s.age2030.age18_pop_wan) * 100).toFixed(1) : '—'}% · 站内人口投影`,
      tone: 'teal',
    },
    {
      key: 'marriage-25',
      label: '2025 年结婚登记 25 岁及以上',
      value: m.plus25Pct.toFixed(1),
      unit: '%',
      note: `${m.plus25Wan.toFixed(1)} ÷ ${m.total.toFixed(1)} 万人 · 民政部公报`,
      tone: 'primary',
    },
    {
      key: 'marriage-30',
      label: '2025 年结婚登记 30 岁及以上',
      value: m.plus30Pct.toFixed(1),
      unit: '%',
      note: `${m.plus30Wan.toFixed(1)} ÷ ${m.total.toFixed(1)} 万人 · 民政部公报`,
      tone: 'purple',
      wide: true,
    },
  ]
})

export function useCohortData() {
  return {
    age18,
    marriageAge,
    meta,
    graduates,
    forecast,
    loading,
    error,
    ensureLoaded,
    supplySummary,
    marriageSummary,
    kpis,
  }
}
