/**
 * /cohort 页面的 ECharts option 纯函数。
 * 原则：只做时间并置（同图对齐 / 并列），不画因果箭头；实测实线、预测虚线、预测区浅色阴影。
 */

import { graphic } from 'echarts/core'

export const COHORT_COLORS = {
  age18: '#0d9488',
  age18Soft: '#99f6e4',
  graduates: '#2563eb',
  forecast: '#f59e0b',
  marriage: ['#f59e0b', '#2563eb', '#7c3aed', '#0ea5e9', '#94a3b8'],
  axis: '#94a3b8',
  grid: '#eef2f7',
  text: '#0f172a',
}

const TOOLTIP_BASE = {
  backgroundColor: '#ffffff',
  borderColor: '#e7ebf1',
  borderWidth: 1,
  padding: [8, 12],
  textStyle: { color: '#0f172a', fontSize: 12 },
  extraCssText: 'border-radius:10px;box-shadow:0 8px 24px -12px rgba(15,23,42,0.25);',
}
const AXIS_LINE = { lineStyle: { color: '#e2e8f0' } }
const SPLIT_LINE = { lineStyle: { color: COHORT_COLORS.grid, type: 'dashed' } }

function wan(value, digits = 1) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}
function dot(color) {
  return `<span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${color};margin-right:5px"></span>`
}

