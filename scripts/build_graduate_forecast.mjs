/**
 * 生成 2026–2045 年「预测的未来每年大学毕业生人数」CSV 与口径说明。
 *
 * 方法（详见 data/employment_graduates_forecast.source.md）：
 * - 队列时滞：本专科毕业生约对应 t−4 年入学的 18 岁队列（含 3 年专科 / 4 年本科 / 专升本，
 *   故用 t−5..t−3 三年 18 岁人口均值平滑单岁抽样噪声）；
 *   研究生毕业生约对应本科 4 年 + 硕士 2–3 年，即 t−6 年为中心的 18 岁队列（t−7..t−5 均值）。
 * - 产出系数：以最后一个实测年 2025 反推 k_u = 本专科毕业生 ÷ avg18(2021)、
 *   k_p = 研究生毕业生 ÷ avg18(2019)，并冻结用于未来（不直接拿毛入学率乘人口）。
 * - 敏感性：系数 ±5%（低/高情景）。
 *
 * 用法：node scripts/build_graduate_forecast.mjs（pnpm data 会在人口投影之后、csv2json 之前调用）
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = resolve(__dirname, '..')
const dataDir = join(rootDir, 'data')

const FIRST_FORECAST_YEAR = 2026
const LAST_FORECAST_YEAR = 2045
const UNDERGRAD_LAG = 4 // t−4 年 18 岁入学队列
const POSTGRAD_LAG = 6 // 本科 4 年 + 硕士 2 年，对应 t−6 年 18 岁队列
const SENSITIVITY = 0.05 // 系数 ±5%

function readCsv(name) {
  const text = readFileSync(join(dataDir, name), 'utf-8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const lines = text.split('\n').filter(l => l.trim() !== '')
  const headers = lines[0].split(',').map(s => s.trim())
  return lines.slice(1).map(line => {
    const cells = line.split(',')
    const row = {}
    headers.forEach((h, i) => {
      const v = (cells[i] ?? '').trim()
      row[h] = v === '' ? null : Number(v)
    })
    return row
  })
}

// 1) 实测毕业生（2000–2025）
const observed = readCsv('employment_graduates.csv')
const gradByYear = new Map(observed.map(r => [r.year, r]))
const LAST_OBSERVED_YEAR = Math.max(...observed.map(r => r.year))
if (LAST_OBSERVED_YEAR + 1 !== FIRST_FORECAST_YEAR) {
  throw new Error(`实测截止年 ${LAST_OBSERVED_YEAR} 与预测起始年 ${FIRST_FORECAST_YEAR} 不衔接`)
}

// 2) 站内全量人口投影（年龄 0–100，单位：人）
const projLines = readFileSync(join(dataDir, 'full_population_projection.csv'), 'utf-8')
  .replace(/^\uFEFF/, '')
  .replace(/\r\n?/g, '\n')
  .trim()
  .split('\n')
const projYears = projLines[0].split(',').slice(1).map(Number)
const age18Row = projLines.slice(1).map(l => l.split(',')).find(cells => Number(cells[0]) === 18)
if (!age18Row) throw new Error('full_population_projection.csv 缺少 18 岁行')

/** y 年 18 岁人口（万人） */
const pop18 = y => {
  const idx = projYears.indexOf(y)
  if (idx < 0) throw new Error(`full_population_projection.csv 缺少年份 ${y}`)
  return Number(age18Row[1 + idx]) / 10000
}

/** 以 centerYear 为中心的相邻 3 个出生队列 18 岁人口均值（万人） */
const avg18 = centerYear => (pop18(centerYear - 1) + pop18(centerYear) + pop18(centerYear + 1)) / 3

/** 某年实测反推的（本专科、研究生）毕业生产出系数 */
const coefficientsOf = year => {
  const g = gradByYear.get(year)
  if (!g) throw new Error(`缺少 ${year} 年实测毕业生`)
  return {
    ku: g.undergrad_graduates_wan / avg18(year - UNDERGRAD_LAG),
    kp: g.postgraduate_graduates_wan / avg18(year - POSTGRAD_LAG),
  }
}

