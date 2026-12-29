/**
 * 生成就业专题的 CSV + employment_meta.json（数据来自官方公报/年鉴手工摘录，见各 *.source.md）。
 * 用法：node scripts/build_employment_data.mjs
 */
import { writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dataDir = resolve(__dirname, '..', 'data')

// 全国普通高等学校毕业生：普通、职业本专科 + 研究生（万人）
// 2000–2020、2024–2025 取自教育部《全国教育事业发展统计公报》原文；2021–2023 的普通、职业本专科普高采用《中国统计年鉴 2025》表 21-8。
const grads = {
  2000: [5.88, 94.98, 12.5],
  2001: [6.78, 103.63, 13.3],
  2002: [8.08, 133.73, 15.0],
  2003: [11.11, 187.75, 17.0],
  2004: [15.08, 239.12, 19.0],
  2005: [18.97, 306.8, 21.0],
  2006: [25.59, 377.47, 22.0],
  2007: [31.18, 447.79, 23.0],
  2008: [34.48, 511.95, 23.3],
  2009: [37.13, 531.1, 24.2],
  2010: [38.36, 575.42, 26.5],
  2011: [43.0, 608.16, 26.9],
  2012: [48.65, 624.73, 30.0],
  2013: [51.36, 638.72, 34.5],
  2014: [53.59, 659.37, 37.5],
  2015: [55.15, 680.89, 40.0],
  2016: [56.39, 704.18, 42.7],
  2017: [57.8, 735.83, 45.7],
  2018: [60.44, 753.31, 48.1],
  2019: [63.97, 758.53, 51.6],
  2020: [72.86, 797.2, 54.4],
  2021: [77.28, 826.5, 57.8],
  2022: [86.22, 967.3, 59.6],
  2023: [101.48, 1047.0, 60.2],
  2024: [108.36, 1059.38, 60.8],
  2025: [116.65, 1105.1, 61.3],
}

const graduatesLines = ['year,graduates_wan,undergrad_graduates_wan,postgraduate_graduates_wan,gross_enrollment_rate_pct']
for (let y = 2000; y <= 2025; y++) {
  const [post, under, rate] = grads[y]
  const total = Math.round((post + under) * 100) / 100
  graduatesLines.push(`${y},${total.toFixed(2)},${under.toFixed(2)},${post.toFixed(2)},${rate}`)
}

// 《中国统计年鉴 2025》表 4-2 按三次产业分就业人员数（年底数，万人，构成 %）
const industryRaw = `2000 72085 36043 16219 19823 50.0 22.5 27.5
2001 72797 36399 16234 20165 50.0 22.3 27.7
2002 73280 36640 15682 20958 50.0 21.4 28.6
2003 73736 36204 15927 21605 49.1 21.6 29.3
2004 74264 34830 16709 22725 46.9 22.5 30.6
2005 74647 33442 17766 23439 44.8 23.8 31.4
2006 74978 31941 18894 24143 42.6 25.2 32.2
2007 75321 30731 20186 24404 40.8 26.8 32.4
2008 75564 29923 20553 25087 39.6 27.2 33.2
2009 75828 28890 21080 25857 38.1 27.8 34.1
2010 76105 27931 21842 26332 36.7 28.7 34.6
2011 76196 26472 22539 27185 34.7 29.6 35.7
2012 76254 25535 23226 27493 33.5 30.4 36.1
2013 76301 23838 23142 29321 31.3 30.3 38.4
2014 76349 22372 23057 30920 29.3 30.2 40.5
2015 76320 21418 22644 32258 28.0 29.7 42.3
2016 76245 20908 22295 33042 27.4 29.3 43.3
2017 76058 20295 21762 34001 26.7 28.6 44.7
2018 75782 19515 21356 34911 25.7 28.2 46.1
2019 75447 18652 21234 35561 24.7 28.2 47.1
2020 75064 17715 21543 35806 23.6 28.7 47.7
2021 74652 17072 21712 35868 22.9 29.1 48.0
2022 73351 17663 21105 34583 24.1 28.8 47.1
2023 74041 16882 21520 35639 22.8 29.1 48.1
2024 73439 16298 21275 35866 22.2 29.0 48.8`

const industryLines = [
  'year,employment_wan,primary_wan,secondary_wan,tertiary_wan,primary_pct,secondary_pct,tertiary_pct',
]
for (const line of industryRaw.trim().split('\n')) {
  const [year, total, p1, p2, p3, s1, s2, s3] = line.trim().split(/\s+/)
  const sum = Number(p1) + Number(p2) + Number(p3)
  if (Math.abs(sum - Number(total)) > 1) throw new Error(`industry sum ${year}: ${sum} vs ${total}`)
  industryLines.push(`${year},${total},${p1},${p2},${p3},${s1},${s2},${s3}`)
}

// 全国城镇调查失业率：2019–2024 年均为 1–12 月均值，2018 年只有 12 月值（年鉴脚注：2018 年为 12 月份数据）。
// 2025 年全年平均 5.2%、年末 5.1% 来自《2025 年国民经济和社会发展统计公报》。
const unemployment = [
  [2018, '', 4.9],
  [2019, 5.2, 5.2],
  [2020, 5.6, 5.2],
  [2021, 5.1, 5.1],
  [2022, 5.6, 5.5],
  [2023, 5.2, 5.1],
  [2024, 5.1, 5.1],
  [2025, 5.2, 5.1],
]
const unemploymentLines = ['year,unemployment_annual_avg_pct,unemployment_dec_pct']
for (const [year, avg, dec] of unemployment) unemploymentLines.push(`${year},${avg},${dec}`)

// ---------------------------------------------------------------- 毕业生供给 vs 就业吸纳（2021–2025）
// 城镇新增就业（人社部口径：报告期内城镇累计新就业人员数 − 自然减员人数）及分项「失业人员再就业」「就业困难人员就业」，
// 来源：《2025 年度人力资源和社会保障事业发展统计公报》图 1-2 / 图 1-3（2021–2025）；2024 年公报同表一致。
// 2020 年仅作为「城镇就业人员净增」的基期，不单独出图。单位：万人。
const newJobs = {
  2020: { total: 1186, reemployment: 511, difficult: 167 },
  2021: { total: 1269, reemployment: 545, difficult: 183 },
  2022: { total: 1206, reemployment: 517, difficult: 177 },
  2023: { total: 1244, reemployment: 514, difficult: 172 },
  2024: { total: 1256, reemployment: 515, difficult: 163 },
  2025: { total: 1267, reemployment: 532, difficult: 157 },
}

// 城镇就业人员年末数（万人）。2020 取自人社部《2020 年度公报》引国家统计局数；2021 取自《2021 年度公报》；
// 2022–2025 取自各年《国民经济和社会发展统计公报》原文（2022 年 45931 为公报数，较 2021 年减少 842 万，官方序列如此）。
const urbanEmployment = {
  2020: 46271,
  2021: 46773,
  2022: 45931,
  2023: 47032,
  2024: 47345,
  2025: 47535,
}

const SUPPLY_DEMAND_START = 2021
const SUPPLY_DEMAND_END = 2025
const supplyDemandLines = [
  'year,graduates_wan,urban_new_jobs_wan,urban_reemployment_wan,urban_difficult_jobs_wan,urban_employment_wan,urban_employment_prev_wan,urban_employment_net_wan,graduates_to_new_jobs_pct,graduates_to_net_multiple',
]
for (let y = SUPPLY_DEMAND_START; y <= SUPPLY_DEMAND_END; y++) {
  const [post, under] = grads[y] || []
  const jobs = newJobs[y]
  const cur = urbanEmployment[y]
  const prev = urbanEmployment[y - 1]
  if (!Number.isFinite(post) || !Number.isFinite(under)) throw new Error(`supply_demand missing graduates ${y}`)
  if (!jobs || !Number.isFinite(cur) || !Number.isFinite(prev)) throw new Error(`supply_demand missing input ${y}`)
  const graduatesWan = Math.round((post + under) * 100) / 100
  const net = cur - prev
  // 比值只作量级对照：毕业生 ÷ 城镇新增就业（%）；净增 ≤ 0 的年份不计算倍数（留空）
  const ratio = Math.round((graduatesWan / jobs.total) * 100 * 100) / 100
  const multiple = net > 0 ? (Math.round((graduatesWan / net) * 100) / 100).toFixed(2) : ''
  supplyDemandLines.push(
    [
      y,
      graduatesWan.toFixed(2),
      jobs.total,
      jobs.reemployment,
      jobs.difficult,
      cur,
      prev,
      net,
      ratio.toFixed(2),
      multiple,
    ].join(','),
  )
}

// ---------------------------------------------------------------- 青年失业率（新口径，2023-12 起）
// 全国城镇不包含在校生的 16–24 岁 / 25–29 岁 / 30–59 岁劳动力调查失业率（%，月度，未季调）。
// 来源：国家统计局月度分年龄组失业率发布（国家数据月度库 https://data.stats.gov.cn/easyquery.htm?cn=A01 ），逐月硬编码，不插值。
// 2023-12 为首个新口径月份；2026-11 为截至 2026-12-29 可得的最新月份（2026-12 数据尚未发布）。
const youthUnemployment = [
  ['2023-12', 14.9, 6.1, 3.9],
  ['2024-01', 14.6, 6.2, 4.1],
  ['2024-02', 15.3, 6.4, 4.2],
  ['2024-03', 15.3, 7.2, 4.1],
  ['2024-04', 14.7, 7.1, 4.0],
  ['2024-05', 14.2, 6.6, 4.0],
  ['2024-06', 13.2, 6.4, 4.0],
  ['2024-07', 17.1, 6.5, 3.9],
  ['2024-08', 18.8, 6.9, 3.9],
  ['2024-09', 17.6, 6.7, 3.9],
  ['2024-10', 17.1, 6.8, 3.8],
  ['2024-11', 16.1, 6.7, 3.8],
  ['2024-12', 15.7, 6.6, 3.9],
  ['2025-01', 16.1, 6.9, 4.0],
  ['2025-02', 16.9, 7.3, 4.3],
  ['2025-03', 16.5, 7.2, 4.1],
  ['2025-04', 15.8, 7.1, 4.0],
  ['2025-05', 14.9, 7.0, 3.9],
  ['2025-06', 14.5, 6.7, 4.0],
  ['2025-07', 17.8, 6.9, 3.9],
  ['2025-08', 18.9, 7.2, 3.9],
  ['2025-09', 17.7, 7.2, 3.9],
  ['2025-10', 17.3, 7.2, 3.8],
  ['2025-11', 16.9, 7.2, 3.8],
  ['2025-12', 16.5, 6.9, 3.9],
  ['2026-01', 16.3, 6.8, 4.0],
  ['2026-02', 16.1, 7.2, 4.2],
  ['2026-03', 16.9, 7.7, 4.3],
  ['2026-04', 16.3, 7.4, 4.2],
  ['2026-05', 15.6, 7.2, 4.1],
  ['2026-06', 14.9, 7.1, 4.0],
  ['2026-07', 17.9, 7.2, 3.9],
  ['2026-08', 18.9, 7.5, 3.9],
  ['2026-09', 18.0, 7.4, 3.9],
  ['2026-10', 17.2, 7.3, 3.9],
  ['2026-11', 16.7, 7.4, 3.9],
]
const youthLines = ['month,youth_16_24_unemployment_pct,youth_25_29_unemployment_pct,youth_30_59_unemployment_pct']
let prevMonth = null
for (const [month, y1624, y2529, y3059] of youthUnemployment) {
  const [y, m] = month.split('-').map(Number)
  if (prevMonth) {
    const [py, pm] = prevMonth
    const expected = pm === 12 ? [py + 1, 1] : [py, pm + 1]
    if (y !== expected[0] || m !== expected[1]) {
      throw new Error(`youth_unemployment 月份不连续：${prevMonth.join('-')} → ${month}`)
    }
  }
  prevMonth = [y, m]
  if (![y1624, y2529, y3059].every(v => Number.isFinite(v) && v > 0 && v < 30)) {
    throw new Error(`youth_unemployment 数值越界：${month}`)
  }
  youthLines.push(`${month},${y1624.toFixed(1)},${y2529.toFixed(1)},${y3059.toFixed(1)}`)
}

writeFileSync(join(dataDir, 'employment_graduates.csv'), graduatesLines.join('\n') + '\n')
writeFileSync(join(dataDir, 'employment_industry.csv'), industryLines.join('\n') + '\n')
writeFileSync(join(dataDir, 'employment_unemployment.csv'), unemploymentLines.join('\n') + '\n')
writeFileSync(join(dataDir, 'employment_supply_demand.csv'), supplyDemandLines.join('\n') + '\n')
writeFileSync(join(dataDir, 'employment_youth_unemployment.csv'), youthLines.join('\n') + '\n')

const meta = {
  title: '中国就业与高等教育数据',
  source:
    '教育部《全国教育事业发展统计公报》（2000–2025）；国家统计局《中国统计年鉴 2025》；国家统计局《中华人民共和国 2025 年国民经济和社会发展统计公报》及各年统计公报；人力资源和社会保障部《2025 年度人力资源和社会保障事业发展统计公报》；国家统计局月度分年龄组失业率（2023-12 起，2026-11 止）',
  generated_by: 'scripts/build_employment_data.mjs',
  generated_at: '2026-12-29',
  cutoff: {
    graduates: '2025 年',
    gross_enrollment_rate: '2025 年',
    graduates_forecast: '2026–2045 年（情景推演，系数冻结在 2025 年）',
    employment_industry: '2024 年',
    unemployment: '2025 年',
    supply_demand: '2025 年（2021–2025）',
    youth_unemployment: '2026-11（月度，2023-12 起）',
  },
  // 2025 统计公报只给总量、没有分产业；单独放 KPI，避免与 industry 表混用
  kpi_2025: {
    employment_wan: 72504,
    urban_employment_wan: 47535,
    urban_employment_share_pct: 65.6,
    urban_new_jobs_wan: 1267,
    urban_employment_net_wan: 190,
  },
  units: {
    graduates_wan: '万人',
    undergrad_graduates_wan: '万人',
    postgraduate_graduates_wan: '万人',
    gross_enrollment_rate_pct: '%',
    employment_wan: '万人',
    primary_wan: '万人',
    secondary_wan: '万人',
    tertiary_wan: '万人',
    primary_pct: '%',
    secondary_pct: '%',
    tertiary_pct: '%',
    unemployment_annual_avg_pct: '%',
    unemployment_dec_pct: '%',
    urban_new_jobs_wan: '万人',
    urban_reemployment_wan: '万人',
    urban_difficult_jobs_wan: '万人',
    urban_employment_wan: '万人',
    urban_employment_prev_wan: '万人',
    urban_employment_net_wan: '万人',
    graduates_to_new_jobs_pct: '%',
    graduates_to_net_multiple: '倍',
    youth_16_24_unemployment_pct: '%',
    youth_25_29_unemployment_pct: '%',
    youth_30_59_unemployment_pct: '%',
  },
  definitions: {
    graduates_wan:
      '全国普通高等学校毕业生人数 = 普通、职业本专科毕业生 + 研究生毕业生（博士 + 硕士）。不含成人本专科、网络本专科。',
    undergrad_graduates_wan:
      '普通、职业本专科毕业生（含普通本科、职业本科、高职（专科）），即历年《全国教育事业发展统计公报》口径。',
    postgraduate_graduates_wan: '研究生毕业生（博士 + 硕士）。',
    gross_enrollment_rate_pct: '高等教育毛入学率 = 高等教育在学人数 ÷ 适龄人口 × 100%。',
    employment_wan: '全国就业人员，年末数。',
    primary_pct: '第一产业就业人员占全国就业人员比重；第二、三产业同。',
    unemployment_annual_avg_pct: '全国城镇调查失业率 1–12 月平均值（调查失业率，不是城镇登记失业率）。',
    unemployment_dec_pct: '全国城镇调查失业率 12 月值（2018 年为 12 月份数据）。',
    urban_new_jobs_wan:
      '城镇新增就业人数 = 报告期内城镇累计新就业人员数 − 自然减员人数（人社部口径）。含城镇失业人员再就业、就业困难人员就业等，属于毛流量，不是城镇就业人员的净增量。',
    urban_reemployment_wan: '城镇失业人员再就业人数（人社部口径，公共就业服务机构登记）。',
    urban_difficult_jobs_wan:
      '就业困难人员就业人数（大龄、身有残疾、享受最低生活保障、连续失业一年以上等人员）。',
    urban_employment_wan: '城镇就业人员，年末数（国家统计局）。',
    urban_employment_net_wan:
      '城镇就业人员净增 = 当年末 − 上年末（万人）。为净流量，含农民工进城与返乡、退休、退出劳动力市场等全部变动；2021 年以 2020 年末 46271 万为基期。',
    graduates_to_new_jobs_pct:
      '高校毕业生 ÷ 城镇新增就业 × 100%。分子分母统计范围不同（毕业生含升学、出国、灵活就业、返乡等去向；城镇新增就业含失业人员再就业），只用于量级对照，不是「毕业生占岗位的比例」。',
    graduates_to_net_multiple:
      '高校毕业生 ÷ 城镇就业人员净增（倍）。净增 ≤ 0 的年份留空；只用于量级对照，不能读作「挤占」。',
    youth_16_24_unemployment_pct:
      '全国城镇不包含在校生的 16–24 岁劳动力调查失业率（%），月度、未季调；分母为城镇该年龄组劳动力（就业 + 失业），2023-12 起新口径。',
    youth_25_29_unemployment_pct: '全国城镇不包含在校生的 25–29 岁劳动力调查失业率（%），月度、未季调，2023-12 起发布。',
    youth_30_59_unemployment_pct: '全国城镇不包含在校生的 30–59 岁劳动力调查失业率（%），月度、未季调，2023-12 起发布。',
  },
  notes: [
    '「毕业生数」是《全国教育事业发展统计公报》的实测毕业生数；「高校毕业生规模」是教育部/人社部就业工作使用的按届预计数，发布更早、口径不同，两者不能混用。',
    '2000–2024 三次产业就业人员与占比来自《中国统计年鉴 2025》表 4-2（年末数）；原表四舍五入，2001、2008、2009 年三产之和与总计差 1 万人。',
    '2025 年全国就业人员 72504 万人、城镇就业人员 47535 万人（占 65.6%）、城镇新增就业 1267 万人仅见《2025 年国民经济和社会发展统计公报》，无分产业数，未入 industry 表。',
    '城镇调查失业率 2019–2024 年年均为 1–12 月平均；2018 年只有 12 月值，故 unemployment_annual_avg_pct 留空。',
    '青年失业率只用 2023-12 起「不含在校生」新口径（16–24、25–29、30–59 岁），共 36 个月（2023-12 至 2026-11）逐月硬编码、不插值；旧口径（含在校生，2023-06 为 21.3%）自 2023 年 8–11 月暂停发布后不再延续，与新口径不可比，未接入本页。',
    '高等教育毛入学率 2000–2024 来自《中国统计年鉴 2025》表 21-13；2025 来自《2025 年全国教育事业发展统计公报》。',
    '2021–2023 年普通、职业本专科毕业生数在教育部公报原文未单独给出，取自《中国统计年鉴 2025》表 21-8（与其余年份口径一致）。',
    '2026–2045 年毕业生预测见 employment_graduates_forecast.csv：按入学队列 18 岁人口 × 2025 年实测反推的毕业生产出系数推演，非官方预测，详见对应 source.md。',
    '城镇新增就业是毛流量（人社部口径 = 累计新就业人员数 − 自然减员人数，含城镇失业人员再就业 532 万、就业困难人员就业 157 万，2025 年），不是净增岗位；城镇就业人员净增是年末存量之差（净流量，含农民工、退休、退出劳动力市场等全部变动）。两者与高校毕业生统计范围不同，不得相除得出「毕业生挤占多少岗位」，页面比值只作量级对照。',
    '2021–2025 年城镇新增就业 1269、1206、1244、1256、1267 万人；城镇就业人员净增 +502、−842、+1101、+313、+190 万人。2022 年城镇就业人员比上年末减少 842 万、而城镇新增就业仍有 1206 万，是「毛流量 ≠ 净增」最直接的一例。2025 年城镇就业净增 190 万与全国就业人员比上年减少 935 万（73439→72504）分属城镇/全国两个口径，不在同一张图里比较。',
    '青年失业率的分母是城镇 16–24 岁（不含在校生）劳动力（就业 + 失业），不是全部青年人口；2023 年 16–24 岁城镇人口中在校学生约 6200 万（六成多）、非在校生约 3400 万。发布的是未季调原始值，跨月比较应看同月同比。',
  ],
  files: {
    'employment_graduates.csv': 'year,graduates_wan,undergrad_graduates_wan,postgraduate_graduates_wan,gross_enrollment_rate_pct',
    'employment_graduates_forecast.csv':
      'year,graduates_wan,undergrad_graduates_wan,postgraduate_graduates_wan,graduates_low_wan,graduates_high_wan,undergrad_cohort_year,undergrad_cohort18_wan,postgrad_cohort_year,postgrad_cohort18_wan,undergrad_coefficient_pct,postgrad_coefficient_pct',
    'employment_industry.csv':
      'year,employment_wan,primary_wan,secondary_wan,tertiary_wan,primary_pct,secondary_pct,tertiary_pct',
    'employment_unemployment.csv': 'year,unemployment_annual_avg_pct,unemployment_dec_pct',
    'employment_supply_demand.csv':
      'year,graduates_wan,urban_new_jobs_wan,urban_reemployment_wan,urban_difficult_jobs_wan,urban_employment_wan,urban_employment_prev_wan,urban_employment_net_wan,graduates_to_new_jobs_pct,graduates_to_net_multiple',
    'employment_youth_unemployment.csv':
      'month,youth_16_24_unemployment_pct,youth_25_29_unemployment_pct,youth_30_59_unemployment_pct',
  },
}
writeFileSync(join(dataDir, 'employment_meta.json'), JSON.stringify(meta, null, 2) + '\n')

console.log('wrote employment_*.csv + employment_meta.json')
