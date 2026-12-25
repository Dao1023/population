/**
 * /employment 页面的 ECharts option 纯函数。
 * 组件只负责渲染；数值、口径提示、配色都在这里，方便以后静态导出复用。
 */

import { graphic } from 'echarts/core'

export const EMPLOYMENT_COLORS = {
  graduates: '#2563eb',
  graduatesSoft: '#bfdbfe',
  postgraduate: '#60a5fa',
  enrollment: '#7c3aed',
  primary: '#f59e0b',
  secondary: '#94a3b8',
  tertiary: '#2563eb',
  unemploymentAvg: '#dc2626',
  unemploymentDec: '#f59e0b',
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
const SPLIT_LINE = { lineStyle: { color: EMPLOYMENT_COLORS.grid, type: 'dashed' } }

function wan(value, digits = 1) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}
function pct(value, digits = 1) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}
function yearLabelInterval(years) {
  return index => index === 0 || index === years.length - 1 || index % 5 === 0
}

/* ------------------------------------------------------------ 毕业生人数曲线 */
export function buildGraduatesOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.year - b.year)
  const years = data.map(r => String(r.year))
  const last = data[data.length - 1]
  const first = data[0]

  return {
    animationDuration: 500,
    grid: { left: 8, right: 34, top: 52, bottom: 4, containLabel: true },
    legend: {
      top: 4,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 16,
      textStyle: { color: '#475569', fontSize: 11 },
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: '#cbd5e1', type: 'dashed' } },
      formatter(params) {
        const year = Number(params[0]?.axisValue)
        const row = data.find(r => r.year === year)
        if (!row) return ''
        return (
          `<div style="font-weight:600;margin-bottom:4px">${year} 年</div>` +
          `毕业生 <b>${wan(row.graduates_wan, 2)}</b> 万人<br/>` +
          `普通、职业本专科 <b>${wan(row.undergrad_graduates_wan, 2)}</b> 万人<br/>` +
          `研究生 <b>${wan(row.postgraduate_graduates_wan, 2)}</b> 万人<br/>` +
          `高等教育毛入学率 <b>${pct(row.gross_enrollment_rate_pct)}%</b>`
        )
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      boundaryGap: false,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, interval: yearLabelInterval(years) },
    },
    yAxis: {
      type: 'value',
      name: '万人',
      nameTextStyle: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 6] },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: EMPLOYMENT_COLORS.axis, fontSize: 10 },
    },
    series: [
      {
        name: '毕业生人数',
        type: 'line',
        data: data.map(r => r.graduates_wan),
        symbol: 'circle',
        symbolSize: 4,
        showSymbol: true,
        lineStyle: { width: 2.6, color: EMPLOYMENT_COLORS.graduates },
        itemStyle: { color: EMPLOYMENT_COLORS.graduates },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(37,99,235,0.16)' },
            { offset: 1, color: 'rgba(37,99,235,0.01)' },
          ]),
        },
        markPoint: {
          symbol: 'circle',
          symbolSize: 7,
          label: {
            show: true,
            color: '#334155',
            fontSize: 10,
            backgroundColor: 'rgba(255,255,255,0.92)',
            padding: [1, 4],
            borderRadius: 3,
            formatter: () => `${last.year} ${wan(last.graduates_wan)} 万`,
          },
          data: [{ coord: [String(last.year), last.graduates_wan], label: { position: 'top', distance: 8 } }],
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#cbd5e1', type: 'dashed' },
          label: { color: '#94a3b8', fontSize: 10, formatter: `2000 年 ${wan(first.graduates_wan)} 万` },
          data: [{ yAxis: first.graduates_wan }],
        },
      },
    ],
  }
}

/* ------------------------------------------------------------ 高等教育毛入学率 */
export function buildEnrollmentOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.year - b.year)
  const years = data.map(r => String(r.year))
  const first = data[0]
  const last = data[data.length - 1]

  return {
    animationDuration: 500,
    grid: { left: 8, right: 34, top: 30, bottom: 4, containLabel: true },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: '#cbd5e1', type: 'dashed' } },
      formatter(params) {
        const year = Number(params[0]?.axisValue)
        const row = data.find(r => r.year === year)
        if (!row) return ''
        return (
          `<div style="font-weight:600;margin-bottom:4px">${year} 年</div>` +
          `高等教育毛入学率 <b>${pct(row.gross_enrollment_rate_pct)}%</b><br/>` +
          `毕业生 <b>${wan(row.graduates_wan)}</b> 万人`
        )
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      boundaryGap: false,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, interval: yearLabelInterval(years) },
    },
    yAxis: {
      type: 'value',
      name: '%',
      nameTextStyle: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 6] },
      min: 0,
      max: 70,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, formatter: '{value}%' },
    },
    series: [
      {
        name: '高等教育毛入学率',
        type: 'line',
        data: data.map(r => r.gross_enrollment_rate_pct),
        symbol: 'circle',
        symbolSize: 3,
        showSymbol: true,
        lineStyle: { width: 2.4, color: EMPLOYMENT_COLORS.enrollment },
        itemStyle: { color: EMPLOYMENT_COLORS.enrollment },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(124,58,237,0.14)' },
            { offset: 1, color: 'rgba(124,58,237,0.01)' },
          ]),
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#cbd5e1', type: 'dashed' },
          label: { color: '#94a3b8', fontSize: 10, formatter: '50%' },
          data: [{ yAxis: 50 }],
        },
        markPoint: {
          symbol: 'circle',
          symbolSize: 7,
          label: {
            show: true,
            color: '#334155',
            fontSize: 10,
            backgroundColor: 'rgba(255,255,255,0.92)',
            padding: [1, 4],
            borderRadius: 3,
            formatter: () => `${last.year} ${pct(last.gross_enrollment_rate_pct)}%`,
          },
          data: [{ coord: [String(last.year), last.gross_enrollment_rate_pct], label: { position: 'top', distance: 8 } }],
        },
      },
    ],
  }
}

