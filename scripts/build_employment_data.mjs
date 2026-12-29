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

writeFileSync(join(dataDir, 'employment_graduates.csv'), graduatesLines.join('\n') + '\n')
writeFileSync(join(dataDir, 'employment_industry.csv'), industryLines.join('\n') + '\n')
writeFileSync(join(dataDir, 'employment_unemployment.csv'), unemploymentLines.join('\n') + '\n')

const meta = {
  title: '中国就业与高等教育数据',
  source:
    '教育部《全国教育事业发展统计公报》（2000–2025）；国家统计局《中国统计年鉴 2025》；国家统计局《中华人民共和国 2025 年国民经济和社会发展统计公报》',
  generated_by: 'scripts/build_employment_data.mjs',
  generated_at: '2026-12-25',
  cutoff: {
    graduates: '2025 年',
    gross_enrollment_rate: '2025 年',
    graduates_forecast: '2026–2045 年（情景推演，系数冻结在 2025 年）',
    employment_industry: '2024 年',
    unemployment: '2025 年',
  },
  // 2025 统计公报只给总量、没有分产业；单独放 KPI，避免与 industry 表混用
  kpi_2025: {
    employment_wan: 72504,
    urban_employment_wan: 47535,
    urban_employment_share_pct: 65.6,
    urban_new_jobs_wan: 1267,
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
  },
  notes: [
    '「毕业生数」是《全国教育事业发展统计公报》的实测毕业生数；「高校毕业生规模」是教育部/人社部就业工作使用的按届预计数，发布更早、口径不同，两者不能混用。',
    '2000–2024 三次产业就业人员与占比来自《中国统计年鉴 2025》表 4-2（年末数）；原表四舍五入，2001、2008、2009 年三产之和与总计差 1 万人。',
    '2025 年全国就业人员 72504 万人、城镇就业人员 47535 万人（占 65.6%）、城镇新增就业 1267 万人仅见《2025 年国民经济和社会发展统计公报》，无分产业数，未入 industry 表。',
    '城镇调查失业率 2019–2024 年年均为 1–12 月平均；2018 年只有 12 月值，故 unemployment_annual_avg_pct 留空。',
    '未采用 16–24 岁城镇青年失业率：2023 年 6–11 月暂停发布，2023 年 12 月起改为「不含在校生」口径，跨年不连续。',
    '高等教育毛入学率 2000–2024 来自《中国统计年鉴 2025》表 21-13；2025 来自《2025 年全国教育事业发展统计公报》。',
    '2021–2023 年普通、职业本专科毕业生数在教育部公报原文未单独给出，取自《中国统计年鉴 2025》表 21-8（与其余年份口径一致）。',
    '2026–2045 年毕业生预测见 employment_graduates_forecast.csv：按入学队列 18 岁人口 × 2025 年实测反推的毕业生产出系数推演，非官方预测，详见对应 source.md。',
  ],
  files: {
    'employment_graduates.csv': 'year,graduates_wan,undergrad_graduates_wan,postgraduate_graduates_wan,gross_enrollment_rate_pct',
    'employment_graduates_forecast.csv':
      'year,graduates_wan,undergrad_graduates_wan,postgraduate_graduates_wan,graduates_low_wan,graduates_high_wan,undergrad_cohort_year,undergrad_cohort18_wan,postgrad_cohort_year,postgrad_cohort18_wan,undergrad_coefficient_pct,postgrad_coefficient_pct',
    'employment_industry.csv':
      'year,employment_wan,primary_wan,secondary_wan,tertiary_wan,primary_pct,secondary_pct,tertiary_pct',
    'employment_unemployment.csv': 'year,unemployment_annual_avg_pct,unemployment_dec_pct',
  },
}
writeFileSync(join(dataDir, 'employment_meta.json'), JSON.stringify(meta, null, 2) + '\n')

console.log('wrote employment_*.csv + employment_meta.json')