/** 给定系数的预测值（万人） */
const predict = (year, ku, kp) => {
  const undergradCohortYear = year - UNDERGRAD_LAG
  const postgradCohortYear = year - POSTGRAD_LAG
  const undergradCohortWan = avg18(undergradCohortYear)
  const postgradCohortWan = avg18(postgradCohortYear)
  const undergradWan = ku * undergradCohortWan
  const postgradWan = kp * postgradCohortWan
  return {
    year,
    graduates_wan: undergradWan + postgradWan,
    undergrad_graduates_wan: undergradWan,
    postgraduate_graduates_wan: postgradWan,
    graduates_low_wan: (undergradWan + postgradWan) * (1 - SENSITIVITY),
    graduates_high_wan: (undergradWan + postgradWan) * (1 + SENSITIVITY),
    undergrad_cohort_year: undergradCohortYear,
    undergrad_cohort18_wan: undergradCohortWan,
    postgrad_cohort_year: postgradCohortYear,
    postgrad_cohort18_wan: postgradCohortWan,
    undergrad_coefficient_pct: ku * 100,
    postgrad_coefficient_pct: kp * 100,
  }
}

const round2 = v => Math.round(v * 100) / 100
const fixed = coefficientsOf(LAST_OBSERVED_YEAR)
const rows = []
for (let y = FIRST_FORECAST_YEAR; y <= LAST_FORECAST_YEAR; y++) rows.push(predict(y, fixed.ku, fixed.kp))

const header = [
  'year',
  'graduates_wan',
  'undergrad_graduates_wan',
  'postgraduate_graduates_wan',
  'graduates_low_wan',
  'graduates_high_wan',
  'undergrad_cohort_year',
  'undergrad_cohort18_wan',
  'postgrad_cohort_year',
  'postgrad_cohort18_wan',
  'undergrad_coefficient_pct',
  'postgrad_coefficient_pct',
]
const lines = [header.join(',')]
for (const r of rows) {
  lines.push(
    [
      r.year,
      r.graduates_wan.toFixed(2),
      r.undergrad_graduates_wan.toFixed(2),
      r.postgraduate_graduates_wan.toFixed(2),
      r.graduates_low_wan.toFixed(2),
      r.graduates_high_wan.toFixed(2),
      r.undergrad_cohort_year,
      r.undergrad_cohort18_wan.toFixed(2),
      r.postgrad_cohort_year,
      r.postgrad_cohort18_wan.toFixed(2),
      r.undergrad_coefficient_pct.toFixed(2),
      r.postgrad_coefficient_pct.toFixed(2),
    ].join(','),
  )
}
writeFileSync(join(dataDir, 'employment_graduates_forecast.csv'), lines.join('\n') + '\n')

// 3) 回测 2015–2025：
//    A) 固定 2025 系数（即本次预测所用的冻结系数）
//    B) 滚动前 3 年系数（严格样本外：只用 y−3..y−1 的实测反推系数预测 y）
const BACKTEST_START = 2015
const backtest = []
let sumFixed = 0
let sumRolling = 0
for (let y = BACKTEST_START; y <= LAST_OBSERVED_YEAR; y++) {
  const actual = gradByYear.get(y).graduates_wan
  const pFixed = predict(y, fixed.ku, fixed.kp).graduates_wan
  const w = [y - 1, y - 2, y - 3].map(coefficientsOf)
  const rollingKu = w.reduce((s, c) => s + c.ku, 0) / w.length
  const rollingKp = w.reduce((s, c) => s + c.kp, 0) / w.length
  const pRolling = predict(y, rollingKu, rollingKp).graduates_wan
  const eFixed = (pFixed / actual - 1) * 100
  const eRolling = (pRolling / actual - 1) * 100
  sumFixed += Math.abs(eFixed)
  sumRolling += Math.abs(eRolling)
  backtest.push({ year: y, actual, pFixed, eFixed, pRolling, eRolling })
}
const nBack = backtest.length
const mapeFixed = sumFixed / nBack
const mapeRolling = sumRolling / nBack
const recent3 = backtest.slice(-3)
const mapeRecent3 = recent3.reduce((s, r) => s + Math.abs(r.eFixed), 0) / recent3.length
const peak = rows.reduce((best, r) => (r.graduates_wan > best.graduates_wan ? r : best), rows[0])
const getRow = y => rows.find(r => r.year === y)

// 4) 口径说明
const backtestTable = backtest
  .map(
    r =>
      `| ${r.year} | ${r.actual.toFixed(2)} | ${r.pFixed.toFixed(2)} | ${r.eFixed >= 0 ? '+' : ''}${r.eFixed.toFixed(1)}% | ${r.pRolling.toFixed(2)} | ${r.eRolling >= 0 ? '+' : ''}${r.eRolling.toFixed(1)}% |`,
  )
  .join('\n')
