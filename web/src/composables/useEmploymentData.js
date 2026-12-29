import { ref, computed } from 'vue'

/**
 * 就业数据 composable（模块级单例）
 * - 就业 CSV 转出的 JSON + meta 只 fetch 一次，切页回来不重复请求
 * - ensureLoaded() 幂等；失败后重置，允许重试
 */
const graduates = ref([])
const forecast = ref([])
const industry = ref([])
const unemployment = ref([])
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
    fetchJson('employment_graduates.json'),
    fetchJson('employment_graduates_forecast.json'),
    fetchJson('employment_industry.json'),
    fetchJson('employment_unemployment.json'),
    fetchJson('employment_meta.json'),
  ])
    .then(([g, f, i, u, m]) => {
      graduates.value = Array.isArray(g) ? g : []
      forecast.value = Array.isArray(f) ? f : []
      industry.value = Array.isArray(i) ? i : []
      unemployment.value = Array.isArray(u) ? u : []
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

const firstGraduates = computed(() => graduates.value[0] || null)
const latestGraduates = computed(() => graduates.value[graduates.value.length - 1] || null)
const previousGraduates = computed(() => graduates.value[graduates.value.length - 2] || null)

const graduatesYoy = computed(() => {
  if (!latestGraduates.value || !previousGraduates.value?.graduates_wan) return null
  return (latestGraduates.value.graduates_wan / previousGraduates.value.graduates_wan - 1) * 100
})

const graduatesMultiple = computed(() => {
  if (!firstGraduates.value?.graduates_wan || !latestGraduates.value?.graduates_wan) return null
  return latestGraduates.value.graduates_wan / firstGraduates.value.graduates_wan
})

const latestIndustry = computed(() => industry.value[industry.value.length - 1] || null)
const latestUnemployment = computed(() => unemployment.value[unemployment.value.length - 1] || null)

const kpis = computed(() => {
  const g = latestGraduates.value
  const prev = previousGraduates.value
  const u = latestUnemployment.value
  const kpi2025 = meta.value?.kpi_2025 || null
  if (!g) return []
  const yoy = graduatesYoy.value
  return [
    {
      key: 'graduates-latest',
      label: `${g.year} 年大学毕业生`,
      value: g.graduates_wan.toFixed(2),
      unit: '万人',
      note:
        yoy == null
          ? '全国普通高等学校毕业生'
          : `同比 ${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}%（${prev.year} 年 ${prev.graduates_wan.toFixed(2)} 万）· 2000 年的 ${graduatesMultiple.value?.toFixed(1)} 倍`,
      tone: 'primary',
    },
    {
      key: 'enrollment-latest',
      label: `${g.year} 年高等教育毛入学率`,
      value: g.gross_enrollment_rate_pct.toFixed(1),
      unit: '%',
      note: `2000 年 ${firstGraduates.value?.gross_enrollment_rate_pct?.toFixed(1)}% · 25 年提高 ${(
        g.gross_enrollment_rate_pct - (firstGraduates.value?.gross_enrollment_rate_pct || 0)
      ).toFixed(1)} 个百分点`,
      tone: 'purple',
    },
    {
      key: 'employment-2025',
      label: '2025 年全国就业人员',
      value: kpi2025 ? String(kpi2025.employment_wan) : '—',
      unit: '万人',
      note:
        kpi2025
          ? `城镇就业 ${kpi2025.urban_employment_wan} 万（${kpi2025.urban_employment_share_pct}%）· 城镇新增就业 ${kpi2025.urban_new_jobs_wan} 万`
          : '来源：2025 年国民经济和社会发展统计公报',
      tone: 'neutral',
    },
    {
      key: 'unemployment-latest',
      label: `${u?.year || g.year} 年城镇调查失业率`,
      value: u?.unemployment_annual_avg_pct == null ? '—' : u.unemployment_annual_avg_pct.toFixed(1),
      unit: '%',
      note:
        u?.unemployment_dec_pct == null
          ? '1–12 月平均值'
          : `1–12 月平均 · 年末 ${u.unemployment_dec_pct.toFixed(1)}%`,
      tone: 'warning',
    },
  ]
})

export function useEmploymentData() {
  return {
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
    previousGraduates,
    graduatesYoy,
    graduatesMultiple,
    latestIndustry,
    latestUnemployment,
    kpis,
  }
}
