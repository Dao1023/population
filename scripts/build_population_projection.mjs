/**
 * 生成 data/full_population_projection.csv（1951–2200，age 0–100 单岁人口）。
 *
 * 规则（与前端 usePopulation.simulateTimeline 完全一致的最小实现）：
 * - 2020–2025：直接使用 data/population_age_distribution.csv 的实测/校准列（逐年合计=官方年末总人口）；
 * - 2026–2200：以 2025 年为基准年前推（生育率来自 fertility_rate_forecast.csv，死亡率来自 mortality_rate.csv，
 *   55 岁及以下女性比例 0.5，死亡率每年改善 0.5%）；
 * - 1951–2019：以 2020 年年龄结构为锚点按同一死亡率反推（回溯估算，不是官方实测分年龄数据）。
 *
 * 关键修复：旧文件唯独缺 2021 年列；本脚本输出 1951–2200 连续年份，不再有断点。
 */
import { readFileSync, writeFileSync } from 'fs'
import { join, resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = resolve(__dirname, '..')
const dataDir = join(rootDir, 'data')

function readCsv(name) {
  const text = readFileSync(join(dataDir, name), 'utf-8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const lines = text.split('\n').filter(l => l.trim() !== '')
  const headers = lines[0].split(',').map(s => s.trim())
  return lines.slice(1).map(line => {
    const cells = line.split(',')
    const row = {}
    headers.forEach((h, i) => { const v = (cells[i] ?? '').trim(); row[h] = v === '' ? null : Number(v) })
    return row
  })
}

const dist = readCsv('population_age_distribution.csv')
const ages = dist.map(r => r.age)
const yearCols = Object.keys(dist[0]).filter(k => k !== 'age').map(Number).sort((a, b) => a - b)
const observed = new Map(yearCols.map(y => [y, dist.map(r => r[y])]))
const baseYear = Math.max(...yearCols) // 2025
const basePop = observed.get(baseYear)
if (ages.length !== 101 || ages[0] !== 0 || ages[100] !== 100) throw new Error('年龄序列必须是 0–100')

const fert = new Map(readCsv('fertility_rate_forecast.csv').map(r => [Number(r.year), Number(r.fertility_rate)]))
const mort = new Map(readCsv('mortality_rate.csv').map(r => [Number(r.age), Number(r.mortality_rate)]))
const improve = year => Math.pow(1 - 0.005, year - baseYear)

function forward(pop0) {
  const pop = [...pop0]
  const out = new Map()
  for (let year = baseYear + 1; year <= 2200; year++) {
    const fr = fert.get(year) ?? 0.7
    const fertile = pop.reduce((s, v, i) => s + (ages[i] >= 15 && ages[i] <= 49 ? v : 0), 0)
    const newborns = Math.round(fertile * 0.5 * fr / 35)
    for (let i = pop.length - 1; i > 0; i--) pop[i] = pop[i - 1]
    pop[0] = newborns
    const factor = improve(year)
    for (let i = 0; i < pop.length; i++) {
      pop[i] = Math.round(pop[i] * (1 - (mort.get(ages[i]) || 0) * factor))
    }
    out.set(year, [...pop])
  }
  return out
}

function backward(popStart, startYear, fromYear) {
  const pop = [...popStart]
  const out = new Map()
  const lastIdx = pop.length - 1
  for (let year = fromYear; year >= startYear; year--) {
    const yearsBack = fromYear - year // 2020 → 2019 为 1? 与旧实现一致时从 base-1 起算 yearsBack=0
    // 与 usePopulation 旧回溯保持一致：baseYear-1 时 yearsBack=0
    const w = (fromYear - 1 - year) > 0 ? 1 / Math.pow(1 - 0.005, fromYear - 1 - year) : 1
    const prev = new Array(pop.length).fill(0)
    for (let i = 0; i < lastIdx; i++) {
      const baseMort = mort.get(ages[i + 1]) || 0
      const eff = Math.min(baseMort * w, 1)
      const surv = 1 - eff
      prev[i] = surv > 0 ? Math.round(pop[i + 1] / surv) : 0
    }
    prev[lastIdx] = 0
    pop.splice(0, pop.length, ...prev)
    out.set(year, [...pop])
  }
  return out
}

const histBaseYear = Math.min(...yearCols) // 2020
const backwardMap = backward(observed.get(histBaseYear), 1951, histBaseYear - 1)
const futureMap = forward(basePop)

const outYears = []
for (let y = 1951; y <= 2200; y++) outYears.push(y)
const lines = [['age', ...outYears].join(',')]
for (let i = 0; i < ages.length; i++) {
  const vals = outYears.map(y => {
    if (observed.has(y)) return observed.get(y)[i]
    if (backwardMap.has(y)) return backwardMap.get(y)[i]
    if (futureMap.has(y)) return futureMap.get(y)[i]
    throw new Error(`missing ${y}`)
  })
  lines.push([ages[i], ...vals].join(','))
}
writeFileSync(join(dataDir, 'full_population_projection.csv'), lines.join('\n') + '\n')
console.log(`full_population_projection.csv: ${ages.length} ages × ${outYears.length} years (${outYears[0]}–${outYears.at(-1)}), 2021 included`)
for (const y of [2020, 2021, 2022, 2023, 2024, 2025, 2026, 2030]) {
  const arr = observed.has(y) ? observed.get(y) : (futureMap.get(y) || [])
  console.log(`  ${y}: ${(arr.reduce((a, b) => a + b, 0) / 10000).toFixed(0)} 万`)
}