const keyYears = [2026, 2030, 2035, 2040, 2045]
  .map(y => {
    const r = getRow(y)
    return `| ${y} | ${r.undergrad_cohort_year}（${r.undergrad_cohort18_wan.toFixed(1)} 万） | ${r.postgrad_cohort_year}（${r.postgrad_cohort18_wan.toFixed(1)} 万） | ${r.graduates_wan.toFixed(2)} | ${r.graduates_low_wan.toFixed(2)}–${r.graduates_high_wan.toFixed(2)} |`
  })
  .join('\n')

const sourceMd = `# 预测的未来每年大学毕业生人数（2026–2045）

数据文件：\`data/employment_graduates_forecast.csv\`（由 \`scripts/build_graduate_forecast.mjs\` 生成，\`pnpm data\` 自动执行）。
实测序列仍见 \`data/employment_graduates.csv\`（2000–2025）；本文件只含 2026 起预测，二者在 2025/2026 衔接。
单位：万人（人口、毕业生）、%（系数）。

## 公式与关键参数

用「对应入学队列人口 × 毕业生产出系数」，**不是**「当年总人口 × 毛入学率」，也不是「当年 18 岁人口 × 毛入学率」。

设 \`avg18(c) = (P18(c−1) + P18(c) + P18(c+1)) / 3\`，其中 \`P18(y)\` 是 \`data/full_population_projection.csv\` 中 y 年 18 岁人口（万人）。
取相邻 3 个出生队列均值，是因为当年本专科毕业生同时来自 3 年制高职、4 年制本科与专升本，覆盖约 3 个相邻出生年；同时可削弱站内单岁投影的抽样起伏。

- **本专科毕业生(t) = k_u × avg18(t−4)**
  - 队列：t−4 年 18 岁入学（2026 年毕业对应 2022 年前后的 18 岁队列，即约 2004 年出生），中心队列再取 ±1 年均值。
  - 系数：以最后一个实测年 2025 反推 \`k_u = 1105.10 ÷ avg18(2021) = ${(fixed.ku * 100).toFixed(2)}%\`（2021 年为中心的 18 岁人口均值 ${avg18(2021).toFixed(2)} 万）。
- **研究生毕业生(t) = k_p × avg18(t−6)**
  - 队列：本科 4 年 + 硕士 2 年（部分 3 年硕/博士夹杂），对应约 t−6 年 18 岁入学队列，中心队列同样取 ±1 年均值；比本专科早约 2 个出生年。
  - 系数：\`k_p = 116.65 ÷ avg18(2019) = ${(fixed.kp * 100).toFixed(2)}%\`（2019 年为中心的 18 岁人口均值 ${avg18(2019).toFixed(2)} 万）。
- **总毕业生(t) = 本专科(t) + 研究生(t)**；低/高敏感性情景 = 基线 × 0.95 / × 1.05（即两个产出系数同比 ±5%）。

### 为什么不用毛入学率当录取率

高等教育毛入学率（2025 年 61.3%）是**高等教育在学人数 ÷ 18–22 岁适龄人口**，分子是所有年龄的在学存量、分母是 5 个年龄的适龄存量；而年度毕业生是从若干入学队列流出的流量。二者分母口径、存量/流量属性都不同，不能直接相乘。
产出系数 k_u ≈ ${(fixed.ku * 100).toFixed(2)}% 高于 61.3%，主要因为分母是单岁队列的 3 年均值（约 5 个适龄年的 1/5 量级）而非 18–22 岁总人口，且分子包含高职 3 年制、专升本等跨队列毕业。
历史上毛入学率从 2015 年 40.0% 升至 2025 年 61.3%，同期 k_u 从 ${(coefficientsOf(2015).ku * 100).toFixed(2)}% 升至 ${(fixed.ku * 100).toFixed(2)}%：两者同向但数值不同。预测假设近年升学/产出比例已趋稳（毛入学率 2024、2025 年增速均约 +0.5 个百分点），因此**冻结 2025 年系数**，而不是让系数继续按历史斜率上升。

## 回测（2015–2025 实测毕业生）

| 年份 | 实测（万） | A 固定 2025 系数预测 | A 误差 | B 滚动前 3 年系数预测（样本外） | B 误差 |
| --- | ---: | ---: | ---: | ---: | ---: |
${backtestTable}

- **A（本次预测所用方法）**：2015–2025 平均绝对百分比误差（MAPE）= **${mapeFixed.toFixed(2)}%**；2023 / 2024 / 2025 年误差分别为 ${recent3.map(r => `${r.eFixed >= 0 ? '+' : ''}${r.eFixed.toFixed(1)}%`).join(' / ')}，近三年 MAPE = **${mapeRecent3.toFixed(2)}%**。早年高估不是队列人口错，而是 2015–2021 年产出系数尚在快速上升（k_u 从 ${(coefficientsOf(2015).ku * 100).toFixed(2)}% 升至 ${(coefficientsOf(2021).ku * 100).toFixed(2)}%）。
- **B（每期只用前 3 年系数，严格样本外）**：MAPE = **${mapeRolling.toFixed(2)}%**，且 11 年全部低估（−6.5% 至 −21.7%），说明「系数逐年上移」才是历史增长的主因之一；2022 年低估 ${backtest.find(r => r.year === 2022).eRolling.toFixed(1)}%，正对应 2021→2022 年 +149.7 万的台阶（高职扩招、专升本与研究生扩招叠加），该结构性断点无法由人口队列解释。
- 2015–2019 年对应的 18 岁队列（2011–2015 年为中心）在站内投影中属于回溯估算段（\`full_population_projection.source.md\` 已注明 1951–2019 为回溯估算，非官方分年龄数据），回测误差也包含这部分队列口径不确定性。

## 预测关键年份与拐点

| 年份 | 本专科队列（18 岁中心年 / 人口） | 研究生队列（18 岁中心年 / 人口） | 基线毕业生（万） | 低–高情景（万） |
| ---: | --- | --- | ---: | --- |
${keyYears}

- **峰值年份：${peak.year} 年，${peak.graduates_wan.toFixed(2)} 万人**（低/高情景峰值同为 ${peak.year} 年，约 ${peak.graduates_low_wan.toFixed(2)}–${peak.graduates_high_wan.toFixed(2)} 万）。拐点紧随其后：${peak.year + 1} 年起转为下降，2040 年降至 ${getRow(2040).graduates_wan.toFixed(2)} 万，2045 年约 ${getRow(2045).graduates_wan.toFixed(2)} 万。
- 驱动来自站内人口投影中 18 岁队列的变化：2012–2017 年出生回升（含 2016–2017 年全面二孩高峰）的回声使 18 岁人口在 2030 年代中期仍处高位，随后随 2018 年起的出生数下滑快速收缩。多年度趋势比单年起伏更可靠。

## 口径与不确定性

- 毕业生定义为《全国教育事业发展统计公报》的**普通、职业本专科毕业生 + 研究生毕业生**（不含成人、网络本专科、自考），与实测序列严格同口径；不是就业工作发布会的「高校毕业生规模」按届预计数。
- 2026 年起为**基于站内人口投影与冻结系数的情景推演**，不是官方预测。关键风险：① 录取/升学比例未必冻结（高职扩招退坡、专升本与研究生招生政策变化、毛入学率继续上行）；② 研究生占比近年持续上升（2025 年已达 9.55%），若继续提高，按 t−6 固定系数会偏低；③ \`full_population_projection.csv\` 的 2026 年后人口本身依赖生育率/死亡率假设，且 2012–2017 年回溯出生队列存在抽样波动；④ 2021→2022 的 149.7 万台阶提醒教育政策断点可带来两位数百分比偏差。
- 后续可改进：按本专科/研究生分学制队列建模、引入招生数与学龄人口净入学率、用官方分年龄人口替换 1951–2019 回溯段、把政策情景做成可调参数。
`
writeFileSync(join(dataDir, 'employment_graduates_forecast.source.md'), sourceMd)

console.log(
  `employment_graduates_forecast.csv: ${rows.length} rows (${FIRST_FORECAST_YEAR}–${LAST_FORECAST_YEAR}), ` +
    `k_u=${(fixed.ku * 100).toFixed(2)}%, k_p=${(fixed.kp * 100).toFixed(2)}%`,
)
console.log(
  `  回测 MAPE：固定2025系数 ${mapeFixed.toFixed(2)}%（近三年 ${mapeRecent3.toFixed(2)}%）；滚动3年样本外 ${mapeRolling.toFixed(2)}%`,
)
console.log(
  `  关键年份：2026 ${getRow(2026).graduates_wan.toFixed(2)} / 2030 ${getRow(2030).graduates_wan.toFixed(2)} / ` +
    `2035 ${getRow(2035).graduates_wan.toFixed(2)} / 2040 ${getRow(2040).graduates_wan.toFixed(2)} 万；` +
    `峰值 ${peak.year} 年 ${peak.graduates_wan.toFixed(2)} 万`,
)
