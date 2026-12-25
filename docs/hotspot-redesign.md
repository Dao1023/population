# 消费热点指数重做

![新版消费热点指数（默认视图）](hotspot-redesign-preview.png)

## 原版乱在哪

- 11 个品类同时画 11 条平滑折线，默认全部开启；图例要横向滚动，颜色和走势都很接近，肉眼分不出谁是谁。
- 纵轴是「加权人口数」的绝对量，单位在「万 / 亿」间跳，不是可比指数。2020 年最高（大学费 6280 万）和最低（养老院 837 万）相差 7.5 倍，小品类被压成贴底的直线。没有 2020=100 基准，也没有峰值标注，读者没法判断「现在算高还是低」。
- 「消费热点中心年龄」和主图抢位置：11 个中心年龄滑块 + 共享 σ 滑块 + 11 个勾选开关默认全展开，参数面板比图还抢眼；页面上没有任何口径说明。
- 每次滑块输入都要对 250 年 × 101 岁 × 11 品类重新算 `Math.exp`（277,750 次），才得到图上的每个点。

## 新版怎么看

1. **主图是「品类 × 年份」热力矩阵**：行 = 11 个品类（按中心年龄从小到大排，行名带年龄），列 = 年份（跟着页面全局时间窗口，默认 2000–2100），格子颜色 = 2020=100 指数，配连续色带。横向看一行的兴衰，纵向看同一年谁最热；下面一句自动写出的 `公寓 1996 → … → 养老院 2073` 把「年龄越大，峰值年份越晚」的规律点出来。
2. **默认只突出核心品类「婚房」**：下面是一张单品类折线 + 一条 `2020 = 100` 基准虚线 + 峰值点 + 当前年份竖线 + 灰色虚线「总人口指数」参照；标题写全期峰值（2001 年 · 104）和 2020 年值。点任意热力格子或品类胶囊即可切换。
3. **模型参数收进折叠的 `<details>`**：σ、11 个中心年龄、显示开关和全选/全不选，默认不占版面；展开后写明「中心年龄和 σ 是模型假设，不是实测消费数据」。
4. **口径写清**：
   - `权重_i(a; c, σ) = exp(−½((a−c)/σ)²)`
   - `热度_t(c) = Σ_a 人口_t(a) × 权重_i(a; c, σ)`
   - `指数_t(c) = 热度_t(c) ÷ 热度_2020(c) × 100`（2020 年该品类 = 100）
   页面底部 `SourceNote` 的「数据来源 / 口径 / 时点」三行同时展示。`全期峰值` 用 1951–2200 全序列算，图上的 `区间峰值` 按当前窗口算。
5. **计算量**：每个品类只对 101 个年龄算一次 `exp` 权重（`Float64Array`，共 11×101≈1,111 次，不再乘 250 年），再对 250 年逐年点积；`HOTSPOT_BASE_YEAR = 2020`。热力图 option 和详情 option 都是 `web/src/lib/hotspotOptions.js` 的纯函数。

## 改动

- `web/src/lib/hotspotOptions.js`（新）：热力矩阵 + 单品类详情 option 纯函数，`HOTSPOT_BASE_YEAR` / `HOTSPOT_CORE`。
- `web/src/components/population/HotspotChart.vue`：全新信息架构（热力矩阵、品类胶囊、详情折线、折叠模型参数、SourceNote）。
- `web/src/composables/usePopulation.js`：热点数据改为 2020=100 指数，权重预计算，带 `peakYear/peakValue`。
- `web/src/pages/PopulationPage.vue`：合并原两块 panel，传 `populationIndex/currentYear/hotspots/sigma`。
- `web/src/lib/echarts.js`：按需注册 `HeatmapChart`。
- `web/package.json`、`web/pnpm-workspace.yaml`：本机 Node 24/pnpm 的 Vite config 加载与 node-linker 兼容（`--configLoader native`、`nodeLinker: hoisted`）。

## 验证

- `cd web && pnpm install && pnpm build` 通过（vite 8.0.10，642 modules，built in 775ms；只有既有的大 chunk 警告）。
- 用构建产物 preview + 浏览器实测：初始默认「婚房 31 岁」；点品类胶囊切到「医疗 60 岁」；点热力格子切到「大学费 51 岁」；展开「模型参数」显示 σ 滑块与 11 个中心年龄；σ 1→2 后数值重算；全不选显示空态，全选恢复；无 JS 报错。截图见 `docs/hotspot-redesign-preview.png`。
