/**
 * 生成「毕业去向与回报」专题的 CSV + destinations_meta.json。
 * 所有数值均为 2026-12-29 联网核实的官方/权威原文数值，逐项出处见各 *.source.md。
 * 用法：node scripts/build_destinations_data.mjs
 */
import { writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dataDir = resolve(__dirname, '..', 'data')

function writeCsv(name, headers, rows) {
  const lines = [headers.join(',')]
  for (const row of rows) {
    lines.push(
      headers
        .map(h => {
          const v = row[h]
          return v === null || v === undefined ? '' : String(v)
        })
        .join(','),
    )
  }
  writeFileSync(join(dataDir, name), lines.join('\n') + '\n', 'utf-8')
  console.log(`${name}: ${rows.length} 行`)
}

/* ------------------------------------------------------------------ 1. 毕业去向分流结构（北大 CCGES 2025） */
// 岳昌君、管雨婷、闫思宇《2025年全国高校毕业生就业状况的调查分析》，
// 《高等教育研究》2025 年第 11 期，第 9–24 页（公众号 2026-05-01 刊发）。
// 原文：毕业去向落实率 70.4%；单位就业 38.0%；国内升学 21.9%；出国出境 1.9%；
//      灵活就业 8.7%；未落实 29.6%。有效问卷 32247 份。
// 「继续深造」= 国内升学 + 出国出境 = 23.8%（原文正文未直接写 23.8%，为两项合并）。
const survey = [
  {
    year: 2025,
    sample_size: 32247,
    implementation_rate_pct: 70.4,
    unit_employment_pct: 38.0,
    domestic_study_pct: 21.9,
    abroad_study_pct: 1.9,
    further_study_pct: 23.8,
    flexible_employment_pct: 8.7,
    unplaced_pct: 29.6,
  },
]
writeCsv(
  'destinations_survey.csv',
  [
    'year',
    'sample_size',
    'implementation_rate_pct',
    'unit_employment_pct',
    'domestic_study_pct',
    'abroad_study_pct',
    'further_study_pct',
    'flexible_employment_pct',
    'unplaced_pct',
  ],
  survey,
)

/* ------------------------------------------------------------------ 2. 考研：报名人数 vs 硕士招生 */
// 报名人数：教育部（2026 年 343 万，2025-11-24；2025 年 388 万；2024 年 438 万；2023 年 474 万；2022 年 457 万；2021 年 377 万）
// 硕士招生：教育部历年《全国教育事业发展统计公报》（2025 123.68、2024 118.57、2023 114.84、2022 110.35、2021 105.07 万）
const postgrad = [
  { year: 2021, exam_registrants_wan: 377, master_admissions_wan: 105.07 },
  { year: 2022, exam_registrants_wan: 457, master_admissions_wan: 110.35 },
  { year: 2023, exam_registrants_wan: 474, master_admissions_wan: 114.84 },
  { year: 2024, exam_registrants_wan: 438, master_admissions_wan: 118.57 },
  { year: 2025, exam_registrants_wan: 388, master_admissions_wan: 123.68 },
  { year: 2026, exam_registrants_wan: 343, master_admissions_wan: null },
]
writeCsv(
  'destinations_postgrad.csv',
  ['year', 'exam_registrants_wan', 'master_admissions_wan'],
  postgrad,
)

/* ------------------------------------------------------------------ 3. 国考：招录计划、过审、参考 */
// 2026 年度：招录 38119 人（3.81 万）、过审 371.8 万、实际参考 283.1 万、
//            市（地）级及以下机构主要招录应届高校毕业生约 2.6 万个计划（占 68% 以上）。
// 2025 年度：招录 39721 人（3.97 万）、过审 341.6 万、参考 258.6 万。
// 2024 年度：招录 39561 人（3.96 万）、过审 303.3 万、参考 225.2 万。
// 2023 年度：招录 37100 人（3.71 万）、过审 259.77 万、参考 152.2 万。
const civil = [
  { exam_year: 2023, plan_wan: 3.71, qualified_wan: 259.77, actual_examinees_wan: 152.2, fresh_grad_plan_wan: null },
  { exam_year: 2024, plan_wan: 3.96, qualified_wan: 303.3, actual_examinees_wan: 225.2, fresh_grad_plan_wan: null },
  { exam_year: 2025, plan_wan: 3.97, qualified_wan: 341.6, actual_examinees_wan: 258.6, fresh_grad_plan_wan: null },
  { exam_year: 2026, plan_wan: 3.81, qualified_wan: 371.8, actual_examinees_wan: 283.1, fresh_grad_plan_wan: 2.6 },
]
writeCsv(
  'destinations_civil_service.csv',
  ['exam_year', 'plan_wan', 'qualified_wan', 'actual_examinees_wan', 'fresh_grad_plan_wan'],
  civil,
)

/* ------------------------------------------------------------------ 4. 出国留学 / 留学回国 */
// 2025 年度：出国留学人员 57.06 万，留学回国 53.56 万（教育部留学服务中心，2026-04-10）。
// 2024 年度：留学回国 49.5 万（教育部，2025-12-11，同比 +19.1%，较 2023 增加 7.94 万）。
// 2023 年度：留学回国 = 49.5 − 7.94 = 41.56 万（由官方同比差反推）。
// 2024 / 2023 年出国留学人数未找到同口径官方发布，留空。
const abroad = [
  { year: 2023, students_abroad_wan: null, returned_wan: 41.56 },
  { year: 2024, students_abroad_wan: null, returned_wan: 49.5 },
  { year: 2025, students_abroad_wan: 57.06, returned_wan: 53.56 },
]
writeCsv('destinations_study_abroad.csv', ['year', 'students_abroad_wan', 'returned_wan'], abroad)

/* ------------------------------------------------------------------ 5. 麦可思：毕业半年后月收入（2021–2025 届） */
// 《中国大学生就业报告》（就业蓝皮书）历年；2025 届数据出自《2026年中国大学生就业报告》（2026-06-11）。
// 2025 届本科 6435 元、高职 4882 元；较 2021 届实际（剔除价格因素）涨幅 7.7% / 5.8%（麦可思口径）。
const salary = [
  { cohort_year: 2021, undergraduate_monthly_yuan: 5833, vocational_monthly_yuan: 4505 },
  { cohort_year: 2022, undergraduate_monthly_yuan: 5990, vocational_monthly_yuan: 4595 },
  { cohort_year: 2023, undergraduate_monthly_yuan: 6050, vocational_monthly_yuan: 4683 },
  { cohort_year: 2024, undergraduate_monthly_yuan: 6199, vocational_monthly_yuan: 4775 },
  { cohort_year: 2025, undergraduate_monthly_yuan: 6435, vocational_monthly_yuan: 4882 },
]
writeCsv(
  'destinations_salary.csv',
  ['cohort_year', 'undergraduate_monthly_yuan', 'vocational_monthly_yuan'],
  salary,
)

/* ------------------------------------------------------------------ 6. 统计局 2025 城镇单位分行业年平均工资 */
// 国家统计局《2025年城镇单位就业人员年平均工资情况》（2026-05-15）。
// 非私营单位 19 个行业门类 + 合计；私营单位 18 个行业门类 + 合计（无公共管理行业）。
const wagesRaw = [
  ['合计', 129441, 71590],
  ['农林牧渔业', 74424, 46552],
  ['采矿业', 143361, 79169],
  ['制造业', 113594, 76055],
  ['电力热力燃气及水生产和供应业', 160897, 66451],
  ['建筑业', 92036, 66275],
  ['批发和零售业', 135749, 69622],
  ['交通运输仓储和邮政业', 133981, 73133],
  ['住宿和餐饮业', 62461, 55123],
  ['信息传输软件和信息技术服务业', 248752, 128166],
  ['金融业', 211164, 140451],
  ['房地产业', 89679, 53338],
  ['租赁和商务服务业', 110162, 68919],
  ['科学研究和技术服务业', 182064, 83560],
  ['水利环境和公共设施管理业', 70172, 49527],
  ['居民服务修理和其他服务业', 70226, 52059],
  ['教育', 133539, 63908],
  ['卫生和社会工作', 146266, 75631],
  ['文化体育和娱乐业', 129447, 64015],
  ['公共管理社会保障和社会组织', 119465, null],
]
const wages = wagesRaw.map(([industry, np, p]) => ({
  industry,
  non_private_yuan: np,
  private_yuan: p,
}))
writeCsv('destinations_wages.csv', ['industry', 'non_private_yuan', 'private_yuan'], wages)

/* ------------------------------------------------------------------ 7. 元数据 */
const meta = {
  source:
    '北京大学教育经济研究所「全国高校毕业生就业状况调查」（《高等教育研究》2025 年第 11 期）；教育部《全国教育事业发展统计公报》与研考报名人数发布；国家公务员局年度考录数据（媒体转引）；教育部留学服务中心 2026 中国留学论坛；麦可思《中国大学生就业报告》（2021–2026 各版就业蓝皮书）；国家统计局《2025 年城镇单位就业人员年平均工资情况》（2026-05-15）',
  cutoff: {
    destinations_survey: '2025 届（2025 年调查，2026-05-01 刊发）',
    destinations_postgrad: '考研报名 2021–2026；硕士招生 2021–2025',
    destinations_civil_service: '2023–2026 年度国考',
    destinations_study_abroad: '2023–2025 年度（出国留学仅 2025 年官方数）',
    destinations_salary: '2021–2025 届毕业半年后',
    destinations_wages: '2025 年',
  },
  notes: [
    '北大 CCGES 是抽样调查（2025 年有效问卷 32247 份，25 个省份 61 所高校），口径为「毕业去向落实率」（含升学、灵活就业），不是官方逐年统计序列；不能把各项比例乘以 1221.75 万（2025 年统计公报毕业生数）当作实测人数。',
    '原调查「继续深造」未直接给出 23.8%，为「国内升学 21.9% + 出国出境 1.9%」合并；单位就业 38.0% 较 2023 年高 3.2 个百分点、较 2021 年高 5.9 个百分点。',
    '考研报名人数含往届生、二战考生，不等于应届毕业生子集；硕士招生含推免生、非全日制，不能拿报名 ÷ 招生或报名 ÷ 毕业生数当作「应届考研率 / 上岸率」。',
    '国考过审人数含往届生、在职人员；「约 2.6 万个计划面向应届高校毕业生」为 2026 年度市（地）级及以下机构招录安排（占总计划 68% 以上）；过审/招录 ≠ 应届生考公率。',
    '麦可思「毕业半年后月收入」是毕业半年后月均现金收入（抽样跟踪评价），2025 届本科 6435 元、高职 4882 元；较 2021 届实际涨幅 7.7% / 5.8% 为麦可思剔除价格因素口径，名义涨幅为 +10.3% / +8.4%。与统计局「城镇单位年平均工资」口径不同，不可相减算「教育溢价」。',
    '国家统计局工资为城镇非私营/私营单位就业人员年平均工资（全年劳动报酬，含奖金、津补贴及个人缴纳的社保公积金），统计范围为城镇 5 人及以上法人单位，不含个体工商户和自由职业者；2025 年非私营 129441 元（名义 +4.3%、实际 +4.2%），私营 71590 元（名义 +3.0%、实际 +2.9%）。',
  ],
  files: {
    'destinations_survey.csv': [
      'year',
      'sample_size',
      'implementation_rate_pct',
      'unit_employment_pct',
      'domestic_study_pct',
      'abroad_study_pct',
      'further_study_pct',
      'flexible_employment_pct',
      'unplaced_pct',
    ],
    'destinations_postgrad.csv': ['year', 'exam_registrants_wan', 'master_admissions_wan'],
    'destinations_civil_service.csv': ['exam_year', 'plan_wan', 'qualified_wan', 'actual_examinees_wan', 'fresh_grad_plan_wan'],
    'destinations_study_abroad.csv': ['year', 'students_abroad_wan', 'returned_wan'],
    'destinations_salary.csv': ['cohort_year', 'undergraduate_monthly_yuan', 'vocational_monthly_yuan'],
    'destinations_wages.csv': ['industry', 'non_private_yuan', 'private_yuan'],
  },
}
writeFileSync(join(dataDir, 'destinations_meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf-8')
console.log('destinations_meta.json 已生成')
