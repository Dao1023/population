/**
 * 生成「队列联动：教育—婚育」专题的 CSV + cohort_meta.json。
 * - cohort_age18.csv：从站内 data/full_population_projection.csv 取 18 岁人口（2000–2045，万人）。
 * - cohort_marriage_age.csv：民政部《2025 年民政事业发展统计公报》图 12 结婚登记人口年龄分布（人数，万人）。
 * 用法：node scripts/build_cohort_data.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dataDir = resolve(__dirname, '..', 'data')

const FIRST_YEAR = 2000
const LAST_YEAR = 2045

/* ------------------------------------------------------------------ 1. 18 岁人口（万人） */
const projText = readFileSync(join(dataDir, 'full_population_projection.csv'), 'utf-8')
  .replace(/^\uFEFF/, '')
  .replace(/\r\n?/g, '\n')
  .trim()
const projLines = projText.split('\n')
const projYears = projLines[0].split(',').slice(1).map(Number)
const age18Cells = projLines
  .slice(1)
  .map(l => l.split(','))
  .find(cells => Number(cells[0]) === 18)
if (!age18Cells) throw new Error('full_population_projection.csv 缺少 18 岁行')

const age18Lines = ['year,age18_pop_wan']
const age18 = []
for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
  const idx = projYears.indexOf(y)
  if (idx < 0) throw new Error(`full_population_projection.csv 缺少年份 ${y}`)
  const wan = Math.round((Number(age18Cells[1 + idx]) / 10000) * 100) / 100
  age18.push({ year: y, age18_pop_wan: wan })
  age18Lines.push(`${y},${wan.toFixed(2)}`)
}
writeFileSync(join(dataDir, 'cohort_age18.csv'), age18Lines.join('\n') + '\n', 'utf-8')
console.log(`cohort_age18.csv: ${age18.length} 行（${FIRST_YEAR}–${LAST_YEAR}）`)

/* ------------------------------------------------------------------ 2. 2025 年结婚登记年龄结构 */
// 民政部《2025 年民政事业发展统计公报》（2026-09-30）图 12：
// 20~24 岁 173.4 万人、25~29 岁 499.0 万、30~34 岁 290.0 万、35~39 岁 156.0 万、40 岁以上 234.6 万。
// 合计 1353.0 万人 = 2 × 676.5 万对（结婚登记人数，1 对 = 2 人）。
const marriageAgeRaw = [
  ['20-24', 173.4],
  ['25-29', 499.0],
  ['30-34', 290.0],
  ['35-39', 156.0],
  ['40+', 234.6],
]
const totalPersons = Math.round(marriageAgeRaw.reduce((s, [, v]) => s + v, 0) * 10) / 10
if (Math.abs(totalPersons - 1353.0) > 0.001) throw new Error(`年龄分组合计 ${totalPersons} ≠ 1353.0`)
const marriageAgeLines = ['age_group,persons_wan,share_pct']
for (const [group, persons] of marriageAgeRaw) {
  const share = Math.round((persons / totalPersons) * 10000) / 100
  marriageAgeLines.push(`${group},${persons.toFixed(1)},${share.toFixed(2)}`)
}
writeFileSync(join(dataDir, 'cohort_marriage_age.csv'), marriageAgeLines.join('\n') + '\n', 'utf-8')
console.log(`cohort_marriage_age.csv: ${marriageAgeRaw.length} 行，合计 ${totalPersons} 万人`)

/* ------------------------------------------------------------------ 3. 元数据 */
const meta = {
  source:
    '站内 data/full_population_projection.csv（国家统计局人口普查与年度人口数据校准 + 站内人口投影）；民政部《2025 年民政事业发展统计公报》（2026-09-30）图 12；教育部《全国教育事业发展统计公报》与本站毕业生预测',
  cutoff: {
    cohort_age18: '2000–2045（2020–2025 与官方分年龄人口校准，2000–2019 为回溯估算，2026 年后为站内投影）',
    cohort_marriage_age: '2025 年',
    graduates: '2000–2025 实测；2026–2045 本站预测',
  },
  notes: [
    'cohort_age18.csv 由 scripts/build_cohort_data.mjs 从 full_population_projection.csv 的 18 岁行（单位：人）÷ 10000 得到，保留两位小数，不手工录入。',
    '18 岁人口不是「高校毕业生」：毕业生还取决于升学率（2025 年高等教育毛入学率 61.3%）、招生计划与出国/辍学分流；本站 2026–2045 毕业生预测按 t−4（本专科）/ t−6（研究生）18 岁人口 3 年均值 × 2025 年冻结系数推演，非官方预测。',
    '2025 年结婚登记年龄结构为「人数」（万人，1 对 = 2 人），不是「对数」：合计 1353.0 万人 = 2 × 676.5 万对；来源为民政部公报图 12，不含港澳台。',
    '25 岁及以上占比 = (499.0 + 290.0 + 156.0 + 234.6) ÷ 1353.0 = 87.18%；30 岁及以上占比 = (290.0 + 156.0 + 234.6) ÷ 1353.0 = 50.30%。',
    '教育—婚育只做同期并置（时间对齐）与「相关，非因果」标注：不引用未经核实的平均初婚年龄数字，不画因果箭头，不做生育率因果推断。',
  ],
  files: {
    'cohort_age18.csv': ['year', 'age18_pop_wan'],
    'cohort_marriage_age.csv': ['age_group', 'persons_wan', 'share_pct'],
  },
}
writeFileSync(join(dataDir, 'cohort_meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf-8')
console.log('cohort_meta.json 已生成')
