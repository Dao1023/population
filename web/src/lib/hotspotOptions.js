/**
 * 消费热点指数（2020 = 100）的 ECharts option 纯函数。
 *
 * 数据形状（usePopulation.hotspotChartData）：
 *   { years: number[], series: [{ name, centerAge, data: number[] }] }
 * data 已是 2020 = 100 的指数，不再是人口绝对量。
 */

export const HOTSPOT_BASE_YEAR = 2020
export const HOTSPOT_CORE = '婚房'

const TEXT = '#0f172a'
const AXIS = '#94a3b8'
const GRID = '#eef2f7'
const PRIMARY = '#2563eb'

const TOOLTIP_BASE = {
  backgroundColor: '#ffffff',
  borderColor: '#e7ebf1',
  borderWidth: 1,
  padding: [8, 12],
  textStyle: { color: TEXT, fontSize: 12 },
  extraCssText: 'border-radius:10px;box-shadow:0 8px 24px -12px rgba(15,23,42,0.25);',
}

const YEAR_AXIS = (years) => ({
  type: 'category',
  data: years.map(String),
  axisLine: { lineStyle: { color: '#e2e8f0' } },
  axisTick: { show: false },
  axisLabel: {
    color: AXIS,
    fontSize: 10,
    // 年份按 20 年取整（2000 / 2020 / 2040…），比按数组下标取更易读
    interval: (_, value) => Number(value) % 20 === 0,
  },
})

/**
 * 主图：品类 × 年份热力矩阵。
 * 行 = 品类（按中心年龄升序），列 = 年份，颜色 = 2020=100 指数。
 * 点击任意格子 → 选中该品类（组件里用 @click 拿到 value[1] 的 series 下标）。
 */
export function buildHotspotHeatmapOption({ years = [], series = [], selectedName = '' } = {}) {
  if (!years.length || !series.length) return {}

  const data = []
  let max = 0
  for (let y = 0; y < series.length; y++) {
    for (let x = 0; x < years.length; x++) {
      const v = series[y].data[x] ?? 0
      data.push([x, y, v])
      if (v > max) max = v
    }
  }

  const labels = series.map(s => `${s.name} · ${s.centerAge}岁`)
  const selectedIdx = series.findIndex(s => s.name === selectedName)
  const colors = ['#f8fafc', '#dbeafe', '#93c5fd', '#60a5fa', '#2563eb', '#1e3a8a']

  return {
    animation: false,
    grid: { left: 110, right: 20, top: 10, bottom: 48 },
    tooltip: {
      ...TOOLTIP_BASE,
      formatter(params) {
        const s = series[params.value[1]]
        if (!s) return ''
        return `${years[params.value[0]]} 年 · ${s.name}（中心年龄 ${s.centerAge} 岁）<br/>指数 <b>${Number(params.value[2]).toFixed(1)}</b>（2020 = 100）`
      },
    },
    xAxis: YEAR_AXIS(years),
    yAxis: {
      type: 'category',
      data: labels,
      inverse: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        margin: 10,
        formatter: value => (selectedIdx >= 0 && value === labels[selectedIdx] ? `{sel|▍${value}}` : `{off|${value}}`),
        rich: {
          sel: { color: '#1d4ed8', fontWeight: 700, fontSize: 11 },
          off: { color: '#64748b', fontSize: 11 },
        },
      },
    },
    visualMap: {
      type: 'continuous',
      seriesIndex: 0,
      min: 0,
      max: Math.max(200, Math.ceil(max / 50) * 50),
      calculable: false,
      orient: 'horizontal',
      left: 'center',
      bottom: 2,
      itemWidth: 11,
      itemHeight: 120,
      itemGap: 8,
      textGap: 10,
      precision: 0,
      text: ['越热', '越冷'],
      textStyle: { color: AXIS, fontSize: 10 },
      inRange: { color: colors },
    },
    series: [
      {
        name: '消费热点指数',
        type: 'heatmap',
        data,
        itemStyle: { borderWidth: 0.4, borderColor: '#ffffff' },
        emphasis: { itemStyle: { borderColor: '#0f172a', borderWidth: 1 } },
      },
    ],
  }
}