/* ------------------------------------------------------------ 18 岁人口 vs 高校毕业生（2010–2045） */
export function buildSupplyOption(ageRows = [], gradRows = [], forecastRows = []) {
  if (!ageRows.length) return {}
  const age = [...ageRows].filter(r => r.year >= 2010 && r.year <= 2045).sort((a, b) => a.year - b.year)
  const grad = [...gradRows].sort((a, b) => a.year - b.year)
  const fc = [...forecastRows].sort((a, b) => a.year - b.year)
  const years = age.map(r => String(r.year))
  const ageByYear = new Map(age.map(r => [r.year, r]))
  const gradByYear = new Map(grad.map(r => [r.year, r]))
  const fcByYear = new Map(fc.map(r => [r.year, r]))
  const lastObs = grad[grad.length - 1]
  const fcStart = fc[0]?.year
  const fcEnd = fc[fc.length - 1]?.year
  const agePeak = age.reduce((best, r) => (r.age18_pop_wan > best.age18_pop_wan ? r : best), age[0])
  const fcPeak = fc.length ? fc.reduce((best, r) => (r.graduates_wan > best.graduates_wan ? r : best), fc[0]) : null
  const age2030 = ageByYear.get(2030)
  const age2039 = ageByYear.get(2039)

  const badge = (text, color, bg) =>
    `<span style="display:inline-block;margin-left:4px;padding:1px 5px;border-radius:4px;font-size:10px;font-weight:600;color:${color};background:${bg}">${text}</span>`

  const pointLabel = (color, bg) => ({
    show: true,
    position: 'top',
    distance: 7,
    color,
    fontSize: 10,
    fontWeight: 600,
    backgroundColor: bg,
    padding: [1, 4],
    borderRadius: 3,
  })

  return {
    animationDuration: 500,
    grid: { left: 8, right: 34, top: 56, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 14,
      textStyle: { color: '#475569', fontSize: 11 },
      data: ['18 岁人口（站内人口投影）', '高校毕业生（实测）', '高校毕业生（预测）'],
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: '#cbd5e1', type: 'dashed' } },
      formatter(params) {
        const year = Number(params[0]?.axisValue)
        const a = ageByYear.get(year)
        const g = gradByYear.get(year)
        const f = fcByYear.get(year)
        const lines = [`<div style="font-weight:600;margin-bottom:4px">${year} 年</div>`]
        if (a) lines.push(`${dot(COHORT_COLORS.age18)}18 岁人口 <b>${wan(a.age18_pop_wan, 2)}</b> 万（站内人口投影）`)
        if (g) lines.push(`${dot(COHORT_COLORS.graduates)}高校毕业生 <b>${wan(g.graduates_wan, 2)}</b> 万${badge('实测', '#1d4ed8', '#dbeafe')}`)
        else if (f) {
          lines.push(
            `${dot(COHORT_COLORS.forecast)}高校毕业生预测 <b>${wan(f.graduates_wan, 2)}</b> 万${badge('预测', '#b45309', '#fef3c7')}` +
              `<br/><span style="display:inline-block;padding-left:13px;color:#64748b;font-size:11px">低–高情景 ${wan(f.graduates_low_wan, 1)}–${wan(f.graduates_high_wan, 1)} 万</span>`,
          )
        }
        if (year >= 2026) {
          lines.push('<div style="margin-top:3px;color:#94a3b8;font-size:10.5px">2026 年起 18 岁人口与毕业生均为站内推演，非官方预测</div>')
        }
        return lines.join('<br/>')
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      boundaryGap: false,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: {
        color: COHORT_COLORS.axis,
        fontSize: 10,
        interval: index => index === 0 || index === years.length - 1 || Number(years[index]) % 5 === 0,
      },
    },
    yAxis: {
      type: 'value',
      name: '万人',
      nameTextStyle: { color: COHORT_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 6] },
      min: 0,
      max: 2000,
      interval: 400,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: COHORT_COLORS.axis, fontSize: 10 },
    },
    series: [
      {
        name: '18 岁人口（站内人口投影）',
        type: 'line',
        data: years.map(y => ageByYear.get(Number(y))?.age18_pop_wan ?? null),
        symbol: 'none',
        showSymbol: false,
        lineStyle: { width: 2.2, color: COHORT_COLORS.age18 },
        itemStyle: { color: COHORT_COLORS.age18 },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(13,148,136,0.16)' },
            { offset: 1, color: 'rgba(13,148,136,0.01)' },
          ]),
        },
        z: 2,
        markPoint: {
          symbol: 'circle',
          symbolSize: 7,
          data: [
            ...(age2030
              ? [
                  {
                    name: `${age2030.year} 年 ${wan(age2030.age18_pop_wan)} 万`,
                    coord: [String(age2030.year), age2030.age18_pop_wan],
                    itemStyle: { color: COHORT_COLORS.age18 },
                    label: { ...pointLabel('#0f766e', 'rgba(240,253,250,0.95)'), formatter: () => `${age2030.year} 年 ${wan(age2030.age18_pop_wan)} 万` },
                  },
                ]
              : []),
            ...(age2039
              ? [
                  {
                    name: `${age2039.year} 年 ${wan(age2039.age18_pop_wan)} 万`,
                    coord: [String(age2039.year), age2039.age18_pop_wan],
                    itemStyle: { color: COHORT_COLORS.age18 },
                    label: { ...pointLabel('#0f766e', 'rgba(240,253,250,0.95)'), position: 'bottom', formatter: () => `${age2039.year} 年 ${wan(age2039.age18_pop_wan)} 万` },
                  },
                ]
              : []),
          ],
        },
      },
      {
        name: '高校毕业生（实测）',
        type: 'line',
        data: years.map(y => gradByYear.get(Number(y))?.graduates_wan ?? null),
        symbol: 'circle',
        symbolSize: 4,
        showSymbol: true,
        connectNulls: false,
        lineStyle: { width: 2.6, color: COHORT_COLORS.graduates },
        itemStyle: { color: COHORT_COLORS.graduates },
        z: 4,
        markPoint: lastObs
          ? {
              symbol: 'circle',
              symbolSize: 6,
              data: [
                {
                  name: `${lastObs.year} 年 ${wan(lastObs.graduates_wan)} 万`,
                  coord: [String(lastObs.year), lastObs.graduates_wan],
                  itemStyle: { color: COHORT_COLORS.graduates },
                  label: { ...pointLabel('#1d4ed8', 'rgba(255,255,255,0.92)'), position: 'left', formatter: () => `${lastObs.year} 年 ${wan(lastObs.graduates_wan)} 万` },
                },
              ],
            }
          : undefined,
      },
      ...(fc.length
        ? [
            {
              name: '高校毕业生（预测）',
              type: 'line',
              data: years.map(y => {
                const year = Number(y)
                if (lastObs && year === lastObs.year) return lastObs.graduates_wan
                if (year < fcStart) return null
                return fcByYear.get(year)?.graduates_wan ?? null
              }),
              symbol: 'circle',
              symbolSize: 3,
              showSymbol: true,
              connectNulls: false,
              lineStyle: { width: 2.6, color: COHORT_COLORS.forecast, type: 'dashed' },
              itemStyle: { color: COHORT_COLORS.forecast },
              z: 3,
              markArea: {
                silent: true,
                itemStyle: { color: 'rgba(245,158,11,0.06)' },
                label: {
                  show: true,
                  position: 'insideBottomRight',
                  color: '#b45309',
                  fontSize: 10,
                  formatter: `预测区 ${fcStart}–${fcEnd}`,
                },
                data: [[{ xAxis: String(fcStart) }, { xAxis: String(fcEnd) }]],
              },
              markLine: {
                silent: true,
                symbol: 'none',
                lineStyle: { color: '#fcd34d', type: 'dashed', width: 1.4 },
                label: { show: false },
                data: [{ xAxis: String(fcStart) }],
              },
              ...(fcPeak
                ? {
                    markPoint: {
                      symbol: 'circle',
                      symbolSize: 7,
                      data: [
                        {
                          name: `${fcPeak.year} 年 ${wan(fcPeak.graduates_wan)} 万`,
                          coord: [String(fcPeak.year), fcPeak.graduates_wan],
                          itemStyle: { color: COHORT_COLORS.forecast },
                          label: { ...pointLabel('#92400e', 'rgba(255,251,235,0.95)'), formatter: () => `${fcPeak.year} 峰值 ${wan(fcPeak.graduates_wan)} 万` },
                        },
                      ],
                    },
                  }
                : {}),
            },
          ]
        : []),
    ],
  }
}