/* ------------------------------------------------------------ 三次产业就业结构 */
export function buildIndustryOption(rows = [], metric = 'pct') {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.year - b.year)
  const years = data.map(r => String(r.year))
  const pctMode = metric !== 'wan'

  const stack = (name, color, key) => ({
    name,
    type: 'bar',
    stack: 'industry',
    data: data.map(r => (pctMode ? r[`${key}_pct`] : r[`${key}_wan`])),
    itemStyle: { color },
    barMaxWidth: 18,
  })

  return {
    animationDuration: 500,
    grid: { left: 8, right: 12, top: 48, bottom: 4, containLabel: true },
    legend: {
      top: 4,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 14,
      textStyle: { color: '#475569', fontSize: 11 },
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(148,163,184,0.10)' } },
      formatter(params) {
        const year = Number(params[0]?.axisValue)
        const row = data.find(r => r.year === year)
        if (!row) return ''
        return (
          `<div style="font-weight:600;margin-bottom:4px">${year} 年</div>` +
          `就业人员合计 <b>${wan(row.employment_wan, 0)}</b> 万人<br/>` +
          `第一产业 <b>${pct(row.primary_pct)}%</b>（${wan(row.primary_wan, 0)} 万）<br/>` +
          `第二产业 <b>${pct(row.secondary_pct)}%</b>（${wan(row.secondary_wan, 0)} 万）<br/>` +
          `第三产业 <b>${pct(row.tertiary_pct)}%</b>（${wan(row.tertiary_wan, 0)} 万）`
        )
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, interval: yearLabelInterval(years) },
    },
    yAxis: {
      type: 'value',
      name: pctMode ? '占比' : '万人',
      nameTextStyle: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 6] },
      max: pctMode ? 100 : undefined,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: {
        color: EMPLOYMENT_COLORS.axis,
        fontSize: 10,
        formatter: pctMode ? '{value}%' : '{value}',
      },
    },
    series: [
      stack('第一产业', EMPLOYMENT_COLORS.primary, 'primary'),
      stack('第二产业', EMPLOYMENT_COLORS.secondary, 'secondary'),
      stack('第三产业', EMPLOYMENT_COLORS.tertiary, 'tertiary'),
    ],
  }
}

/* ------------------------------------------------------------ 城镇调查失业率 */
export function buildUnemploymentOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.year - b.year)
  const years = data.map(r => String(r.year))

  return {
    animationDuration: 500,
    grid: { left: 8, right: 34, top: 46, bottom: 4, containLabel: true },
    legend: {
      top: 4,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 16,
      textStyle: { color: '#475569', fontSize: 11 },
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: '#cbd5e1', type: 'dashed' } },
      formatter(params) {
        const year = Number(params[0]?.axisValue)
        const row = data.find(r => r.year === year)
        if (!row) return ''
        const avg = row.unemployment_annual_avg_pct == null ? '—（2018 仅年末）' : `${pct(row.unemployment_annual_avg_pct)}%`
        return (
          `<div style="font-weight:600;margin-bottom:4px">${year} 年</div>` +
          `1–12 月平均 <b>${avg}</b><br/>` +
          `12 月值 <b>${pct(row.unemployment_dec_pct)}%</b>`
        )
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      boundaryGap: false,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: { color: EMPLOYMENT_COLORS.axis, fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      name: '%',
      nameTextStyle: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 6] },
      min: 4.5,
      max: 6,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, formatter: '{value}%' },
    },
    series: [
      {
        name: '全年平均',
        type: 'line',
        data: data.map(r => r.unemployment_annual_avg_pct),
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: true,
        connectNulls: false,
        lineStyle: { width: 2.6, color: EMPLOYMENT_COLORS.unemploymentAvg },
        itemStyle: { color: EMPLOYMENT_COLORS.unemploymentAvg },
      },
      {
        name: '12 月值',
        type: 'line',
        data: data.map(r => r.unemployment_dec_pct),
        symbol: 'circle',
        symbolSize: 3,
        showSymbol: true,
        lineStyle: { width: 1.8, color: EMPLOYMENT_COLORS.unemploymentDec, type: 'dashed' },
        itemStyle: { color: EMPLOYMENT_COLORS.unemploymentDec },
      },
    ],
  }
}
