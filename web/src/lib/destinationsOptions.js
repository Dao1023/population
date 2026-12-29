/**
 * /destinations 页面的 ECharts option 纯函数。
 * 组件只负责渲染；数值、口径提示、配色都在这里，方便以后静态导出复用。
 */

export const DESTINATIONS_COLORS = {
  unit: '#2563eb',
  study: '#7c3aed',
  flexible: '#f59e0b',
  unplaced: '#cbd5e1',
  undergrad: '#2563eb',
  vocational: '#f97316',
  exam: '#93c5fd',
  examDeep: '#2563eb',
  admission: '#f59e0b',
  abroad: '#0ea5e9',
  returned: '#7c3aed',
  qualified: '#2563eb',
  actual: '#94a3b8',
  nonPrivate: '#2563eb',
  privateWage: '#f59e0b',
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
const SPLIT_LINE = { lineStyle: { color: DESTINATIONS_COLORS.grid, type: 'dashed' } }

function wan(value, digits = 1) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}
function pct(value, digits = 1) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}
function dot(color) {
  return `<span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${color};margin-right:5px"></span>`
}

/* ------------------------------------------------------------ 2025 届毕业去向分流（100% 水平堆叠条） */
export const SURVEY_SEGMENTS = [
  { key: 'unit_employment_pct', name: '单位就业', color: DESTINATIONS_COLORS.unit, labelColor: '#ffffff' },
  { key: 'further_study_pct', name: '继续深造', color: DESTINATIONS_COLORS.study, labelColor: '#ffffff' },
  { key: 'flexible_employment_pct', name: '灵活就业', color: DESTINATIONS_COLORS.flexible, labelColor: '#ffffff' },
  { key: 'unplaced_pct', name: '未落实', color: DESTINATIONS_COLORS.unplaced, labelColor: '#334155' },
]

export function buildSurveySplitOption(rows = []) {
  const row = rows[0]
  if (!row) return {}
  return {
    animationDuration: 500,
    grid: { left: 8, right: 8, top: 32, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 14,
      textStyle: { color: '#475569', fontSize: 11 },
      data: SURVEY_SEGMENTS.map(s => s.name),
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'item',
      formatter(params) {
        const seg = SURVEY_SEGMENTS.find(s => s.name === params.seriesName)
        if (!seg) return ''
        return (
          `<div style="font-weight:600;margin-bottom:3px">${row.year} 届 · ${seg.name}</div>` +
          `<b>${pct(row[seg.key])}%</b> <span style="color:#64748b">（样本 ${row.sample_size.toLocaleString('en-US')} 份）</span>`
        )
      },
    },
    xAxis: {
      type: 'value',
      max: 100,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { color: DESTINATIONS_COLORS.axis, fontSize: 10, formatter: '{value}%' },
    },
    yAxis: {
      type: 'category',
      data: [`${row.year} 届`],
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#334155', fontSize: 12, fontWeight: 600 },
    },
    series: SURVEY_SEGMENTS.map(seg => ({
      name: seg.name,
      type: 'bar',
      stack: 'destination',
      barWidth: 46,
      data: [row[seg.key]],
      itemStyle: { color: seg.color },
      label: {
        show: true,
        position: 'inside',
        color: seg.labelColor,
        fontSize: seg.key === 'flexible_employment_pct' ? 9.5 : 10.5,
        fontWeight: 600,
        formatter: p => `${Number(p.value).toFixed(1)}%`,
      },
      emphasis: { focus: 'series' },
    })),
  }
}