/* ------------------------------------------------------------ 2025 年结婚登记年龄结构（100% 水平堆叠条） */
export function buildMarriageAgeOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows]
  return {
    animationDuration: 500,
    grid: { left: 8, right: 8, top: 34, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
      textStyle: { color: '#475569', fontSize: 11 },
      data: data.map(r => `${r.age_group} 岁`),
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'item',
      formatter(params) {
        const row = data.find(r => `${r.age_group} 岁` === params.seriesName)
        if (!row) return ''
        return (
          `<div style="font-weight:600;margin-bottom:3px">2025 年 · ${row.age_group} 岁</div>` +
          `<b>${wan(row.persons_wan)}</b> 万人 · 占 <b>${row.share_pct.toFixed(2)}%</b><br/>` +
          `<span style="color:#64748b;font-size:11px">约 ${wan(row.persons_wan / 2)} 万对（按 1 对 = 2 人折算）</span>`
        )
      },
    },
    xAxis: {
      type: 'value',
      max: 100,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { color: COHORT_COLORS.axis, fontSize: 10, formatter: '{value}%' },
    },
    yAxis: {
      type: 'category',
      data: ['2025 年'],
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#334155', fontSize: 12, fontWeight: 600 },
    },
    series: data.map((r, i) => ({
      name: `${r.age_group} 岁`,
      type: 'bar',
      stack: 'age',
      barWidth: 48,
      data: [r.share_pct],
      itemStyle: { color: COHORT_COLORS.marriage[i % COHORT_COLORS.marriage.length] },
      label: {
        show: true,
        position: 'inside',
        color: '#ffffff',
        fontSize: r.share_pct < 15 ? 9 : 10.5,
        fontWeight: 600,
        formatter: p => `${Number(p.value).toFixed(1)}%`,
      },
      emphasis: { focus: 'series' },
    })),
  }
}
