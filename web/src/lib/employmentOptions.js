/**
 * /employment 页面的 ECharts option 纯函数。
 * 组件只负责渲染；数值、口径提示、配色都在这里，方便以后静态导出复用。
 */

import { graphic } from 'echarts/core'

export const EMPLOYMENT_COLORS = {
  graduates: '#2563eb',
  graduatesSoft: '#bfdbfe',
  forecast: '#f59e0b',
  postgraduate: '#60a5fa',
  enrollment: '#7c3aed',
  primary: '#f59e0b',
  secondary: '#94a3b8',
  tertiary: '#2563eb',
  unemploymentAvg: '#dc2626',
  unemploymentDec: '#f59e0b',
  // 供需三口径：毛流量（灰蓝）与净流量（橙）分开
  newJobs: '#64748b',
  netJobs: '#f97316',
  // 青年失业率（不含在校生，2023-12 起）
  youth1624: '#dc2626',
  youth2529: '#f59e0b',
  youth3059: '#94a3b8',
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
/** tooltip 里的小色块 */
function dot(color) {
  return `<span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${color};margin-right:5px"></span>`
}
/** 带正负号的变化（pct 为百分点或 %） */
function signed(value, digits = 1) {
  if (!Number.isFinite(value)) return '—'
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(digits)}`
}
function yearLabelInterval(years) {
  return index => index === 0 || index === years.length - 1 || index % 5 === 0
}

/* ------------------------------------------------------------ 毕业生人数曲线（实测 + 预测） */
export function buildGraduatesOption(rows = [], forecastRows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.year - b.year)
  const fc = [...forecastRows].sort((a, b) => a.year - b.year)
  const observedByYear = new Map(data.map(r => [r.year, r]))
  const forecastByYear = new Map(fc.map(r => [r.year, r]))
  const years = [...new Set([...data.map(r => r.year), ...fc.map(r => r.year)])]
    .sort((a, b) => a - b)
    .map(String)
  const last = data[data.length - 1]
  const first = data[0]
  const fcStart = fc[0]?.year
  const fcEnd = fc[fc.length - 1]?.year
  const peak = fc.length ? fc.reduce((best, r) => (r.graduates_wan > best.graduates_wan ? r : best), fc[0]) : null

  const badge = (text, color, bg) =>
    `<span style="display:inline-block;margin-left:4px;padding:1px 5px;border-radius:4px;font-size:10px;font-weight:600;color:${color};background:${bg}">${text}</span>`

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
        const row = observedByYear.get(year)
        const pred = forecastByYear.get(year)
        if (pred) {
          return (
            `<div style="font-weight:600;margin-bottom:4px">${year} 年${badge('预测', '#b45309', '#fef3c7')}</div>` +
            `预测毕业生 <b>${wan(pred.graduates_wan, 2)}</b> 万人（低–高 ${wan(pred.graduates_low_wan, 1)}–${wan(pred.graduates_high_wan, 1)}）<br/>` +
            `普通、职业本专科 <b>${wan(pred.undergrad_graduates_wan, 2)}</b> 万人<br/>` +
            `　= 系数 ${pct(pred.undergrad_coefficient_pct, 2)}% × ${pred.undergrad_cohort_year} 年为中心的 18 岁人口均值 ${wan(pred.undergrad_cohort18_wan, 1)} 万<br/>` +
            `研究生 <b>${wan(pred.postgraduate_graduates_wan, 2)}</b> 万人<br/>` +
            `　= 系数 ${pct(pred.postgrad_coefficient_pct, 2)}% × ${pred.postgrad_cohort_year} 年为中心的 18 岁人口均值 ${wan(pred.postgrad_cohort18_wan, 1)} 万`
          )
        }
        if (!row) return ''
        return (
          `<div style="font-weight:600;margin-bottom:4px">${year} 年${badge('实测', '#1d4ed8', '#dbeafe')}</div>` +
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
        name: '毕业生人数（实测）',
        type: 'line',
        data: years.map(y => observedByYear.get(Number(y))?.graduates_wan ?? null),
        symbol: 'circle',
        symbolSize: 4,
        showSymbol: true,
        connectNulls: false,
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
          label: { color: '#94a3b8', fontSize: 10, formatter: `${first.year} 年 ${wan(first.graduates_wan)} 万` },
          data: [{ yAxis: first.graduates_wan }],
        },
      },
      ...(fc.length
        ? [
            {
              name: '毕业生人数（预测）',
              type: 'line',
              // 用最后一个实测点作虚线起点，保证实线→虚线视觉衔接
              data: years.map(y => {
                const year = Number(y)
                if (year === last.year) return last.graduates_wan
                if (year < fcStart) return null
                return forecastByYear.get(year)?.graduates_wan ?? null
              }),
              symbol: 'circle',
              symbolSize: 4,
              showSymbol: true,
              connectNulls: false,
              lineStyle: { width: 2.6, color: EMPLOYMENT_COLORS.forecast, type: 'dashed' },
              itemStyle: { color: EMPLOYMENT_COLORS.forecast },
              markArea: {
                silent: true,
                itemStyle: { color: 'rgba(245,158,11,0.06)' },
                label: {
                  show: true,
                  position: 'insideTop',
                  color: '#b45309',
                  fontSize: 10,
                  formatter: `预测区 ${fcStart}–${fcEnd}（系数冻结在 ${last.year} 年）`,
                },
                data: [[{ xAxis: String(fcStart) }, { xAxis: String(fcEnd) }]],
              },
              markLine: {
                silent: true,
                symbol: 'none',
                lineStyle: { color: '#fcd34d', type: 'dashed', width: 1.4 },
                label: { color: '#b45309', fontSize: 10, formatter: `${fcStart} 起预测`, position: 'insideEndTop' },
                data: [{ xAxis: String(fcStart) }],
              },
              ...(peak
                ? {
                    markPoint: {
                      symbol: 'circle',
                      symbolSize: 7,
                      label: {
                        show: true,
                        color: '#92400e',
                        fontSize: 10,
                        backgroundColor: 'rgba(255,251,235,0.95)',
                        padding: [1, 4],
                        borderRadius: 3,
                        formatter: () => `${peak.year} 峰值 ${wan(peak.graduates_wan)} 万`,
                      },
                      data: [{ coord: [String(peak.year), peak.graduates_wan], label: { position: 'top', distance: 8 } }],
                    },
                  }
                : {}),
            },
          ]
        : []),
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

/* ------------------------------------------------------------ 毕业生供给 vs 就业吸纳：三口径分组柱（2021–2025） */
export function buildSupplyDemandOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.year - b.year)
  const years = data.map(r => String(r.year))
  const byYear = new Map(data.map(r => [r.year, r]))
  const valueLabel = color => ({
    show: true,
    position: 'top',
    distance: 3,
    color,
    fontSize: 9.5,
    fontWeight: 600,
    formatter: p => (Number.isFinite(p.value) ? String(Math.round(p.value)).replace('-', '−') : ''),
  })

  return {
    animationDuration: 500,
    grid: { left: 8, right: 14, top: 58, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      right: 0,
      type: 'plain',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
      textStyle: { color: '#475569', fontSize: 11 },
      data: ['高校毕业生（供给）', '城镇新增就业（毛流量）', '城镇就业人员净增（净流量）'],
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(148,163,184,0.12)' } },
      formatter(params) {
        const year = Number(params[0]?.axisValue)
        const row = byYear.get(year)
        if (!row) return ''
        const net = row.urban_employment_net_wan
        const netText = Number.isFinite(net) ? `${net > 0 ? '+' : ''}${net.toFixed(0)}`.replace('-', '−') : '—'
        const ratio = Number.isFinite(row.graduates_to_new_jobs_pct)
          ? `${row.graduates_to_new_jobs_pct.toFixed(1)}%`
          : '—'
        const multiple = Number.isFinite(row.graduates_to_net_multiple)
          ? `${row.graduates_to_net_multiple.toFixed(1)} 倍`
          : '—（净增为负，不计算）'
        return (
          `<div style="font-weight:600;margin-bottom:4px">${year} 年 <span style="font-weight:400;color:#64748b;font-size:11px">单位：万人</span></div>` +
          `${dot(EMPLOYMENT_COLORS.graduates)}高校毕业生（供给） <b>${wan(row.graduates_wan, 2)}</b><br/>` +
          `${dot(EMPLOYMENT_COLORS.newJobs)}城镇新增就业（毛流量） <b>${wan(row.urban_new_jobs_wan, 0)}</b><br/>` +
          `<span style="display:inline-block;padding-left:13px;color:#64748b;font-size:11px">其中：失业人员再就业 ${wan(row.urban_reemployment_wan, 0)} 万 · 困难人员就业 ${wan(row.urban_difficult_jobs_wan, 0)} 万</span><br/>` +
          `${dot(EMPLOYMENT_COLORS.netJobs)}城镇就业人员净增（净流量） <b>${netText}</b><br/>` +
          `<span style="display:inline-block;padding-left:13px;color:#64748b;font-size:11px">年末 ${wan(row.urban_employment_wan, 0)} 万 − 上年末 ${wan(row.urban_employment_prev_wan, 0)} 万</span>` +
          `<div style="margin-top:4px;padding-top:4px;border-top:1px solid #eef2f7">毕业生 ÷ 城镇新增就业 = <b>${ratio}</b><br/>毕业生 ÷ 城镇就业净增 = <b>${multiple}</b></div>` +
          `<div style="margin-top:2px;color:#94a3b8;font-size:10.5px">三个口径不同，比值只作量级对照，不是「挤占率」</div>`
        )
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: { color: '#475569', fontSize: 11, fontWeight: 500 },
    },
    yAxis: {
      type: 'value',
      name: '万人',
      nameTextStyle: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 6] },
      // 负区间留给 2022 年的净减（−842 万）：毛流量与净流量方向可以相反
      min: -1000,
      max: 1500,
      interval: 500,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: EMPLOYMENT_COLORS.axis, fontSize: 10 },
    },
    series: [
      {
        name: '高校毕业生（供给）',
        type: 'bar',
        data: data.map(r => r.graduates_wan),
        barMaxWidth: 20,
        itemStyle: { color: EMPLOYMENT_COLORS.graduates, borderRadius: [3, 3, 0, 0] },
        // 三根柱在窄屏只有 ~10px 宽，柱顶数字会互相压住：只给「净增」柱标数，其余看 tooltip 与下方关键读数
        label: { show: false },
        emphasis: { focus: 'series' },
      },
      {
        name: '城镇新增就业（毛流量）',
        type: 'bar',
        data: data.map(r => r.urban_new_jobs_wan),
        barMaxWidth: 20,
        itemStyle: { color: EMPLOYMENT_COLORS.newJobs, borderRadius: [3, 3, 0, 0] },
        label: { show: false },
        emphasis: { focus: 'series' },
      },
      {
        name: '城镇就业人员净增（净流量）',
        type: 'bar',
        data: data.map(r => {
          const v = r.urban_employment_net_wan
          return v < 0
            ? { value: v, label: { position: 'bottom', distance: 3 }, itemStyle: { borderRadius: [0, 0, 3, 3] } }
            : v
        }),
        barMaxWidth: 20,
        itemStyle: { color: EMPLOYMENT_COLORS.netJobs, borderRadius: [3, 3, 0, 0] },
        label: valueLabel('#c2410c'),
        emphasis: { focus: 'series' },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#94a3b8', width: 1, type: 'solid' },
          label: { show: false },
          data: [{ yAxis: 0 }],
        },
      },
    ],
  }
}

/* ------------------------------------------------------------ 供需指数化折线（2021 = 100） */
export function buildSupplyDemandIndexOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.year - b.year)
  const years = data.map(r => String(r.year))
  const base = data[0]
  const byYear = new Map(data.map(r => [r.year, r]))
  const idx = (r, key) => Number(((r[key] / base[key]) * 100).toFixed(1))
  const gradIdx = data.map(r => idx(r, 'graduates_wan'))
  const jobsIdx = data.map(r => idx(r, 'urban_new_jobs_wan'))
  const stockIdx = data.map(r => idx(r, 'urban_employment_wan'))
  const lastYear = years[years.length - 1]

  const endPoint = (color, value, position) => ({
    symbol: 'circle',
    symbolSize: 7,
    label: {
      show: true,
      position,
      distance: 6,
      color,
      fontSize: 10,
      fontWeight: 600,
      backgroundColor: 'rgba(255,255,255,0.92)',
      padding: [1, 4],
      borderRadius: 3,
      formatter: () => value.toFixed(1),
    },
    data: [{ coord: [lastYear, value] }],
  })

  return {
    animationDuration: 500,
    grid: { left: 8, right: 16, top: 56, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      right: 0,
      type: 'plain',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
      textStyle: { color: '#475569', fontSize: 11 },
      data: ['高校毕业生', '城镇新增就业（毛流量）', '城镇就业人员（年末存量）'],
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: '#cbd5e1', type: 'dashed' } },
      formatter(params) {
        const year = Number(params[0]?.axisValue)
        const row = byYear.get(year)
        if (!row) return ''
        const line = (color, name, index, raw) =>
          `${dot(color)}${name} <b>${index.toFixed(1)}</b> <span style="color:#64748b">（${raw}，${signed(index - 100)}%）</span><br/>`
        return (
          `<div style="font-weight:600;margin-bottom:4px">${year} 年 <span style="font-weight:400;color:#64748b;font-size:11px">指数：2021 = 100</span></div>` +
          line(EMPLOYMENT_COLORS.graduates, '高校毕业生', idx(row, 'graduates_wan'), `${wan(row.graduates_wan, 2)} 万`) +
          line(EMPLOYMENT_COLORS.newJobs, '城镇新增就业（毛流量）', idx(row, 'urban_new_jobs_wan'), `${wan(row.urban_new_jobs_wan, 0)} 万`) +
          line(EMPLOYMENT_COLORS.youth3059, '城镇就业人员（年末存量）', idx(row, 'urban_employment_wan'), `${wan(row.urban_employment_wan, 0)} 万`) +
          `<div style="margin-top:2px;color:#94a3b8;font-size:10.5px">毕业生含升学、出国、灵活就业等去向；存量含农民工、退休等全部变动</div>`
        )
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      boundaryGap: true,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: { color: '#475569', fontSize: 11, fontWeight: 500 },
    },
    yAxis: {
      type: 'value',
      name: '指数',
      nameTextStyle: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 6] },
      min: 90,
      max: 140,
      interval: 10,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: EMPLOYMENT_COLORS.axis, fontSize: 10 },
    },
    series: [
      {
        name: '高校毕业生',
        type: 'line',
        data: gradIdx,
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: true,
        lineStyle: { width: 2.6, color: EMPLOYMENT_COLORS.graduates },
        itemStyle: { color: EMPLOYMENT_COLORS.graduates },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(37,99,235,0.16)' },
            { offset: 1, color: 'rgba(37,99,235,0.01)' },
          ]),
        },
        z: 3,
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#cbd5e1', type: 'dashed' },
          label: { color: '#94a3b8', fontSize: 10, formatter: '2021 = 100', position: 'insideEndTop' },
          data: [{ yAxis: 100 }],
        },
        markPoint: endPoint('#1d4ed8', gradIdx[gradIdx.length - 1], 'top'),
      },
      {
        name: '城镇新增就业（毛流量）',
        type: 'line',
        data: jobsIdx,
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: true,
        lineStyle: { width: 2.2, color: EMPLOYMENT_COLORS.newJobs },
        itemStyle: { color: EMPLOYMENT_COLORS.newJobs },
        z: 2,
        markPoint: endPoint('#475569', jobsIdx[jobsIdx.length - 1], 'bottom'),
      },
      {
        name: '城镇就业人员（年末存量）',
        type: 'line',
        data: stockIdx,
        symbol: 'circle',
        symbolSize: 3,
        showSymbol: true,
        lineStyle: { width: 1.6, color: '#94a3b8', type: 'dashed' },
        itemStyle: { color: '#94a3b8' },
        z: 1,
      },
    ],
  }
}

/* ------------------------------------------------------------ 青年失业率（不含在校生，2023-12 起） */
export function buildYouthUnemploymentOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => String(a.month).localeCompare(String(b.month)))
  const months = data.map(r => r.month)
  const byMonth = new Map(data.map(r => [r.month, r]))
  const first = data[0]
  const last = data[data.length - 1]
  const K16 = 'youth_16_24_unemployment_pct'
  const K25 = 'youth_25_29_unemployment_pct'
  const K30 = 'youth_30_59_unemployment_pct'
  const vals16 = data.map(r => r[K16])
  const maxVal = Math.max(...vals16)
  const maxRow = data.find(r => r[K16] === maxVal)

  const pointLabel = (position, color) => ({
    show: true,
    position,
    distance: 7,
    color,
    fontSize: 10,
    fontWeight: 600,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: [1, 4],
    borderRadius: 3,
    formatter: p => p.name,
  })

  return {
    animationDuration: 500,
    grid: { left: 8, right: 42, top: 60, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      right: 0,
      type: 'plain',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
      textStyle: { color: '#475569', fontSize: 11 },
      data: ['16–24 岁（不含在校生）', '25–29 岁（不含在校生）', '30–59 岁（参照）'],
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: '#cbd5e1', type: 'dashed' } },
      formatter(params) {
        const month = params[0]?.axisValue
        const row = byMonth.get(month)
        if (!row) return ''
        const [y, m] = String(month).split('-')
        const prev = byMonth.get(`${Number(y) - 1}-${m}`)
        const yoyLine = prev
          ? `<div style="margin-top:4px;padding-top:4px;border-top:1px solid #eef2f7">同比（${Number(y) - 1}-${m}）：16–24 岁 <b>${signed(row[K16] - prev[K16])}</b>、25–29 岁 <b>${signed(row[K25] - prev[K25])}</b> 个百分点</div>`
          : ''
        return (
          `<div style="font-weight:600;margin-bottom:4px">${month} <span style="font-weight:400;color:#64748b;font-size:11px">全国城镇 · 不含在校生</span></div>` +
          `${dot(EMPLOYMENT_COLORS.youth1624)}16–24 岁 <b>${pct(row[K16])}%</b><br/>` +
          `${dot(EMPLOYMENT_COLORS.youth2529)}25–29 岁 <b>${pct(row[K25])}%</b><br/>` +
          `${dot(EMPLOYMENT_COLORS.youth3059)}30–59 岁（参照） <b>${pct(row[K30])}%</b><br/>` +
          `<span style="display:inline-block;padding-left:13px;color:#64748b;font-size:11px">16–24 岁是 30–59 岁的 ${(row[K16] / row[K30]).toFixed(1)} 倍</span>` +
          yoyLine
        )
      },
    },
    xAxis: {
      type: 'category',
      data: months,
      boundaryGap: true,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: {
        color: EMPLOYMENT_COLORS.axis,
        fontSize: 10,
        // 只在起点、每年 12 月、终点出标签，移动端不挤
        interval: index => index === 0 || index === months.length - 1 || months[index].endsWith('-12'),
      },
    },
    yAxis: {
      type: 'value',
      name: '%',
      nameTextStyle: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 6] },
      min: 0,
      max: 22,
      interval: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: EMPLOYMENT_COLORS.axis, fontSize: 10, formatter: '{value}%' },
    },
    series: [
      {
        name: '16–24 岁（不含在校生）',
        type: 'line',
        data: vals16,
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: true,
        connectNulls: false,
        lineStyle: { width: 2.6, color: EMPLOYMENT_COLORS.youth1624 },
        itemStyle: { color: EMPLOYMENT_COLORS.youth1624 },
        z: 3,
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#f59e0b', type: 'dashed', width: 1.6 },
          // 竖排标签会压住起点，文字说明放在图上方（页面）+ 左上角起点标注 + 金色虚线
          label: { show: false },
          data: [{ xAxis: first.month }],
        },
        markPoint: {
          symbol: 'circle',
          symbolSize: 7,
          data: [
            {
              // 放在左侧空白区（约 20.6%），避免底部「12%」刻度与起点重叠；文字短于「2023-12 起新口径」，窄屏不与「最高」标签相撞
              name: '新口径起点',
              coord: [first.month, 20.6],
              symbolSize: 1,
              // 注意：itemStyle 不能再叠 opacity:0，canvas 下会把标签一起隐藏
              itemStyle: { color: 'transparent' },
              label: { ...pointLabel('right', '#b45309'), distance: 4, backgroundColor: 'rgba(255,251,235,0.92)' },
            },
            {
              name: `最高 ${pct(maxVal)}%`,
              coord: [maxRow.month, maxVal],
              label: pointLabel('top', '#b91c1c'),
            },
            {
              name: `${last.month} ${pct(last[K16])}%`,
              coord: [last.month, last[K16]],
              label: pointLabel('top', '#b91c1c'),
            },
          ],
        },
      },
      {
        name: '25–29 岁（不含在校生）',
        type: 'line',
        data: data.map(r => r[K25]),
        symbol: 'circle',
        symbolSize: 4,
        showSymbol: true,
        lineStyle: { width: 2.2, color: EMPLOYMENT_COLORS.youth2529 },
        itemStyle: { color: EMPLOYMENT_COLORS.youth2529 },
        z: 2,
      },
      {
        name: '30–59 岁（参照）',
        type: 'line',
        data: data.map(r => r[K30]),
        symbol: 'none',
        showSymbol: false,
        lineStyle: { width: 1.4, color: EMPLOYMENT_COLORS.youth3059, type: 'dashed' },
        itemStyle: { color: EMPLOYMENT_COLORS.youth3059 },
        z: 1,
      },
    ],
  }
}