/* ------------------------------------------------------------ 考研：报名人数 vs 硕士招生 */
export function buildPostgradOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.year - b.year)
  const years = data.map(r => String(r.year))
  return {
    animationDuration: 500,
    grid: { left: 8, right: 14, top: 46, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
      textStyle: { color: '#475569', fontSize: 11 },
      data: ['考研报名人数', '硕士招生'],
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(148,163,184,0.12)' } },
      formatter(params) {
        const row = data.find(r => String(r.year) === params[0]?.axisValue)
        if (!row) return ''
        const admit =
          row.master_admissions_wan == null
            ? '<span style="color:#94a3b8">未发布（待 2026 年统计公报）</span>'
            : `<b>${wan(row.master_admissions_wan, 2)}</b> 万`
        return (
          `<div style="font-weight:600;margin-bottom:4px">${row.year} 年考研</div>` +
          `${dot(DESTINATIONS_COLORS.exam)}考研报名人数 <b>${wan(row.exam_registrants_wan, 0)}</b> 万<br/>` +
          `${dot(DESTINATIONS_COLORS.admission)}硕士招生 ${admit}<br/>` +
          `<div style="margin-top:3px;color:#94a3b8;font-size:10.5px">报名含往届生、二战；招生含推免、非全日制，两者不可直接相除称「上岸率」</div>`
        )
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: { color: '#475569', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      name: '万人',
      nameTextStyle: { color: DESTINATIONS_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 4] },
      min: 0,
      max: 500,
      interval: 100,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: DESTINATIONS_COLORS.axis, fontSize: 10 },
    },
    series: [
      {
        name: '考研报名人数',
        type: 'bar',
        data: data.map(r => r.exam_registrants_wan),
        barMaxWidth: 22,
        itemStyle: { color: DESTINATIONS_COLORS.exam, borderRadius: [3, 3, 0, 0] },
        label: {
          show: true,
          position: 'top',
          distance: 3,
          color: '#1d4ed8',
          fontSize: 10,
          fontWeight: 600,
          formatter: p => String(p.value),
        },
      },
      {
        name: '硕士招生',
        type: 'line',
        data: data.map(r => r.master_admissions_wan),
        symbol: 'circle',
        symbolSize: 5,
        connectNulls: false,
        lineStyle: { width: 2.2, color: DESTINATIONS_COLORS.admission },
        itemStyle: { color: DESTINATIONS_COLORS.admission },
        label: {
          show: true,
          position: 'top',
          distance: 4,
          color: '#b45309',
          fontSize: 9.5,
          fontWeight: 600,
          backgroundColor: 'rgba(255,255,255,0.9)',
          padding: [1, 3],
          borderRadius: 3,
          formatter: p => (Number.isFinite(p.value) ? Number(p.value).toFixed(1) : ''),
        },
      },
    ],
  }
}

/* ------------------------------------------------------------ 出国留学 / 留学回国 */
export function buildStudyAbroadOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.year - b.year)
  const years = data.map(r => String(r.year))
  return {
    animationDuration: 500,
    grid: { left: 8, right: 16, top: 44, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
      textStyle: { color: '#475569', fontSize: 11 },
      data: ['留学回国人数', '出国留学人数'],
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(148,163,184,0.12)' } },
      formatter(params) {
        const row = data.find(r => String(r.year) === params[0]?.axisValue)
        if (!row) return ''
        const abroad =
          row.students_abroad_wan == null
            ? '<span style="color:#94a3b8">未找到同口径官方发布</span>'
            : `<b>${wan(row.students_abroad_wan, 2)}</b> 万`
        return (
          `<div style="font-weight:600;margin-bottom:4px">${row.year} 年度</div>` +
          `${dot(DESTINATIONS_COLORS.returned)}留学回国 <b>${wan(row.returned_wan, 2)}</b> 万<br/>` +
          `${dot(DESTINATIONS_COLORS.abroad)}出国留学 ${abroad}<br/>` +
          `<div style="margin-top:3px;color:#94a3b8;font-size:10.5px">两者是流量，不是同一批人；回国含往年出国者</div>`
        )
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: { color: '#475569', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      name: '万人',
      nameTextStyle: { color: DESTINATIONS_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 4] },
      min: 0,
      max: 70,
      interval: 14,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: DESTINATIONS_COLORS.axis, fontSize: 10 },
    },
    series: [
      {
        name: '留学回国人数',
        type: 'bar',
        data: data.map(r => r.returned_wan),
        barMaxWidth: 30,
        itemStyle: { color: DESTINATIONS_COLORS.returned, borderRadius: [3, 3, 0, 0] },
        label: {
          show: true,
          position: 'insideTop',
          distance: 5,
          color: '#ffffff',
          fontSize: 10,
          fontWeight: 600,
          formatter: p => Number(p.value).toFixed(1),
        },
      },
      {
        name: '出国留学人数',
        type: 'line',
        data: data.map(r => r.students_abroad_wan),
        symbol: 'diamond',
        symbolSize: 9,
        connectNulls: false,
        lineStyle: { width: 1.6, color: DESTINATIONS_COLORS.abroad, type: 'dashed' },
        itemStyle: { color: DESTINATIONS_COLORS.abroad },
        label: {
          show: true,
          position: 'top',
          distance: 5,
          color: '#0369a1',
          fontSize: 10,
          fontWeight: 600,
          formatter: p => (Number.isFinite(p.value) ? Number(p.value).toFixed(1) : ''),
        },
      },
    ],
  }
}

