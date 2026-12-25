import { ref, computed } from 'vue'

/**
 * 人口模拟 composable
 * 加载原始数据，根据参数实时模拟人口分布
 * 时间线只计算一次，所有图表共用缓存数据
 */
export function usePopulation() {
  const ageDistribution = ref([])   // [{age, population}]（基准年单岁人口）
  const ageDistributionRaw = ref([]) // 原始单岁表：每一行含 2020–2025 各年份列
  const fertilityForecast = ref([]) // [{year, fertility_rate}]
  const mortalityRate = ref([])     // [{age, mortality_rate}]
  const loading = ref(true)
  const error = ref(null)

  // 可调参数
  const fertilityOverride = ref(null) // 覆盖生育率，null 表示用原始数据
  const femaleRatio = ref(0.5)        // 女性比例

  // 消费热点配置
  const HOTSPOT_SIGMA = ref(1)
  const hotspots = ref([
    { name: '公寓', centerAge: 26, enabled: true },
    { name: '婚房', centerAge: 31, enabled: true },
    { name: '改善房', centerAge: 42, enabled: true },
    { name: '装修', centerAge: 46, enabled: true },
    { name: '大学费', centerAge: 51, enabled: true },
    { name: '汽车', centerAge: 53, enabled: true },
    { name: '医疗', centerAge: 60, enabled: true },
    { name: '养老', centerAge: 65, enabled: true },
    { name: '旅行', centerAge: 70, enabled: true },
    { name: '药物', centerAge: 77, enabled: true },
    { name: '养老院', centerAge: 84, enabled: true },
  ])

  async function loadData() {
    try {
      loading.value = true
      const base = import.meta.env.BASE_URL
      const [ageRes, fertRes, mortRes] = await Promise.all([
        fetch(`${base}data/population_age_distribution.json`).then(r => r.json()),
        fetch(`${base}data/fertility_rate_forecast.json`).then(r => r.json()),
        fetch(`${base}data/mortality_rate.json`).then(r => r.json()),
      ])
      ageDistributionRaw.value = ageRes
      ageDistribution.value = ageRes.map(d => ({ age: d.age, population: d['2025'] }))
      fertilityForecast.value = fertRes
      mortalityRate.value = mortRes
    } catch (e) {
      error.value = e.message
    } finally {
      loading.value = false
    }
  }

  // 固定年龄序列
  const ages = computed(() => ageDistribution.value.map(d => d.age))

  // 可模拟的年份范围
  const yearRange = computed(() => {
    if (!fertilityForecast.value.length) return { min: 1951, max: 2200 }
    return { min: 1951, max: fertilityForecast.value[fertilityForecast.value.length - 1].year }
  })

  function calcNewborns(pop, ages, fertilityRate, femaleRatio) {
    let fertilePop = 0
    for (let i = 0; i < ages.length; i++) {
      if (ages[i] >= 15 && ages[i] <= 49) {
        fertilePop += pop[i]
      }
    }
    return Math.round(fertilePop * femaleRatio * fertilityRate / 35)
  }

  function calcStats(ages, populations) {
    const total = populations.reduce((a, b) => a + b, 0)
    if (total === 0) return { total: 0, workingPop: 0, medianAge: 0, dependencyRatio: 0 }

    let cumulative = 0
    let medianAge = 0
    for (let i = 0; i < ages.length; i++) {
      cumulative += populations[i]
      if (cumulative >= total / 2) {
        medianAge = ages[i]
        break
      }
    }

    let old = 0, working = 0
    for (let i = 0; i < ages.length; i++) {
      if (ages[i] >= 60) old += populations[i]
      if (ages[i] >= 15 && ages[i] <= 59) working += populations[i]
    }
    const dependencyRatio = working > 0 ? old / working : 0

    return { total, workingPop: working, medianAge, dependencyRatio }
  }

  /**
   * 模拟时间线上所有年份的人口分布
   */
  function simulateTimeline(startYear, endYear) {
    if (!ageDistribution.value.length) return []

    const baseYear = 2025
    const histBaseYear = 2020
    const simAges = ageDistribution.value.map(d => d.age)

    const mortMap = {}
    for (const d of mortalityRate.value) mortMap[d.age] = d.mortality_rate
    const fertMap = {}
    for (const d of fertilityForecast.value) fertMap[d.year] = d.fertility_rate

    // 2020–2025 官方实测/校准列：直接逐岁覆盖模拟值
    const observed = new Map()
    for (const row of ageDistributionRaw.value) {
      for (const key of Object.keys(row)) {
        if (key === 'age') continue
        const year = Number(key)
        if (!Number.isFinite(year) || !Number.isFinite(row[key])) continue
        if (!observed.has(year)) observed.set(year, new Array(simAges.length).fill(0))
        observed.get(year)[simAges.indexOf(row.age)] = row[key]
      }
    }

    const basePop = ageDistribution.value.map(d => d.population)

    // 2026–2200：以 2025 为基准年前推
    const forward = new Map()
    if (endYear > baseYear) {
      const pop = [...basePop]
      for (let year = baseYear + 1; year <= endYear; year++) {
        const fertilityRate = fertilityOverride.value ?? (fertMap[year] ?? 0.7)
        const newborns = calcNewborns(pop, simAges, fertilityRate, femaleRatio.value)
        for (let i = pop.length - 1; i > 0; i--) pop[i] = pop[i - 1]
        pop[0] = newborns
        const mortImprovement = Math.pow(1 - 0.005, year - baseYear)
        for (let i = 0; i < pop.length; i++) {
          const baseMort = mortMap[simAges[i]] || 0
          const effectiveMort = baseMort * mortImprovement
          pop[i] = Math.round(pop[i] * (1 - effectiveMort))
        }
        forward.set(year, [...pop])
      }
    }

    // 1951–2019：以 2020 实测年龄结构为锚点按同一死亡率反推（回溯估算）
    const backward = new Map()
    if (startYear < histBaseYear) {
      const pop = [...(observed.get(histBaseYear) || basePop)]
      const lastIdx = pop.length - 1
      for (let year = histBaseYear - 1; year >= startYear; year--) {
        const yearsBack = histBaseYear - year - 1
        const mortWorsening = yearsBack > 0 ? 1 / Math.pow(1 - 0.005, yearsBack) : 1
        const prev = new Array(pop.length).fill(0)
        for (let i = 0; i < lastIdx; i++) {
          const baseMort = mortMap[simAges[i + 1]] || 0
          const effectiveMort = Math.min(baseMort * mortWorsening, 1)
          const survivalRate = 1 - effectiveMort
          prev[i] = survivalRate > 0 ? Math.round(pop[i + 1] / survivalRate) : 0
        }
        prev[lastIdx] = 0
        pop.splice(0, pop.length, ...prev)
        backward.set(year, [...pop])
      }
    }

    const timelineData = []
    for (let year = startYear; year <= endYear; year++) {
      let populations = null
      if (observed.has(year)) populations = observed.get(year)
      else if (backward.has(year)) populations = backward.get(year)
      else if (forward.has(year)) populations = forward.get(year)
      else if (year === baseYear) populations = [...basePop]
      if (populations) timelineData.push({ year, populations: [...populations] })
    }
    return timelineData
  }

  // 缓存时间线（所有图表共用，参数变化时自动重算）
  const timeline = computed(() => simulateTimeline(yearRange.value.min, yearRange.value.max))

  // 时间线统计数据（总人口、中位年龄、抚养比）
  const timelineStats = computed(() => {
    const a = ages.value
    return timeline.value.map(t => ({ year: t.year, ...calcStats(a, t.populations) }))
  })

  // 消费热点指数数据
  const hotspotChartData = computed(() => {
    const tl = timeline.value
    if (!tl.length) return { years: [], series: [] }

    const years = tl.map(t => t.year)
    const a = ages.value

    const series = hotspots.value.filter(h => h.enabled).map(h => ({
      name: h.name,
      data: tl.map(t => {
        let intensity = 0
        for (let i = 0; i < a.length; i++) {
          const w = Math.exp(-0.5 * ((a[i] - h.centerAge) / HOTSPOT_SIGMA.value) ** 2)
          intensity += t.populations[i] * w
        }
        return Math.round(intensity)
      }),
    }))

    return { years, series }
  })

  return {
    loading,
    error,
    loadData,
    yearRange,
    ages,
    timeline,
    timelineStats,
    // 可调参数
    fertilityOverride,
    femaleRatio,
    // 消费热点
    hotspots,
    hotspotSigma: HOTSPOT_SIGMA,
    hotspotChartData,
  }
}
