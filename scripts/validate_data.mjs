/**
 * 数据校验：跑在 csv2json 之后，校验 web/public/data 里的产物。
 * 任何一条断言失败 -> process.exit(1)。
 *
 * 用法：pnpm validate（在 web/ 下）或 node scripts/validate_data.mjs
 */
import { readFileSync } from 'fs'
import { join, resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = resolve(__dirname, '..')
const dataDir = join(rootDir, 'web', 'public', 'data')

const failures = []
let passed = 0

function load(name) {
  const path = join(dataDir, name)
  try {
    return JSON.parse(readFileSync(path, 'utf-8').replace(/^\uFEFF/, ''))
  } catch (e) {
    failures.push(`${name} 读取/解析失败：${e.message}`)
    return null
  }
}

function check(label, condition, detail = '') {
  if (condition) {
    passed++
    console.log(`  ✓ ${label}${detail ? ' — ' + detail : ''}`)
  } else {
    failures.push(`${label}${detail ? ' — ' + detail : ''}`)
    console.log(`  ✗ ${label}${detail ? ' — ' + detail : ''}`)
  }
}

function near(actual, expected, tol) {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= tol
}

function inRange(v, lo, hi) {
  return Number.isFinite(v) && v >= lo && v <= hi
}

const quarterly = load('marriage_quarterly.json')
const annual = load('marriage_annual.json')
const provinces = load('marriage_provinces.json')
const meta = load('marriage_meta.json')
const ageDist = load('population_age_distribution.json')
const structure = load('population_age_structure_annual.json')
const vital = load('population_vital_annual.json')
const sample2025 = load('population_age_2025_sample.json')

console.log('\n[季度] marriage_quarterly.json')
if (quarterly) {
  check('行数 = 39', quarterly.length === 39, `实际 ${quarterly.length}`)
  const keys = quarterly.map(r => `${r.year}Q${r.quarter}`)
  check('首期 = 2017Q1', keys[0] === '2017Q1', keys[0])
  check('末期 = 2026Q3', keys[keys.length - 1] === '2026Q3', keys[keys.length - 1])
  check('无重复期', new Set(keys).size === quarterly.length)
  check('2026Q4 尚未公布', !keys.includes('2026Q4'))
  check(
    '数值均为正数',
    quarterly.every(r => Number.isFinite(r.marriages_wan) && r.marriages_wan > 0),
  )
  const y2025 = quarterly.filter(r => r.year === 2025).reduce((s, r) => s + r.marriages_wan, 0)
  check('2025 四季度合计 = 676.3（民政部季度统计）', near(y2025, 676.3, 0.1), y2025.toFixed(2))
}

console.log('\n[年度] marriage_annual.json')
if (annual) {
  check('行数 = 26', annual.length === 26, `实际 ${annual.length}`)
  const years = annual.map(r => r.year)
  check('年份 2000–2025 连续', years.every((y, i) => y === 2000 + i), `${years[0]}–${years[years.length - 1]}`)
  const get = y => annual.find(r => r.year === y)
  check('2013 = 1346.9', near(get(2013)?.marriages_wan, 1346.9, 0.01), String(get(2013)?.marriages_wan))
  check('2024 = 610.6（历史最低）', near(get(2024)?.marriages_wan, 610.6, 0.01), String(get(2024)?.marriages_wan))
  check('2025 = 676.5（《2025 年民政事业发展统计公报》）', near(get(2025)?.marriages_wan, 676.5, 0.01), String(get(2025)?.marriages_wan))
  check('2025 同比 ≈ +10.8%', near((get(2025)?.marriages_wan / get(2024)?.marriages_wan - 1) * 100, 10.8, 0.1), ((get(2025)?.marriages_wan / get(2024)?.marriages_wan - 1) * 100).toFixed(2) + '%')
  check('2025 离婚 = 393.7（依法办理离婚手续）', near(get(2025)?.divorces_wan, 393.7, 0.01), String(get(2025)?.divorces_wan))
  check('2025 离结比 ≈ 0.582', near(get(2025)?.divorce_marriage_ratio, 0.582, 0.001), String(get(2025)?.divorce_marriage_ratio))
  check(
    '2010 前无离婚数（按设计留空）',
    annual.filter(r => r.year < 2010).every(r => r.divorces_wan === null),
  )
  const ratioBad = annual
    .filter(r => Number.isFinite(r.divorces_wan) && Number.isFinite(r.divorce_marriage_ratio))
    .filter(r => Math.abs(r.divorce_marriage_ratio - r.divorces_wan / r.marriages_wan) >= 0.002)
  check('离结比 = 离婚对数 ÷ 结婚对数（误差 < 0.002）', ratioBad.length === 0, `异常 ${ratioBad.length} 条`)
}

console.log('\n[季度 vs 年度]')
if (quarterly && annual) {
  const byYear = new Map()
  for (const r of quarterly) {
    byYear.set(r.year, (byYear.get(r.year) || 0) + r.marriages_wan)
  }
  let worst = 0
  let worstYear = null
  for (const [year, sum] of byYear) {
    const target = annual.find(r => r.year === year)
    if (!target) {
      // 2026 年只有前三季，年度表尚未收录，属预期
      console.log(`  · ${year} 年只有前三季（年度表未收录），跳过合计比对`)
      continue
    }
    if (byYear.get(year) && quarterly.filter(r => r.year === year).length < 4) {
      console.log(`  · ${year} 年不足四季，跳过合计比对`)
      continue
    }
    const diff = Math.abs(sum - target.marriages_wan)
    if (diff > worst) {
      worst = diff
      worstYear = year
    }
    const rel = diff / target.marriages_wan
    check(
      `${year} 季度合计 ≈ 年度值`,
      rel < 0.015,
      `${sum.toFixed(1)} vs ${target.marriages_wan.toFixed(1)}（差 ${diff.toFixed(1)}，${(rel * 100).toFixed(2)}%）`,
    )
  }
  console.log(`  · 最大偏差：${worstYear} 年 ${worst.toFixed(1)} 万对`)
}

console.log('\n[省份] marriage_provinces.json')
if (provinces) {
  check('行数 = 31', provinces.length === 31, `实际 ${provinces.length}`)
  check('年份一律 2024（表头「2025」实为 2024 口径）', provinces.every(r => r.year === 2024))
  check('省份无重复', new Set(provinces.map(r => r.province)).size === provinces.length)
  const sumM = provinces.reduce((s, r) => s + (r.marriages_wan || 0), 0)
  const sumD = provinces.reduce((s, r) => s + (r.divorces_wan || 0), 0)
  check('省合计结婚 = 610.55 ± 0.1', near(sumM, 610.55, 0.1), sumM.toFixed(2))
  check('省合计离婚 = 351.30 ± 0.1', near(sumD, 351.3, 0.1), sumD.toFixed(2))
  const totalFirst = provinces.reduce((s, r) => s + (r.first_marriage_wan || 0), 0)
  const nationalFirstShare = totalFirst / (2 * sumM)
  check('全国初婚占比 ≈ 75.1%', near(nationalFirstShare, 0.751, 0.005), (nationalFirstShare * 100).toFixed(1) + '%')
  const ratioBad = provinces.filter(
    r => !near(r.divorce_marriage_ratio, r.divorces_wan / r.marriages_wan, 0.002),
  )
  check('省离结比 = 离婚对数 ÷ 结婚对数（误差 < 0.002）', ratioBad.length === 0, `异常 ${ratioBad.length} 条`)
  const hl = provinces.find(r => r.province === '黑龙江')
  const gd = provinces.find(r => r.province === '广东')
  check('黑龙江离结比 ≈ 0.811', near(hl?.divorce_marriage_ratio, 0.811, 0.002), hl?.divorce_marriage_ratio?.toFixed(3))
  check('广东离结比 ≈ 0.472', near(gd?.divorce_marriage_ratio, 0.472, 0.002), gd?.divorce_marriage_ratio?.toFixed(3))
  check(
    '初婚占比落在 (0,1)',
    provinces.every(r => {
      const v = r.first_marriage_wan / (2 * r.marriages_wan)
      return v > 0 && v < 1
    }),
  )
}

console.log('\n[元数据] marriage_meta.json')
if (meta) {
  check('含数据截止时点', Boolean(meta.cutoff?.quarterly && meta.cutoff?.annual))
  check('含来源', Boolean(meta.source))
  check(
    '注明 2025 年公报口径（676.5 / 393.7 = 民政 274.4 + 法院 119.4）',
    ['676.5', '393.7', '274.4', '119.4'].every(s => JSON.stringify(meta).includes(s)),
  )
}

console.log('\n[结婚率] marriage_rate_series.json')
const rateSeries = load('marriage_rate_series.json')
if (rateSeries) {
  const rows = Array.isArray(rateSeries.rows) ? rateSeries.rows : []
  const RATE_IDS = ['crude', 'age20_39', 'age15_49', 'general']
  const byYear = y => rows.find(r => r.year === y)
  const rateOf = (y, id) => byYear(y)?.rates?.[id]

  check('行数 = 27', rows.length === 27, `实际 ${rows.length}`)
  const years = rows.map(r => r.year)
  check(
    '年份 2000–2026 连续',
    years.length === 27 && years.every((y, i) => y === 2000 + i),
    `${years[0]}–${years[years.length - 1]}`,
  )
  check('2026 行 estimated === true', byYear(2026)?.estimated === true, String(byYear(2026)?.estimated))
  check(
    '2026 全年推算在 560–640 万对',
    inRange(byYear(2026)?.marriages_wan, 560, 640),
    `${byYear(2026)?.marriages_wan} 万对`,
  )
  check(
    'meta.estimate_note 说明推算方法',
    typeof rateSeries.meta?.estimate_note === 'string' && rateSeries.meta.estimate_note.includes('Q4'),
  )
  check('单位 = ‰', rateSeries.meta?.unit === '‰', String(rateSeries.meta?.unit))
  check(
    'meta.denominators 四个口径齐全',
    JSON.stringify((rateSeries.meta?.denominators || []).map(d => d.id)) === JSON.stringify(RATE_IDS),
  )

  check('crude 2013 ∈ [9.5, 10.5]‰', inRange(rateOf(2013, 'crude'), 9.5, 10.5), `${rateOf(2013, 'crude')}‰`)
  check('crude 2024 ∈ [4.2, 4.5]‰', inRange(rateOf(2024, 'crude'), 4.2, 4.5), `${rateOf(2024, 'crude')}‰`)
  check('crude 2025 ≈ 4.82‰（分母为年末人口；公报 4.8‰ 按平均人口）', near(rateOf(2025, 'crude'), 4.82, 0.02), `${rateOf(2025, 'crude')}‰`)
  check('2025 结婚对数 = 676.5（与年度表一致）', near(byYear(2025)?.marriages_wan, 676.5, 0.01), `${byYear(2025)?.marriages_wan}`)
  check(
    'age20_39 2013 ∈ [31, 34]‰',
    inRange(rateOf(2013, 'age20_39'), 31, 34),
    `${rateOf(2013, 'age20_39')}‰`,
  )
  check(
    '任一行 rate 不为 NaN',
    rows.every(r => RATE_IDS.every(id => {
      const v = r?.rates?.[id]
      return v === null || (Number.isFinite(v) && !Number.isNaN(v))
    })),
    rows.filter(r => RATE_IDS.some(id => Number.isNaN(r?.rates?.[id]))).map(r => r.year).join(',') || '无 NaN',
  )
  check(
    'denoms 与 rates 同为数值（不为占位 0）',
    rows.every(r => r.denoms && Number.isFinite(r.denoms.pop_20_39_wan) && r.denoms.pop_20_39_wan > 0),
  )

  for (const y of [2000, 2013, 2024, 2025, 2026]) {
    const r = byYear(y)
    if (!r) continue
    console.log(
      `  · ${y}: crude=${r.rates.crude} age20_39=${r.rates.age20_39} age15_49=${r.rates.age15_49}` +
        ` general=${r.rates.general}（20–39=${r.denoms.pop_20_39_wan}万，15+未婚=${r.denoms.pop_15plus_unmarried_wan}万）`,
    )
  }
}

console.log('\n[人口] population_*.json')
if (ageDist && structure && vital && sample2025) {
  check('age 分布行数 = 101', ageDist.length === 101, `实际 ${ageDist.length}`)
  check(
    'age 连续 0–100',
    ageDist.every((r, i) => r.age === i),
    `${ageDist[0]?.age}–${ageDist[ageDist.length - 1]?.age}`,
  )
  const years = structure.map(r => r.year)
  check('结构表 2020–2025 连续', years.length === 6 && years.every((y, i) => y === 2020 + i), years.join(','))
  check(
    '结构表三段合计 = 总人口',
    structure.every(r => Math.abs(r.age0_14_wan + r.age15_64_wan + r.age65plus_wan - r.total_pop_wan) <= 1),
  )
  let distOk = true
  let bandOk = true
  for (const r of structure) {
    const col = String(r.year)
    const total = ageDist.reduce((s, row) => s + (row[col] || 0), 0)
    const b0 = ageDist.filter(row => row.age <= 14).reduce((s, row) => s + (row[col] || 0), 0)
    const b1 = ageDist.filter(row => row.age >= 15 && row.age <= 64).reduce((s, row) => s + (row[col] || 0), 0)
    const b2 = ageDist.filter(row => row.age >= 65).reduce((s, row) => s + (row[col] || 0), 0)
    if (Math.abs(total - r.total_pop_wan * 10000) > 0) distOk = false
    if (b0 !== r.age0_14_wan * 10000 || b1 !== r.age15_64_wan * 10000 || b2 !== r.age65plus_wan * 10000) bandOk = false
  }
  check('分年龄逐年合计 = 官方总人口（精确到人）', distOk)
  check('分年龄三段合计 = 表2-4 官方分段（精确到人）', bandOk)
  check('生命表行数 = 6', vital.length === 6, `实际 ${vital.length}`)
  check('2025 出生率 = 5.63‰', near(vital.find(r => r.year === 2025)?.birth_rate_permille, 5.63, 1e-9))
  check('2025 死亡率 = 8.04‰', near(vital.find(r => r.year === 2025)?.death_rate_permille, 8.04, 1e-9))
  check('2025 五岁组 = 20 组', sample2025.length === 20, `实际 ${sample2025.length}`)
  const sampleSum = sample2025.reduce((s, r) => s + r.sample_total, 0)
  check('2025 五岁组样本合计 ≈ 20,515,839', Math.abs(sampleSum - 20515839) <= 5, `实际 ${sampleSum}`)

  // 全量投影：年份连续且 2020–2025 合计与官方总人口一致
  try {
    const csv = readFileSync(join(rootDir, 'data', 'full_population_projection.csv'), 'utf-8')
      .replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim().split('\n')
    const header = csv[0].split(',').slice(1).map(Number)
    check(
      '全量投影年份 1951–2200 连续',
      header.length === 250 && header[0] === 1951 && header[header.length - 1] === 2200 && header.every((y, i) => y === 1951 + i),
      `${header[0]}–${header[header.length - 1]}，${header.length} 列`,
    )
    check('全量投影包含 2021（旧文件缺列已修复）', header.includes(2021))
    const rows = csv.slice(1).map(l => l.split(',').map(Number))
    const totalOf = year => rows.reduce((s, row) => s + row[1 + header.indexOf(year)], 0)
    check(
      '全量投影 2020–2025 合计 = 官方年末人口',
      structure.every(r => Math.abs(totalOf(r.year) - r.total_pop_wan * 10000) <= 1),
      structure.map(r => `${r.year}:${(totalOf(r.year) / 10000).toFixed(0)}`).join(' '),
    )
  } catch (e) {
    check('全量投影可读取', false, e.message)
  }
}

console.log('\n[就业] employment_graduates.json')
const graduates = load('employment_graduates.json')
if (graduates) {
  check('行数 = 26', graduates.length === 26, `实际 ${graduates.length}`)
  const years = graduates.map(r => r.year)
  check('年份 2000–2025 连续', years.every((y, i) => y === 2000 + i), `${years[0]}–${years[years.length - 1]}`)
  const get = y => graduates.find(r => r.year === y)
  check('2000 毕业生 = 100.86 万', near(get(2000)?.graduates_wan, 100.86, 0.01), String(get(2000)?.graduates_wan))
  check('2025 毕业生 = 1221.75 万', near(get(2025)?.graduates_wan, 1221.75, 0.01), String(get(2025)?.graduates_wan))
  check(
    '2025 = 本专科 1105.10 + 研究生 116.65',
    near(get(2025)?.undergrad_graduates_wan, 1105.1, 0.01) &&
      near(get(2025)?.postgraduate_graduates_wan, 116.65, 0.01),
  )
  const sumBad = graduates.filter(
    r => !near(r.graduates_wan, r.undergrad_graduates_wan + r.postgraduate_graduates_wan, 0.011),
  )
  check('毕业生 = 本专科 + 研究生（误差 ≤ 0.01）', sumBad.length === 0, `异常 ${sumBad.length} 条`)
  check('毕业生数均为正', graduates.every(r => Number.isFinite(r.graduates_wan) && r.graduates_wan > 0))
  check('毛入学率 2000 = 12.5%', near(get(2000)?.gross_enrollment_rate_pct, 12.5, 0.01))
  check('毛入学率 2025 = 61.3%', near(get(2025)?.gross_enrollment_rate_pct, 61.3, 0.01))
  check(
    '毛入学率逐年不下降',
    graduates.every((r, i) => i === 0 || r.gross_enrollment_rate_pct >= graduates[i - 1].gross_enrollment_rate_pct),
  )
}

console.log('\n[就业预测] employment_graduates_forecast.json')
const forecast = load('employment_graduates_forecast.json')
if (forecast && graduates.length) {
  const years = forecast.map(r => r.year)
  const get = y => forecast.find(r => r.year === y)
  const positiveFields = [
    'graduates_wan',
    'undergrad_graduates_wan',
    'postgraduate_graduates_wan',
    'graduates_low_wan',
    'graduates_high_wan',
    'undergrad_cohort18_wan',
    'postgrad_cohort18_wan',
    'undergrad_coefficient_pct',
    'postgrad_coefficient_pct',
  ]
  check('行数 = 20', forecast.length === 20, `实际 ${forecast.length}`)
  check(
    '预测年份 2026–2045 连续',
    years.length === 20 && years.every((y, i) => y === 2026 + i),
    `${years[0]}–${years[years.length - 1]}`,
  )
  check(
    '与实测衔接：2025 最后一个实测、2026 起预测，无重叠',
    graduates[graduates.length - 1].year === 2025 &&
      years[0] === 2026 &&
      !years.some(y => graduates.some(g => g.year === y)),
    `实测末 ${graduates[graduates.length - 1].year} / 预测首 ${years[0]}`,
  )
  check(
    '预测所有数值均为正且有限',
    forecast.every(r => positiveFields.every(k => Number.isFinite(r[k]) && r[k] > 0)),
  )
  const sumBad = forecast.filter(
    r => !near(r.graduates_wan, r.undergrad_graduates_wan + r.postgraduate_graduates_wan, 0.02),
  )
  check('总毕业生 = 本专科 + 研究生（误差 ≤ 0.02）', sumBad.length === 0, `异常 ${sumBad.length} 条`)
  check(
    '低情景 < 基线 < 高情景（系数 ±5%）',
    forecast.every(
      r =>
        near(r.graduates_low_wan, r.graduates_wan * 0.95, 0.02) &&
        near(r.graduates_high_wan, r.graduates_wan * 1.05, 0.02),
    ),
  )
  check(
    '队列中心年份 = t−4（本专科）/ t−6（研究生）',
    forecast.every(r => r.undergrad_cohort_year === r.year - 4 && r.postgrad_cohort_year === r.year - 6),
  )
  // 2025 实测反推系数（avg18 为相邻 3 年 18 岁人口均值）
  const projLines = readFileSync(join(rootDir, 'data', 'full_population_projection.csv'), 'utf-8')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .split('\n')
  const projYears = projLines[0].split(',').slice(1).map(Number)
  const age18 = projLines.slice(1).map(l => l.split(',')).find(c => Number(c[0]) === 18)
  const pop18 = y => Number(age18[1 + projYears.indexOf(y)]) / 10000
  const avg18 = c => (pop18(c - 1) + pop18(c) + pop18(c + 1)) / 3
  const g2025 = graduates.find(r => r.year === 2025)
  const expectedKu = (g2025.undergrad_graduates_wan / avg18(2021)) * 100
  const expectedKp = (g2025.postgraduate_graduates_wan / avg18(2019)) * 100
  check(
    '产出系数 = 2025 实测 ÷ 对应队列人口（冻结系数）',
    forecast.every(
      r => near(r.undergrad_coefficient_pct, expectedKu, 0.02) && near(r.postgrad_coefficient_pct, expectedKp, 0.02),
    ),
    `k_u=${expectedKu.toFixed(2)}%, k_p=${expectedKp.toFixed(2)}%`,
  )
  const continuity = get(2026).graduates_wan / g2025.graduates_wan
  check('2026 相对 2025 实测无断崖（0.9–1.2 倍）', continuity >= 0.9 && continuity <= 1.2, `${continuity.toFixed(3)} 倍`)
  for (const [y, lo, hi] of [
    [2026, 1150, 1400],
    [2030, 1300, 1600],
    [2035, 1400, 1700],
    [2040, 1150, 1500],
  ]) {
    const v = get(y)?.graduates_wan
    check(`${y} 预测毕业生 ∈ [${lo}, ${hi}] 万`, inRange(v, lo, hi), `${v?.toFixed(2)} 万`)
  }
  const peak = forecast.reduce((best, r) => (r.graduates_wan > best.graduates_wan ? r : best), forecast[0])
  check(
    '峰值在 2035 年且 ∈ [1450, 1650] 万',
    peak.year === 2035 && inRange(peak.graduates_wan, 1450, 1650),
    `${peak.year} 年 ${peak.graduates_wan.toFixed(2)} 万`,
  )
  check(
    '峰值后回落：2036 起转降、2045 低于峰值 30% 以上',
    get(2036).graduates_wan < peak.graduates_wan && get(2045).graduates_wan < peak.graduates_wan * 0.7,
    `2045 ${get(2045).graduates_wan.toFixed(2)} 万`,
  )
}

console.log('\n[就业] employment_industry.json')
const industry = load('employment_industry.json')
if (industry) {
  check('行数 = 25', industry.length === 25, `实际 ${industry.length}`)
  const years = industry.map(r => r.year)
  check('年份 2000–2024 连续', years.every((y, i) => y === 2000 + i), `${years[0]}–${years[years.length - 1]}`)
  const get = y => industry.find(r => r.year === y)
  check('2024 就业人员 = 73439 万', near(get(2024)?.employment_wan, 73439, 0.01))
  check(
    '2024 三产 = 16298 / 21275 / 35866',
    near(get(2024)?.primary_wan, 16298, 0.01) &&
      near(get(2024)?.secondary_wan, 21275, 0.01) &&
      near(get(2024)?.tertiary_wan, 35866, 0.01),
  )
  check(
    '2024 三产占比 = 22.2 / 29.0 / 48.8',
    near(get(2024)?.primary_pct, 22.2, 0.06) &&
      near(get(2024)?.secondary_pct, 29.0, 0.06) &&
      near(get(2024)?.tertiary_pct, 48.8, 0.06),
  )
  const sumBad = industry.filter(
    r => Math.abs(r.primary_wan + r.secondary_wan + r.tertiary_wan - r.employment_wan) > 1,
  )
  check('三产就业之和与总计差 ≤ 1 万（原表四舍五入）', sumBad.length === 0, `异常 ${sumBad.length} 条`)
  const pctBad = industry.filter(r => Math.abs(r.primary_pct + r.secondary_pct + r.tertiary_pct - 100) > 0.06)
  check('三产占比之和 = 100（容差 0.06）', pctBad.length === 0, `异常 ${pctBad.length} 条`)
  check(
    '第一产业占比由 50.0 降至 22.2',
    near(get(2000)?.primary_pct, 50.0, 0.01) && near(get(2024)?.primary_pct, 22.2, 0.01),
  )
}

console.log('\n[就业] employment_unemployment.json')
const unemployment = load('employment_unemployment.json')
if (unemployment) {
  check('行数 = 8', unemployment.length === 8, `实际 ${unemployment.length}`)
  const years = unemployment.map(r => r.year)
  check('年份 2018–2025 连续', years.every((y, i) => y === 2018 + i), `${years[0]}–${years[years.length - 1]}`)
  const get = y => unemployment.find(r => r.year === y)
  check('2018 只有年末值 4.9（年均留空）', get(2018)?.unemployment_annual_avg_pct === null && near(get(2018)?.unemployment_dec_pct, 4.9, 0.01))
  check('2025 年均 5.2 / 年末 5.1', near(get(2025)?.unemployment_annual_avg_pct, 5.2, 0.01) && near(get(2025)?.unemployment_dec_pct, 5.1, 0.01))
  check(
    '年均值在 4–7 之间',
    unemployment.every(r => r.unemployment_annual_avg_pct === null || (r.unemployment_annual_avg_pct >= 4 && r.unemployment_annual_avg_pct <= 7)),
  )
}

console.log('\n[就业] employment_supply_demand.json')
const supply = load('employment_supply_demand.json')
if (supply) {
  check('行数 = 5', supply.length === 5, `实际 ${supply.length}`)
  const years = supply.map(r => r.year)
  check('年份 2021–2025 连续', years.every((y, i) => y === 2021 + i), `${years[0]}–${years[years.length - 1]}`)
  const get = y => supply.find(r => r.year === y)
  check(
    '2025 关键值：毕业生 1221.75 / 新增就业 1267（再就业 532、困难人员 157）/ 年末 47535 / 上年末 47345 / 净增 190',
    near(get(2025)?.graduates_wan, 1221.75, 0.005) &&
      get(2025)?.urban_new_jobs_wan === 1267 &&
      get(2025)?.urban_reemployment_wan === 532 &&
      get(2025)?.urban_difficult_jobs_wan === 157 &&
      get(2025)?.urban_employment_wan === 47535 &&
      get(2025)?.urban_employment_prev_wan === 47345 &&
      get(2025)?.urban_employment_net_wan === 190,
  )
  check(
    '2021–2025 城镇新增就业 = 1269 / 1206 / 1244 / 1256 / 1267',
    [1269, 1206, 1244, 1256, 1267].every((v, i) => get(2021 + i)?.urban_new_jobs_wan === v),
  )
  check(
    '2021–2025 城镇就业人员年末 = 46773 / 45931 / 47032 / 47345 / 47535',
    [46773, 45931, 47032, 47345, 47535].every((v, i) => get(2021 + i)?.urban_employment_wan === v),
  )
  check('2021 基期上年末 = 46271（2020 年末）', get(2021)?.urban_employment_prev_wan === 46271)
  const netBad = supply.filter(r => r.urban_employment_wan - r.urban_employment_prev_wan !== r.urban_employment_net_wan)
  check('净增 = 当年末 − 上年末（逐行）', netBad.length === 0, `异常 ${netBad.length} 条`)
  const chainBad = supply.filter((r, i) => i > 0 && r.urban_employment_prev_wan !== supply[i - 1].urban_employment_wan)
  check('上年末 = 上一年年末（存量序列首尾相接）', chainBad.length === 0, `断点 ${chainBad.length} 处`)
  check(
    '2022 净增 = −842（当年城镇新增就业仍有 1206 万，毛流量与净增反向）',
    get(2022)?.urban_employment_net_wan === -842 && get(2022)?.urban_new_jobs_wan === 1206,
  )
  const ratioBad = supply.filter(r => Math.abs(r.graduates_to_new_jobs_pct - (r.graduates_wan / r.urban_new_jobs_wan) * 100) > 0.005)
  check('毕业生 ÷ 城镇新增就业（%）逐行可复算（误差 ≤ 0.005）', ratioBad.length === 0, `异常 ${ratioBad.length} 条`)
  check('2025 毕业生 ÷ 城镇新增就业 = 96.43%（约 96.4%）', near(get(2025)?.graduates_to_new_jobs_pct, 96.43, 0.005))
  const multipleBad = supply.filter(r =>
    r.urban_employment_net_wan > 0
      ? Math.abs(r.graduates_to_net_multiple - r.graduates_wan / r.urban_employment_net_wan) > 0.005
      : r.graduates_to_net_multiple !== null,
  )
  check('毕业生 ÷ 净增（倍）逐行可复算；净增 ≤ 0 的年份留空', multipleBad.length === 0, `异常 ${multipleBad.length} 条`)
  check('2025 毕业生 ÷ 净增 = 6.43 倍（约 6.4 倍）', near(get(2025)?.graduates_to_net_multiple, 6.43, 0.005))
  check('2022 净增为负 → 倍数留空（null）', get(2022)?.graduates_to_net_multiple === null)
  const netSum = supply.reduce((s, r) => s + r.urban_employment_net_wan, 0)
  check(
    '五年净增之和 = 47535 − 46271 = 1264',
    netSum === 1264 && netSum === get(2025)?.urban_employment_wan - get(2021)?.urban_employment_prev_wan,
    `实际 ${netSum}`,
  )
  check(
    '2021→2025 毕业生 +35.2%、城镇新增就业 −0.2%（几乎零增长）',
    near((get(2025).graduates_wan / get(2021).graduates_wan - 1) * 100, 35.18, 0.05) &&
      near((get(2025).urban_new_jobs_wan / get(2021).urban_new_jobs_wan - 1) * 100, -0.16, 0.05),
  )
  const gradRows = Array.isArray(graduates) ? graduates : []
  const gradBad = supply.filter(r => {
    const g = gradRows.find(x => x.year === r.year)
    return !g || Math.abs(g.graduates_wan - r.graduates_wan) > 0.005
  })
  check('graduates_wan 与 employment_graduates.json 逐年一致', gradBad.length === 0, `不一致 ${gradBad.length} 条`)
  check(
    '分项合理：再就业、困难人员就业均小于城镇新增就业；比值落在 50–120% / 1–10 倍',
    supply.every(
      r =>
        r.urban_reemployment_wan < r.urban_new_jobs_wan &&
        r.urban_difficult_jobs_wan < r.urban_reemployment_wan &&
        inRange(r.graduates_to_new_jobs_pct, 50, 120) &&
        (r.graduates_to_net_multiple === null || inRange(r.graduates_to_net_multiple, 1, 10)),
    ),
  )
}

console.log('\n[就业] employment_youth_unemployment.json')
const youth = load('employment_youth_unemployment.json')
if (youth) {
  check('行数 = 36', youth.length === 36, `实际 ${youth.length}`)
  const months = youth.map(r => r.month)
  const expected = []
  for (let y = 2023, m = 12; expected.length < 36; ) {
    expected.push(`${y}-${String(m).padStart(2, '0')}`)
    m = m === 12 ? ((y += 1), 1) : m + 1
  }
  check('月份 2023-12 至 2026-11 连续无缺', months.every((m, i) => m === expected[i]), `${months[0]}–${months[months.length - 1]}`)
  const get = m => youth.find(r => r.month === m)
  const K16 = 'youth_16_24_unemployment_pct'
  const K25 = 'youth_25_29_unemployment_pct'
  const K30 = 'youth_30_59_unemployment_pct'
  check(
    '2023-12 起点 = 14.9 / 6.1 / 3.9',
    near(get('2023-12')?.[K16], 14.9, 0.001) && near(get('2023-12')?.[K25], 6.1, 0.001) && near(get('2023-12')?.[K30], 3.9, 0.001),
  )
  check(
    '2025-12 = 16.5 / 6.9 / 3.9',
    near(get('2025-12')?.[K16], 16.5, 0.001) && near(get('2025-12')?.[K25], 6.9, 0.001) && near(get('2025-12')?.[K30], 3.9, 0.001),
  )
  check(
    '2026-08 = 18.9 / 7.5 / 3.9（并列最高）',
    near(get('2026-08')?.[K16], 18.9, 0.001) && near(get('2026-08')?.[K25], 7.5, 0.001) && near(get('2026-08')?.[K30], 3.9, 0.001),
  )
  check(
    '2026-11 最新 = 16.7 / 7.4 / 3.9',
    near(get('2026-11')?.[K16], 16.7, 0.001) && near(get('2026-11')?.[K25], 7.4, 0.001) && near(get('2026-11')?.[K30], 3.9, 0.001),
  )
  check('36 个月三组数值齐全、无空值（逐月硬编码，不插值）', youth.every(r => [K16, K25, K30].every(k => inRange(r[k], 2, 25))))
  const v16 = youth.map(r => r[K16])
  check('16–24 岁全序列在 13–19.5% 之间', v16.every(v => inRange(v, 13, 19.5)), `${Math.min(...v16)}–${Math.max(...v16)}`)
  check(
    '极值：最高 18.9（2025-08、2026-08 两个月）、最低 13.2（2024-06）',
    Math.max(...v16) === 18.9 &&
      v16.filter(v => v === 18.9).length === 2 &&
      near(get('2025-08')?.[K16], 18.9, 0.001) &&
      near(get('2026-08')?.[K16], 18.9, 0.001) &&
      Math.min(...v16) === 13.2 &&
      near(get('2024-06')?.[K16], 13.2, 0.001),
  )
  check(
    '结构次序逐月成立：16–24 岁 > 25–29 岁 > 30–59 岁',
    youth.every(r => r[K16] > r[K25] && r[K25] > r[K30]),
  )
  check(
    '25–29 岁在 6.0–7.8%、30–59 岁在 3.5–4.5%',
    youth.every(r => inRange(r[K25], 6.0, 7.8) && inRange(r[K30], 3.5, 4.5)),
  )
  check(
    '16–24 岁相邻月变动均小于 5 个百分点（无异常跳变）',
    youth.every((r, i) => i === 0 || Math.abs(r[K16] - youth[i - 1][K16]) < 5),
    `最大 ${Math.max(...youth.slice(1).map((r, i) => Math.abs(r[K16] - youth[i][K16]))).toFixed(1)}`,
  )
  check(
    '同比可算：2026-11 较 2025-11 为 −0.2 个百分点（16.7 vs 16.9）',
    near(get('2026-11')?.[K16] - get('2025-11')?.[K16], -0.2, 0.001),
  )
}

console.log('\n[就业] employment_meta.json')
const employmentMeta = load('employment_meta.json')
if (employmentMeta) {
  check(
    '含数据截止时点',
    Boolean(employmentMeta.cutoff?.graduates && employmentMeta.cutoff?.employment_industry && employmentMeta.cutoff?.unemployment),
  )
  check('含来源', Boolean(employmentMeta.source))
  check('注明毕业生数与「高校毕业生规模」的区别', JSON.stringify(employmentMeta).includes('规模'))
  check('注明 2021–2023 本专科数取自统计年鉴', JSON.stringify(employmentMeta).includes('2021'))
  check(
    '2025 KPI：就业人员 72504 万、城镇 47535 万（65.6%）',
    employmentMeta.kpi_2025?.employment_wan === 72504 &&
      employmentMeta.kpi_2025?.urban_employment_wan === 47535 &&
      employmentMeta.kpi_2025?.urban_employment_share_pct === 65.6,
  )
  check('kpi_2025 含城镇就业人员净增 190 万', employmentMeta.kpi_2025?.urban_employment_net_wan === 190)
  check(
    'cutoff 含供需三口径（2021–2025）与青年失业率（2023-12 起）',
    String(employmentMeta.cutoff?.supply_demand || '').includes('2021–2025') &&
      String(employmentMeta.cutoff?.youth_unemployment || '').includes('2023-12'),
  )
  check(
    'notes 写明毛流量 / 净流量红线，且不作「挤占」解读',
    ['毛流量', '净流量', '挤占', '不是净增岗位'].every(k => JSON.stringify(employmentMeta.notes || []).includes(k)),
  )
  check(
    'notes 写明青年失业率为「不含在校生」新口径、与旧口径不可比',
    ['不含在校生', '不可比', '21.3'].every(k => JSON.stringify(employmentMeta.notes || []).includes(k)),
  )
  check(
    'notes 写明 2025 城镇净增与全国就业人员 −935 万不混画',
    JSON.stringify(employmentMeta.notes || []).includes('935'),
  )
  check(
    'files 登记两份新 CSV 的表头',
    Boolean(employmentMeta.files?.['employment_supply_demand.csv'] && employmentMeta.files?.['employment_youth_unemployment.csv']),
  )
}

console.log('\n[去向] destinations_survey.json')
const destSurvey = load('destinations_survey.json')
const destPostgrad = load('destinations_postgrad.json')
const destCivil = load('destinations_civil_service.json')
const destAbroad = load('destinations_study_abroad.json')
const destSalary = load('destinations_salary.json')
const destWages = load('destinations_wages.json')
const destMeta = load('destinations_meta.json')

if (destSurvey) {
  check('行数 = 1', destSurvey.length === 1, `实际 ${destSurvey.length}`)
  const s = destSurvey[0]
  check('2025 届 · 有效问卷 32247 份', s?.year === 2025 && s?.sample_size === 32247)
  check(
    '落实率 70.4 / 单位就业 38.0 / 国内升学 21.9 / 出国出境 1.9 / 灵活就业 8.7 / 未落实 29.6',
    near(s?.implementation_rate_pct, 70.4, 0.001) &&
      near(s?.unit_employment_pct, 38.0, 0.001) &&
      near(s?.domestic_study_pct, 21.9, 0.001) &&
      near(s?.abroad_study_pct, 1.9, 0.001) &&
      near(s?.flexible_employment_pct, 8.7, 0.001) &&
      near(s?.unplaced_pct, 29.6, 0.001),
  )
  check('继续深造 23.8 = 国内升学 21.9 + 出国出境 1.9', near(s?.further_study_pct, 23.8, 0.001) && near(s.further_study_pct, s.domestic_study_pct + s.abroad_study_pct, 0.001))
  check('落实率 + 未落实 = 100', near(s.implementation_rate_pct + s.unplaced_pct, 100, 0.011))
  check(
    '四类去向合计 = 100（容差 0.15，原文四舍五入）',
    near(s.unit_employment_pct + s.further_study_pct + s.flexible_employment_pct + s.unplaced_pct, 100, 0.15),
    String(s.unit_employment_pct + s.further_study_pct + s.flexible_employment_pct + s.unplaced_pct),
  )
}

console.log('\n[去向] destinations_postgrad.json')
if (destPostgrad) {
  check('行数 = 6', destPostgrad.length === 6, `实际 ${destPostgrad.length}`)
  const years = destPostgrad.map(r => r.year)
  check('年份 2021–2026 连续', years.every((y, i) => y === 2021 + i), `${years[0]}–${years[years.length - 1]}`)
  const pg = y => destPostgrad.find(r => r.year === y)
  check('2026 考研报名 = 343 万', pg(2026)?.exam_registrants_wan === 343)
  check('2023 考研报名峰值 = 474 万', pg(2023)?.exam_registrants_wan === 474)
  check(
    '报名人数 2024–2026 三连降（438→388→343，较峰值 −131 万）',
    pg(2024)?.exam_registrants_wan === 438 &&
      pg(2025)?.exam_registrants_wan === 388 &&
      pg(2026)?.exam_registrants_wan - pg(2023)?.exam_registrants_wan === -131,
  )
  check('2025 硕士招生 = 123.68 万', near(pg(2025)?.master_admissions_wan, 123.68, 0.001))
  check('2021 硕士招生 = 105.07 万', near(pg(2021)?.master_admissions_wan, 105.07, 0.001))
  check('仅 2026 硕士招生未发布（null）', destPostgrad.filter(r => r.master_admissions_wan === null).every(r => r.year === 2026) && destPostgrad.filter(r => r.master_admissions_wan === null).length === 1)
  check(
    '硕士招生 2021–2025 逐年上升',
    destPostgrad
      .filter(r => r.master_admissions_wan !== null)
      .every((r, i, arr) => i === 0 || r.master_admissions_wan > arr[i - 1].master_admissions_wan),
  )
}

console.log('\n[去向] destinations_civil_service.json')
if (destCivil) {
  check('行数 = 4', destCivil.length === 4, `实际 ${destCivil.length}`)
  const years = destCivil.map(r => r.exam_year)
  check('年度 2023–2026 连续', years.every((y, i) => y === 2023 + i), `${years[0]}–${years[years.length - 1]}`)
  const cs = y => destCivil.find(r => r.exam_year === y)
  check(
    '2026 年度：招录 3.81 万 / 过审 371.8 万 / 参考 283.1 万 / 应届计划 2.6 万',
    near(cs(2026)?.plan_wan, 3.81, 0.001) &&
      near(cs(2026)?.qualified_wan, 371.8, 0.001) &&
      near(cs(2026)?.actual_examinees_wan, 283.1, 0.001) &&
      near(cs(2026)?.fresh_grad_plan_wan, 2.6, 0.001),
  )
  check(
    '2025 年度：招录 3.97 万 / 过审 341.6 万 / 参考 258.6 万',
    near(cs(2025)?.plan_wan, 3.97, 0.001) &&
      near(cs(2025)?.qualified_wan, 341.6, 0.001) &&
      near(cs(2025)?.actual_examinees_wan, 258.6, 0.001),
  )
  check('过审人数 2023–2026 逐年上升', destCivil.every((r, i) => i === 0 || r.qualified_wan > destCivil[i - 1].qualified_wan))
  check('2026 过审:计划 ≈ 98:1', near(cs(2026).qualified_wan / cs(2026).plan_wan, 97.6, 0.2), (cs(2026).qualified_wan / cs(2026).plan_wan).toFixed(1))
  check('2026 参考:计划 ≈ 74:1', near(cs(2026).actual_examinees_wan / cs(2026).plan_wan, 74.3, 0.2), (cs(2026).actual_examinees_wan / cs(2026).plan_wan).toFixed(1))
  check('2026 应届计划占比 ≈ 68.2%（≥68%）', inRange((cs(2026).fresh_grad_plan_wan / cs(2026).plan_wan) * 100, 68, 68.5), ((cs(2026).fresh_grad_plan_wan / cs(2026).plan_wan) * 100).toFixed(2))
}

console.log('\n[去向] destinations_study_abroad.json')
if (destAbroad) {
  check('行数 = 3', destAbroad.length === 3, `实际 ${destAbroad.length}`)
  const years = destAbroad.map(r => r.year)
  check('年份 2023–2025 连续', years.every((y, i) => y === 2023 + i))
  const ab = y => destAbroad.find(r => r.year === y)
  check('2025 出国 57.06 万 / 回国 53.56 万', near(ab(2025)?.students_abroad_wan, 57.06, 0.001) && near(ab(2025)?.returned_wan, 53.56, 0.001))
  check('2024 回国 49.50 万 / 2023 回国 41.56 万', near(ab(2024)?.returned_wan, 49.5, 0.001) && near(ab(2023)?.returned_wan, 41.56, 0.001))
  check('回国人数逐年上升（+7.94 / +4.06）', ab(2025).returned_wan > ab(2024).returned_wan && ab(2024).returned_wan > ab(2023).returned_wan && near(ab(2024).returned_wan - ab(2023).returned_wan, 7.94, 0.001) && near(ab(2025).returned_wan - ab(2024).returned_wan, 4.06, 0.001))
  check('2023/2024 出国人数留空（null），不估算', ab(2023)?.students_abroad_wan === null && ab(2024)?.students_abroad_wan === null)
}

console.log('\n[去向] destinations_salary.json')
if (destSalary) {
  check('行数 = 5', destSalary.length === 5, `实际 ${destSalary.length}`)
  const years = destSalary.map(r => r.cohort_year)
  check('届别 2021–2025 连续', years.every((y, i) => y === 2021 + i))
  const sal = y => destSalary.find(r => r.cohort_year === y)
  check('2025 届本科 6435 / 高职 4882', sal(2025)?.undergraduate_monthly_yuan === 6435 && sal(2025)?.vocational_monthly_yuan === 4882)
  check('2021 届本科 5833 / 高职 4505', sal(2021)?.undergraduate_monthly_yuan === 5833 && sal(2021)?.vocational_monthly_yuan === 4505)
  check('2023 届本科 6050（非 5940）/ 高职 4683', sal(2023)?.undergraduate_monthly_yuan === 6050 && sal(2023)?.vocational_monthly_yuan === 4683)
  check(
    '本科与高职月收入 2021–2025 均逐年上升',
    destSalary.every((r, i) => i === 0 || (r.undergraduate_monthly_yuan > destSalary[i - 1].undergraduate_monthly_yuan && r.vocational_monthly_yuan > destSalary[i - 1].vocational_monthly_yuan)),
  )
  check('本科始终高于高职（逐届）', destSalary.every(r => r.undergraduate_monthly_yuan > r.vocational_monthly_yuan))
  check('2025 vs 2021 名义涨幅：本科 ≈ +10.3%、高职 ≈ +8.4%', near((sal(2025).undergraduate_monthly_yuan / sal(2021).undergraduate_monthly_yuan - 1) * 100, 10.3, 0.1) && near((sal(2025).vocational_monthly_yuan / sal(2021).vocational_monthly_yuan - 1) * 100, 8.4, 0.1))
}

console.log('\n[去向] destinations_wages.json')
if (destWages) {
  check('行数 = 20（合计 + 19 个行业门类）', destWages.length === 20, `实际 ${destWages.length}`)
  const w = name => destWages.find(r => r.industry === name)
  check('合计：非私营 129441 / 私营 71590', w('合计')?.non_private_yuan === 129441 && w('合计')?.private_yuan === 71590)
  check('信息传输软件 248752 / 128166', w('信息传输软件和信息技术服务业')?.non_private_yuan === 248752 && w('信息传输软件和信息技术服务业')?.private_yuan === 128166)
  check('金融 211164 / 140451', w('金融业')?.non_private_yuan === 211164 && w('金融业')?.private_yuan === 140451)
  check('教育 133539 / 63908', w('教育')?.non_private_yuan === 133539 && w('教育')?.private_yuan === 63908)
  check('住宿和餐饮 62461 / 55123', w('住宿和餐饮业')?.non_private_yuan === 62461 && w('住宿和餐饮业')?.private_yuan === 55123)
  check('仅公共管理私营值为空（私营表未列）', destWages.filter(r => r.private_yuan === null).length === 1 && w('公共管理社会保障和社会组织')?.private_yuan === null)
  check(
    '非私营所有行业为正，合计介于最低与最高行业均值之间',
    destWages.every(r => r.non_private_yuan > 0) &&
      destWages.some(r => r.industry !== '合计' && r.non_private_yuan < w('合计').non_private_yuan) &&
      destWages.some(r => r.industry !== '合计' && r.non_private_yuan > w('合计').non_private_yuan),
  )
  const inds = destWages.filter(r => r.industry !== '合计')
  check('非私营最高 = 信息传输 248752、最低 = 住宿和餐饮 62461', inds.reduce((m, r) => (r.non_private_yuan > m.non_private_yuan ? r : m), inds[0])?.industry === '信息传输软件和信息技术服务业' && inds.reduce((m, r) => (r.non_private_yuan < m.non_private_yuan ? r : m), inds[0])?.industry === '住宿和餐饮业')
}

console.log('\n[去向] destinations_meta.json')
if (destMeta) {
  check('含来源与 6 份文件 cutoff', Boolean(destMeta.source) && Boolean(destMeta.cutoff?.destinations_survey) && Boolean(destMeta.cutoff?.destinations_postgrad) && Boolean(destMeta.cutoff?.destinations_civil_service) && Boolean(destMeta.cutoff?.destinations_study_abroad) && Boolean(destMeta.cutoff?.destinations_salary) && Boolean(destMeta.cutoff?.destinations_wages))
  const notes = JSON.stringify(destMeta.notes || [])
  check('notes 写明抽样调查、非逐年序列、不能乘 1221.75 万', ['抽样调查', '官方逐年统计序列', '1221.75', '不能把'].every(k => notes.includes(k)))
  check('notes 写明报名/过审含往届生、不能称应届考研率/考公率', ['往届生', '应届考研率', '应届生考公率'].every(k => notes.includes(k)))
  check('notes 写明麦可思与统计局不可相减算「教育溢价」', ['教育溢价', '7.7', '5.8'].every(k => notes.includes(k)))
  check('files 登记 6 份 CSV 表头', Object.keys(destMeta.files || {}).length === 6)
  check('notes 记明 2023 届/2021 届单位就业反推 3.2 / 5.9 个百分点', ['3.2', '5.9'].every(k => notes.includes(k)))
}

console.log('\n[队列] cohort_age18.json')
const cohortAge18 = load('cohort_age18.json')
const cohortMarriageAge = load('cohort_marriage_age.json')
const cohortMeta = load('cohort_meta.json')
if (cohortAge18) {
  check('行数 = 46', cohortAge18.length === 46, `实际 ${cohortAge18.length}`)
  const years = cohortAge18.map(r => r.year)
  check('年份 2000–2045 连续', years.length === 46 && years.every((y, i) => y === 2000 + i), `${years[0]}–${years[years.length - 1]}`)
  const a18 = y => cohortAge18.find(r => r.year === y)
  check('2025 = 1669.08 万', near(a18(2025)?.age18_pop_wan, 1669.08, 0.01), String(a18(2025)?.age18_pop_wan))
  check('2030 = 1910.82 万', near(a18(2030)?.age18_pop_wan, 1910.82, 0.01), String(a18(2030)?.age18_pop_wan))
  check('2039 = 1059.59 万', near(a18(2039)?.age18_pop_wan, 1059.59, 0.01), String(a18(2039)?.age18_pop_wan))
  check('2045 = 649.02 万', near(a18(2045)?.age18_pop_wan, 649.02, 0.01), String(a18(2045)?.age18_pop_wan))
  const win = cohortAge18.filter(r => r.year >= 2026 && r.year <= 2045)
  const winPeak = win.reduce((m, r) => (r.age18_pop_wan > m.age18_pop_wan ? r : m), win[0])
  check('2026–2045 推演段高点在 2030 年', winPeak.year === 2030, `${winPeak.year} 年 ${winPeak.age18_pop_wan}`)
  const from2010 = cohortAge18.filter(r => r.year >= 2010)
  const allPeak = from2010.reduce((m, r) => (r.age18_pop_wan > m.age18_pop_wan ? r : m), from2010[0])
  check('2010–2045 区间高点在 2010 年（1922.22 万），2030 年为次高', allPeak.year === 2010 && near(a18(2010)?.age18_pop_wan, 1922.22, 0.01), `${allPeak.year} 年 ${allPeak.age18_pop_wan}`)
  check('18 岁人口全部为正', cohortAge18.every(r => Number.isFinite(r.age18_pop_wan) && r.age18_pop_wan > 0))
  // 与 full_population_projection.csv 原始值逐行核对（人 ÷ 10000，保留两位）
  try {
    const csv = readFileSync(join(rootDir, 'data', 'full_population_projection.csv'), 'utf-8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim().split('\n')
    const header = csv[0].split(',').slice(1).map(Number)
    const row18 = csv.slice(1).map(l => l.split(',')).find(c => Number(c[0]) === 18)
    const raw = y => Math.round((Number(row18[1 + header.indexOf(y)]) / 10000) * 100) / 100
    const bad = cohortAge18.filter(r => Math.abs(r.age18_pop_wan - raw(r.year)) > 0.011)
    check('46 年逐年等于 full_population_projection.csv 18 岁行 ÷ 10000', bad.length === 0, `不一致 ${bad.length} 条`)
  } catch (e) {
    check('cohort_age18 可回查原始投影', false, e.message)
  }
}

console.log('\n[队列] cohort_marriage_age.json')
if (cohortMarriageAge) {
  check('行数 = 5', cohortMarriageAge.length === 5, `实际 ${cohortMarriageAge.length}`)
  const groups = cohortMarriageAge.map(r => r.age_group)
  check('年龄组 = 20-24 / 25-29 / 30-34 / 35-39 / 40+', JSON.stringify(groups) === JSON.stringify(['20-24', '25-29', '30-34', '35-39', '40+']))
  const ma = g => cohortMarriageAge.find(r => r.age_group === g)
  check('人数 = 173.4 / 499.0 / 290.0 / 156.0 / 234.6', near(ma('20-24')?.persons_wan, 173.4, 0.001) && near(ma('25-29')?.persons_wan, 499.0, 0.001) && near(ma('30-34')?.persons_wan, 290.0, 0.001) && near(ma('35-39')?.persons_wan, 156.0, 0.001) && near(ma('40+')?.persons_wan, 234.6, 0.001))
  const sumPersons = cohortMarriageAge.reduce((s, r) => s + r.persons_wan, 0)
  check('合计 = 1353.0 万人', near(sumPersons, 1353.0, 0.001), sumPersons.toFixed(1))
  check('1353.0 万人 = 2 × 676.5 万对（与 marriage_annual 2025 一致）', near(sumPersons / 2, 676.5, 0.001) && near(annual.find(r => r.year === 2025)?.marriages_wan, 676.5, 0.01))
  const sumShare = cohortMarriageAge.reduce((s, r) => s + r.share_pct, 0)
  check('占比合计 = 100.00%（±0.01）', near(sumShare, 100, 0.011), sumShare.toFixed(2))
  check('逐组占比 = 人数 ÷ 1353.0（误差 ≤ 0.01）', cohortMarriageAge.every(r => Math.abs(r.share_pct - (r.persons_wan / 1353.0) * 100) <= 0.01))
  const plus25 = ['25-29', '30-34', '35-39', '40+'].reduce((s, g) => s + ma(g).persons_wan, 0)
  const plus30 = ['30-34', '35-39', '40+'].reduce((s, g) => s + ma(g).persons_wan, 0)
  check('25 岁及以上 = 1179.6 万，占 87.18%（页面 87.2%）', near(plus25, 1179.6, 0.001) && near((plus25 / 1353) * 100, 87.18, 0.02), `${((plus25 / 1353) * 100).toFixed(2)}%`)
  check('30 岁及以上 = 680.6 万，占 50.30%（页面 50.3%）', near(plus30, 680.6, 0.001) && near((plus30 / 1353) * 100, 50.3, 0.02), `${((plus30 / 1353) * 100).toFixed(2)}%`)
  check('25–29 岁为最大单一年龄组（36.88%）', ma('25-29').persons_wan === Math.max(...cohortMarriageAge.map(r => r.persons_wan)) && near(ma('25-29').share_pct, 36.88, 0.01))
}

console.log('\n[队列] cohort_meta.json')
if (cohortMeta) {
  check('含来源与 3 项 cutoff', Boolean(cohortMeta.source) && Boolean(cohortMeta.cutoff?.cohort_age18) && Boolean(cohortMeta.cutoff?.cohort_marriage_age) && Boolean(cohortMeta.cutoff?.graduates))
  const notes = JSON.stringify(cohortMeta.notes || [])
  check('notes 写明脚本生成、不手工录入', notes.includes('不手工录入') && notes.includes('build_cohort_data.mjs'))
  check('notes 写明 1 对 = 2 人、1353.0 = 2 × 676.5', notes.includes('1 对 = 2 人') && notes.includes('1353.0') && notes.includes('676.5'))
  check('notes 写明 87.18% / 50.30% 与「相关，非因果」', ['87.18%', '50.30%', '非因果'].every(k => notes.includes(k)))
  check('notes 写明不引用未经核实的平均初婚年龄数字', notes.includes('平均初婚年龄'))
}

console.log('')
if (failures.length) {
  console.error(`校验失败：${failures.length} 项未通过（通过 ${passed} 项）`)
  for (const f of failures) console.error(`  - ${f}`)
  process.exit(1)
}
console.log(`全部通过：${passed} 项断言`)