/* ------------------------------------------------------------ 国考：过审人数 vs 实际参考 */
export function buildCivilServiceOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.exam_year - b.exam_year)
  const years = data.map(r => String(r.exam_year))
  return {
    animationDuration: 500,
    grid: { left: 8, right: 14, top: 46, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
      textStyle: { color: '#475569', fontSize: 11 },
      data: ['通过资格审查', '实际参加笔试'],
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(148,163,184,0.12)' } },
      formatter(params) {
        const row = data.find(r => String(r.exam_year) === params[0]?.axisValue)
        if (!row) return ''
        const qp = row.qualified_wan / row.plan_wan
        const ap = row.actual_examinees_wan / row.plan_wan
        return (
          `<div style="font-weight:600;margin-bottom:4px">${row.exam_year} 年度国考</div>` +
          `${dot(DESTINATIONS_COLORS.qualified)}过审 <b>${wan(row.qualified_wan, 2)}</b> 万（过审:计划 ≈ ${qp.toFixed(0)}:1）<br/>` +
          `${dot(DESTINATIONS_COLORS.actual)}实际参考 <b>${wan(row.actual_examinees_wan, 1)}</b> 万（参考:计划 ≈ ${ap.toFixed(0)}:1）<br/>` +
          `计划招录 <b>${wan(row.plan_wan, 2)}</b> 万` +
          (row.fresh_grad_plan_wan ? `<br/>其中面向应届高校毕业生约 <b>${wan(row.fresh_grad_plan_wan, 1)}</b> 万计划` : '') +
          `<div style="margin-top:3px;color:#94a3b8;font-size:10.5px">过审含往届生、在职人员，不是应届毕业生子集</div>`
        )
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: { color: '#475569', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      name: '万人',
      nameTextStyle: { color: DESTINATIONS_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 4] },
      min: 0,
      max: 420,
      interval: 70,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: DESTINATIONS_COLORS.axis, fontSize: 10 },
    },
    series: [
      {
        name: '通过资格审查',
        type: 'bar',
        data: data.map(r => r.qualified_wan),
        barMaxWidth: 18,
        itemStyle: { color: DESTINATIONS_COLORS.qualified, borderRadius: [3, 3, 0, 0] },
        label: {
          show: true,
          position: 'top',
          distance: 3,
          color: '#1d4ed8',
          fontSize: 9.5,
          fontWeight: 600,
          formatter: p => Number(p.value).toFixed(0),
        },
      },
      {
        name: '实际参加笔试',
        type: 'bar',
        data: data.map(r => r.actual_examinees_wan),
        barMaxWidth: 18,
        itemStyle: { color: DESTINATIONS_COLORS.actual, borderRadius: [3, 3, 0, 0] },
        label: {
          show: true,
          position: 'top',
          distance: 3,
          color: '#64748b',
          fontSize: 9.5,
          fontWeight: 600,
          formatter: p => Number(p.value).toFixed(0),
        },
      },
    ],
  }
}