/**
 * 选中品类的走势：单条 2020=100 折线 + 100 基准线 + 峰值点。
 * populationIndex 是同一年份轴的「总人口 = 100」参照线（可选）。
 */
export function buildHotspotDetailOption({
  years = [],
  series = null,
  populationIndex = [],
  currentYear = null,
} = {}) {
  if (!series || !years.length) return {}

  const data = series.data
  let peakIdx = 0
  for (let i = 1; i < data.length; i++) {
    if (data[i] > data[peakIdx]) peakIdx = i
  }

  const markLineData = [
    {
      yAxis: 100,
      lineStyle: { color: '#94a3b8', type: 'dashed', width: 1 },
      label: { formatter: '2020 = 100', position: 'insideEndTop', color: '#64748b', fontSize: 10 },
    },
  ]
  if (currentYear != null && years.includes(Number(currentYear))) {
    markLineData.push({
      xAxis: String(currentYear),
      lineStyle: { color: '#cbd5e1', type: 'solid', width: 1 },
      label: { formatter: `${currentYear} 年`, position: 'insideEndTop', color: '#64748b', fontSize: 10 },
    })
  }

  const mainSeries = {
    name: `${series.name}指数`,
    type: 'line',
    data,
    smooth: 0.25,
    showSymbol: false,
    symbol: 'none',
    lineStyle: { width: 2.4, color: PRIMARY },
    itemStyle: { color: PRIMARY },
    areaStyle: {
      color: {
        type: 'linear',
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          { offset: 0, color: 'rgba(37,99,235,0.18)' },
          { offset: 1, color: 'rgba(37,99,235,0.01)' },
        ],
      },
    },
    markPoint: {
      symbol: 'circle',
      symbolSize: 7,
      itemStyle: { color: PRIMARY, borderColor: '#ffffff', borderWidth: 2 },
      label: {
        show: true,
        position: 'top',
        color: '#334155',
        fontSize: 10.5,
        fontWeight: 600,
        formatter: () => `区间峰值 ${years[peakIdx]} 年 · ${data[peakIdx].toFixed(0)}`,
      },
      data: [{ coord: [String(years[peakIdx]), data[peakIdx]], value: data[peakIdx] }],
    },
    markLine: { silent: true, symbol: 'none', data: markLineData },
  }

  const seriesList = [mainSeries]
  if (populationIndex.length === years.length && populationIndex.some(v => v != null)) {
    seriesList.push({
      name: '总人口指数',
      type: 'line',
      data: populationIndex,
      smooth: 0.25,
      showSymbol: false,
      symbol: 'none',
      lineStyle: { width: 1.4, color: '#94a3b8', type: 'dashed' },
      itemStyle: { color: '#94a3b8' },
    })
  }

  return {
    animation: false,
    grid: { left: 52, right: 28, top: 28, bottom: 42 },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      formatter(params) {
        let html = `${params[0].axisValue} 年<br/>`
        for (const p of params) {
          if (p.value == null) continue
          html += `${p.marker}${p.seriesName}: <b>${Number(p.value).toFixed(1)}</b><br/>`
        }
        return html
      },
    },
    legend: {
      bottom: 0,
      right: 0,
      itemWidth: 14,
      itemHeight: 8,
      textStyle: { color: '#64748b', fontSize: 10.5 },
    },
    xAxis: YEAR_AXIS(years),
    yAxis: {
      type: 'value',
      name: '2020 = 100',
      nameTextStyle: { color: AXIS, fontSize: 10 },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: GRID, type: 'dashed' } },
      axisLabel: { color: AXIS, fontSize: 10 },
    },
    series: seriesList,
  }
}
