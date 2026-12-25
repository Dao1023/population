# 分年龄段人口与抚养比（2020–2025）

数据文件：`data/population_age_structure_annual.csv`
单位：万人；比重、抚养比为 %。字段：`year,total_pop_wan,age0_14_wan,age0_14_pct,age15_64_wan,age15_64_pct,age65plus_wan,age65plus_pct,total_dependency_pct,child_dependency_pct,old_dependency_pct`

## 来源

国家统计局《中国统计年鉴 2026》表 2-4「人口年龄结构和抚养比」。
- 年鉴栏目页：https://www.stats.gov.cn/sj/ndsj/2026/indexch.htm
- 表图：https://www.stats.gov.cn/sj/ndsj/2026/html/C02-04.jpg

各年数据逐行照录，分项相加与表内总人口一致。2020 年为第七次全国人口普查数据；其余年份为年度人口抽样调查推算数（年鉴表下注）。

## 核对

- 2020：141212 万人；0–14 岁 25277 万人（17.9%）、15–64 岁 96871 万人（68.6%）、65+ 19064 万人（13.5%）
- 2025：140489 万人；0–14 岁 21276 万人（15.1%）、15–64 岁 96848 万人（68.9%）、65+ 22365 万人（15.9%）
- 2021–2025 总人口与 `data/population_total_annual.csv` 同源同值。

## 口径

年末人口、全国大陆口径，不含港澳台。年鉴 2026 访问日期 2026-12-25；年鉴页面未标注具体发布日，引用时以「中国统计年鉴 2026」为准。