/* ------------------------------------------------------------ 麦可思：毕业半年后月收入（2021–2025 届） */
export function buildSalaryOption(rows = []) {
  if (!rows.length) return {}
  const data = [...rows].sort((a, b) => a.cohort_year - b.cohort_year)
  const years = data.map(r => `${r.cohort_year} 届`)
  return {
    animationDuration: 500,
    grid: { left: 8, right: 14, top: 46, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
      textStyle: { color: '#475569', fontSize: 11 },
      data: ['本科', '高职'],
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(148,163,184,0.12)' } },
      formatter(params) {
        const row = data.find(r => `${r.cohort_year} 届` === params[0]?.axisValue)
        if (!row) return ''
        const prev = data.find(r => r.cohort_year === row.cohort_year - 1)
        const yoy = (cur, old) =>
          old ? `<span style="color:#64748b">（较上一届 ${cur > old ? '+' : ''}${(((cur / old) - 1) * 100).toFixed(1)}%）</span>` : ''
        return (
          `<div style="font-weight:600;margin-bottom:4px">${row.cohort_year} 届 · 毕业半年后月收入</div>` +
          `${dot(DESTINATIONS_COLORS.undergrad)}本科 <b>${row.undergraduate_monthly_yuan}</b> 元${yoy(row.undergraduate_monthly_yuan, prev?.undergraduate_monthly_yuan)}<br/>` +
          `${dot(DESTINATIONS_COLORS.vocational)}高职 <b>${row.vocational_monthly_yuan}</b> 元${yoy(row.vocational_monthly_yuan, prev?.vocational_monthly_yuan)}<br/>` +
          `<div style="margin-top:3px;color:#94a3b8;font-size:10.5px">麦可思抽样跟踪评价 · 现金月收入 · 非全量统计</div>`
        )
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      axisLine: AXIS_LINE,
      axisTick: { show: false },
      axisLabel: { color: '#475569', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      name: '元/月',
      nameTextStyle: { color: DESTINATIONS_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 4] },
      min: 0,
      max: 8000,
      interval: 2000,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: { color: DESTINATIONS_COLORS.axis, fontSize: 10 },
    },
    series: [
      {
        name: '本科',
        type: 'bar',
        data: data.map(r => r.undergraduate_monthly_yuan),
        barMaxWidth: 20,
        itemStyle: { color: DESTINATIONS_COLORS.undergrad, borderRadius: [3, 3, 0, 0] },
        label: {
          show: true,
          position: 'top',
          distance: 3,
          color: '#1d4ed8',
          fontSize: 9.5,
          fontWeight: 600,
          formatter: p => String(p.value),
        },
      },
      {
        name: '高职',
        type: 'bar',
        data: data.map(r => r.vocational_monthly_yuan),
        barMaxWidth: 20,
        itemStyle: { color: DESTINATIONS_COLORS.vocational, borderRadius: [3, 3, 0, 0] },
        label: {
          show: true,
          position: 'top',
          distance: 3,
          color: '#c2410c',
          fontSize: 9.5,
          fontWeight: 600,
          formatter: p => String(p.value),
        },
      },
    ],
  }
}

/* ------------------------------------------------------------ 统计局 2025 分行业年平均工资（横向条形） */
const WAGE_SHORT = {
  '信息传输软件和信息技术服务业': '信息传输/软件',
  '金融业': '金融',
  '科学研究和技术服务业': '科学研究',
  '电力热力燃气及水生产和供应业': '电力/热力',
  '卫生和社会工作': '卫生和社会工作',
  '采矿业': '采矿',
  '批发和零售业': '批发零售',
  '交通运输仓储和邮政业': '交通运输',
  '教育': '教育',
  '制造业': '制造',
  '建筑业': '建筑',
  '农林牧渔业': '农林牧渔',
  '居民服务修理和其他服务业': '居民服务',
  '住宿和餐饮业': '住宿餐饮',
}

/** 取非私营工资最高的若干行业（不含「合计」），按非私营降序 */
export function selectWageIndustries(rows = [], limit = 14) {
  return rows
    .filter(r => r.industry !== '合计' && Number.isFinite(r.non_private_yuan))
    .sort((a, b) => b.non_private_yuan - a.non_private_yuan)
    .slice(0, limit)
}

export function buildIndustryWageOption(rows = []) {
  const selected = selectWageIndustries(rows)
  if (!selected.length) return {}
  const ordered = [...selected].reverse() // ECharts 横向条形自下而上绘制，反转后最高值在顶部
  const names = ordered.map(r => WAGE_SHORT[r.industry] || r.industry)
  return {
    animationDuration: 500,
    grid: { left: 8, right: 56, top: 40, bottom: 4, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
      textStyle: { color: '#475569', fontSize: 11 },
      data: ['城镇非私营单位', '城镇私营单位'],
    },
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(148,163,184,0.12)' } },
      formatter(params) {
        const idx = params[0]?.dataIndex
        const row = ordered[idx]
        if (!row) return ''
        const privateText = Number.isFinite(row.private_yuan)
          ? `<b>${row.private_yuan.toLocaleString('en-US')}</b> 元`
          : '<span style="color:#94a3b8">私营表未列</span>'
        return (
          `<div style="font-weight:600;margin-bottom:4px">${row.industry}</div>` +
          `${dot(DESTINATIONS_COLORS.nonPrivate)}城镇非私营单位 <b>${row.non_private_yuan.toLocaleString('en-US')}</b> 元/年<br/>` +
          `${dot(DESTINATIONS_COLORS.privateWage)}城镇私营单位 ${privateText}/年` +
          `<div style="margin-top:3px;color:#94a3b8;font-size:10.5px">全部劳动报酬；不含个体工商户与自由职业者；不可与麦可思月收入相减</div>`
        )
      },
    },
    xAxis: {
      type: 'value',
      name: '元/年',
      nameTextStyle: { color: DESTINATIONS_COLORS.axis, fontSize: 10, padding: [0, 0, 0, 4] },
      min: 0,
      max: 260000,
      interval: 65000,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: SPLIT_LINE,
      axisLabel: {
        color: DESTINATIONS_COLORS.axis,
        fontSize: 10,
        formatter: v => `${v / 10000}万`,
      },
    },
    yAxis: {
      type: 'category',
      data: names,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#475569', fontSize: 11 },
    },
    series: [
      {
        name: '城镇非私营单位',
        type: 'bar',
        data: ordered.map(r => r.non_private_yuan),
        barMaxWidth: 12,
        itemStyle: { color: DESTINATIONS_COLORS.nonPrivate, borderRadius: [0, 3, 3, 0] },
        label: {
          show: true,
          position: 'right',
          distance: 3,
          color: '#1d4ed8',
          fontSize: 9,
          formatter: p => Number(p.value).toLocaleString('en-US'),
        },
      },
      {
        name: '城镇私营单位',
        type: 'bar',
        data: ordered.map(r => (Number.isFinite(r.private_yuan) ? r.private_yuan : null)),
        barMaxWidth: 12,
        itemStyle: { color: DESTINATIONS_COLORS.privateWage, borderRadius: [0, 3, 3, 0] },
        label: {
          show: true,
          position: 'right',
          distance: 3,
          color: '#b45309',
          fontSize: 9,
          formatter: p => (Number.isFinite(p.value) ? Number(p.value).toLocaleString('en-US') : ''),
        },
      },
    ],
  }
}
