<script setup>
import { computed, onMounted } from 'vue'
import { useCohortData } from '../composables/useCohortData.js'
import SupplyCohortChart from '../components/cohort/SupplyCohortChart.vue'
import MarriageAgeChart from '../components/cohort/MarriageAgeChart.vue'
import EnrollmentRateChart from '../components/employment/EnrollmentRateChart.vue'
import SourceNote from '../components/ui/SourceNote.vue'

const {
  age18,
  marriageAge,
  meta,
  graduates,
  forecast,
  loading,
  error,
  ensureLoaded,
  supplySummary,
  marriageSummary,
  kpis,
} = useCohortData()

const TONE_CLASS = {
  primary: 'text-[#2563eb]',
  purple: 'text-[#7c3aed]',
  neutral: 'text-[#0f172a]',
  warning: 'text-[#d97706]',
  teal: 'text-[#0d9488]',
  danger: 'text-[#dc2626]',
}

const AGE_COLORS = ['#f59e0b', '#2563eb', '#7c3aed', '#0ea5e9', '#94a3b8']

const headline = computed(() => {
  const s = supplySummary.value
  if (!s) return '把毕业生放回人口链：出生队列 → 18 岁人口 → 高校毕业生 → 结婚登记年龄结构'
  return `${s.agePeakFc.year} 年 18 岁人口回升至 ${s.agePeakFc.age18_pop_wan.toFixed(1)} 万；毕业生按队列推演于 ${s.gradPeak.year} 年见顶 ${s.gradPeak.graduates_wan.toFixed(2)} 万`
})

const sourceText = computed(
  () =>
    meta.value?.source ||
    '站内 full_population_projection.csv；教育部全国教育事业发展统计公报与本站毕业生预测；民政部《2025 年民政事业发展统计公报》图 12',
)

const asOfText = computed(() => {
  const c = meta.value?.cutoff
  if (!c) {
    return '18 岁人口 2000–2045（2026 年后为站内人口投影）；毕业生 2000–2025 实测、2026–2045 预测；结婚登记年龄结构为 2025 年'
  }
  return `18 岁人口 ${c.cohort_age18}；毕业生 ${c.graduates}；结婚登记年龄结构 ${c.cohort_marriage_age}`
})

const caliberText = computed(
  () =>
    '18 岁人口取自站内 full_population_projection.csv 的 18 岁行（÷10000 得万人，脚本生成、不手工录入），2020–2025 与官方分年龄人口校准、2000–2019 为回溯估算、2026 年后为站内人口投影（非官方预测）。高校毕业生 2000–2025 为统计公报实测「普通、职业本专科 + 研究生毕业生」，2026–2045 为本站按 t−4（本专科）/ t−6（研究生）18 岁队列均值 × 2025 年冻结产出系数推演（非官方预测），18 岁人口不等于毕业生，实际还受升学率、招生计划与出国分流影响。结婚登记年龄结构为民政部《2025 年民政事业发展统计公报》图 12 的「人数」（万人，1 对 = 2 人，合计 1353.0 万 = 2 × 676.5 万对），不是对数，不含港澳台，公报未单列 20 岁以下；25 岁及以上占比 = 1179.6 ÷ 1353.0 = 87.18%，30 岁及以上 = 680.6 ÷ 1353.0 = 50.30%。本页只做时间并置与「相关，非因果」标注：不画因果箭头，不引用未经核实的平均初婚年龄数字，不做生育率因果推断。',
)

onMounted(() => {
  ensureLoaded().catch(() => {})
})

function retry() {
  ensureLoaded().catch(() => {})
}
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <!-- 标题区 -->
    <header class="pb-5 pt-9">
      <p class="kick"><i class="block h-1 w-1 rounded-full bg-[#2563eb]"></i>队列</p>
      <h1 class="mt-4 text-3xl font-bold tracking-tight text-[#0f172a]">队列联动：教育—婚育</h1>
      <p class="mt-2 text-sm text-[#64748b]">{{ headline }}</p>
      <p class="mt-1 text-[11.5px] text-[#94a3b8]">
        同一批人往前走：18 岁人口 → 高校毕业生 → 结婚登记年龄结构。只做时间并置，<b class="font-semibold text-[#64748b]">相关，非因果</b>
      </p>
    </header>

    <!-- 加载态 -->
    <div v-if="loading" class="space-y-4" aria-busy="true" aria-live="polite">
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div
          v-for="i in 5"
          :key="i"
          class="panel animate-pulse p-4"
          :class="i === 5 ? 'col-span-2 lg:col-span-1' : ''"
        >
          <div class="h-3 w-20 rounded bg-[#eef2f7]"></div>
          <div class="mt-3 h-7 w-24 rounded bg-[#eef2f7]"></div>
          <div class="mt-2 h-2.5 w-28 rounded bg-[#f1f5f9]"></div>
        </div>
      </div>
      <div class="panel h-[460px] animate-pulse"></div>
      <div class="panel h-[300px] animate-pulse"></div>
      <div class="panel h-[360px] animate-pulse"></div>
      <p class="text-center text-xs text-[#94a3b8]">正在加载队列数据…</p>
    </div>

    <!-- 错误态 -->
    <div v-else-if="error" class="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span class="text-sm font-medium text-[#dc2626]">数据加载失败</span>
      <span class="max-w-md break-words text-xs text-[#94a3b8]">{{ error }}</span>
      <button class="btn btn-primary btn-sm" @click="retry">重试</button>
    </div>

    <div v-else class="space-y-4">
      <!-- KPI -->
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div
          v-for="k in kpis"
          :key="k.key"
          class="panel p-4"
          :class="k.wide ? 'col-span-2 lg:col-span-1' : ''"
        >
          <p class="text-[11.5px] text-[#64748b]">{{ k.label }}</p>
          <p class="mt-2 flex items-baseline gap-1">
            <span class="text-[26px] font-bold leading-none tabular-nums" :class="TONE_CLASS[k.tone]">{{ k.value }}</span>
            <span class="text-[11.5px] text-[#94a3b8]">{{ k.unit }}</span>
          </p>
          <p class="mt-2 text-[11px] leading-snug text-[#94a3b8]">{{ k.note }}</p>
        </div>
      </div>

      <!-- 1. 18 岁人口 vs 高校毕业生 -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 class="text-base font-semibold text-[#0f172a]">18 岁人口 vs 高校毕业生：供给拐点</h2>
          <span class="text-[11px] text-[#94a3b8]">2010–2045 · 单位：万人 · 实线实测 / 虚线预测</span>
        </div>
        <SupplyCohortChart
          :age18="age18"
          :graduates="graduates"
          :forecast="forecast"
          :height="380"
          class="mt-2"
        />

        <div v-if="supplySummary" class="mt-2 grid gap-2 sm:grid-cols-3">
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">18 岁人口 · {{ supplySummary.age2030.year }} 年（推演段高点）</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#0d9488]">{{ supplySummary.age2030.age18_pop_wan.toFixed(1) }}</span>
              <span class="text-[11px] text-[#94a3b8]">万人</span>
            </p>
            <p class="mt-1 text-[10.5px] text-[#94a3b8]">2010 年 {{ supplySummary.ageMaxAll.age18_pop_wan.toFixed(1) }} 万 · 2025 年 {{ supplySummary.age2025.age18_pop_wan.toFixed(1) }} 万</p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">高校毕业生 · {{ supplySummary.gradPeak.year }} 年峰值（预测）</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#d97706]">{{ supplySummary.gradPeak.graduates_wan.toFixed(2) }}</span>
              <span class="text-[11px] text-[#94a3b8]">万人</span>
            </p>
            <p class="mt-1 text-[10.5px] text-[#94a3b8]">2025 年实测 {{ supplySummary.lastGrad.graduates_wan.toFixed(2) }} 万 · 滞后 18 岁高点约 {{ supplySummary.peakLagYears }} 年</p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">18 岁人口 · {{ supplySummary.age2039.year }} 年</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[17px] font-bold leading-none tabular-nums text-[#0d9488]">{{ supplySummary.age2039.age18_pop_wan.toFixed(1) }}</span>
              <span class="text-[11px] text-[#94a3b8]">万人</span>
            </p>
            <p class="mt-1 text-[10.5px] text-[#94a3b8]">较 2030 年高点回落 {{ ((1 - supplySummary.age2039.age18_pop_wan / supplySummary.age2030.age18_pop_wan) * 100).toFixed(1) }}% · 2045 年 {{ supplySummary.ageMinFc.age18_pop_wan.toFixed(1) }} 万</p>
          </div>
        </div>

        <p v-if="supplySummary" class="mt-2 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">数字结论：</b>站内人口投影里，18 岁人口 2025 年 {{ supplySummary.age2025.age18_pop_wan.toFixed(1) }} 万，{{ supplySummary.age2030.year }} 年回升至
          <b class="text-[#334155]">{{ supplySummary.age2030.age18_pop_wan.toFixed(1) }} 万</b>（2026–2045 推演段高点，仍低于 2010 年的 {{ supplySummary.ageMaxAll.age18_pop_wan.toFixed(1) }} 万），随后回落至 {{ supplySummary.age2039.year }} 年
          <b class="text-[#334155]">{{ supplySummary.age2039.age18_pop_wan.toFixed(1) }} 万</b>；高校毕业生 2025 年实测 {{ supplySummary.lastGrad.graduates_wan.toFixed(2) }} 万，本站预测在
          <b class="text-[#334155]">{{ supplySummary.gradPeak.year }} 年见顶 {{ supplySummary.gradPeak.graduates_wan.toFixed(2) }} 万</b>后回落，2045 年约 {{ supplySummary.fc[supplySummary.fc.length - 1].graduates_wan.toFixed(0) }} 万。
        </p>
        <p v-if="supplySummary" class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">为什么滞后：</b>本站毕业生预测按 <b>t−4 年（本专科）/ t−6 年（研究生）</b>的 18 岁入学队列 3 年均值 × 2025 年实测反推并冻结的产出系数（75.35% / 8.11%）推演，所以毕业生峰值（{{ supplySummary.gradPeak.year }}）比 18 岁人口回升峰值（{{ supplySummary.agePeakFc.year }}）晚约 {{ supplySummary.peakLagYears }} 年（模型队列时滞 4–6 年）。2025 年高等教育毛入学率已达 61.3%，18 岁人口只是「最大可能供给」，实际毕业生还取决于升学率、招生计划与出国分流。
        </p>
        <p v-if="supplySummary" class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">口径提醒：</b>18 岁人口 2020–2025 与官方分年龄人口校准、2000–2019 为回溯估算、2026 年后为<b>站内人口投影（非官方预测）</b>；毕业生 2000–2025 为统计公报实测、2026–2045 为本站情景推演（系数 ±5% 为低/高情景）。另：2025 年出生人口 792 万（国家统计局公报），按 18 岁上大学的简化口径对应 2043 年 18 岁队列、2047 年前后毕业，已超出本站 2045 年预测窗口，故不延伸。两条线同图只做<b>时间并置</b>，不构成因果。
        </p>
      </section>

      <!-- 2. 2025 年结婚登记年龄结构 -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 class="text-base font-semibold text-[#0f172a]">2025 年结婚登记人口年龄结构（100% 水平堆叠）</h2>
          <span class="text-[11px] text-[#94a3b8]">民政部《2025 年民政事业发展统计公报》图 12 · 按人数（万人）· 合计 1353.0 万</span>
        </div>
        <MarriageAgeChart :data="marriageAge" :height="130" class="mt-3" />

        <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          <div
            v-for="(row, i) in marriageAge"
            :key="row.age_group"
            class="rounded-lg bg-[#f8fafc] px-3 py-2"
          >
            <p class="flex items-center gap-1.5 text-[11px] text-[#64748b]">
              <span class="inline-block h-2 w-2 rounded-[2px]" :style="{ backgroundColor: AGE_COLORS[i % AGE_COLORS.length] }"></span>
              {{ row.age_group }} 岁
            </p>
            <p class="mt-0.5 text-[17px] font-bold leading-none tabular-nums text-[#0f172a]">
              {{ row.persons_wan.toFixed(1) }}<span class="ml-0.5 text-[11px] font-medium text-[#94a3b8]">万人</span>
            </p>
            <p class="mt-1 text-[10.5px] text-[#94a3b8]">占 {{ row.share_pct.toFixed(1) }}% · 约 {{ (row.persons_wan / 2).toFixed(1) }} 万对</p>
          </div>
        </div>

        <div v-if="marriageSummary" class="mt-3 grid gap-2 sm:grid-cols-3">
          <div class="rounded-lg border border-[#dbeafe] bg-[#eff6ff] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#1e40af]">25 岁及以上占比</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[20px] font-bold leading-none tabular-nums text-[#2563eb]">{{ marriageSummary.plus25Pct.toFixed(1) }}</span>
              <span class="text-[11px] text-[#64748b]">%</span>
            </p>
            <p class="mt-1 text-[10.5px] text-[#64748b]">{{ marriageSummary.plus25Wan.toFixed(1) }} 万人 ÷ {{ marriageSummary.total.toFixed(1) }} 万人</p>
          </div>
          <div class="rounded-lg border border-[#ede9fe] bg-[#f5f3ff] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#5b21b6]">30 岁及以上占比</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[20px] font-bold leading-none tabular-nums text-[#7c3aed]">{{ marriageSummary.plus30Pct.toFixed(1) }}</span>
              <span class="text-[11px] text-[#64748b]">%</span>
            </p>
            <p class="mt-1 text-[10.5px] text-[#64748b]">{{ marriageSummary.plus30Wan.toFixed(1) }} 万人 ÷ {{ marriageSummary.total.toFixed(1) }} 万人</p>
          </div>
          <div class="rounded-lg bg-[#f8fafc] px-3 py-2">
            <p class="text-[11px] leading-snug text-[#64748b]">最大单一年龄组</p>
            <p class="mt-0.5 flex items-baseline gap-1">
              <span class="text-[20px] font-bold leading-none tabular-nums text-[#0f172a]">{{ marriageSummary.largest.age_group }} 岁</span>
              <span class="text-[11px] text-[#94a3b8]">{{ marriageSummary.largest.persons_wan.toFixed(1) }} 万</span>
            </p>
            <p class="mt-1 text-[10.5px] text-[#94a3b8]">占 {{ marriageSummary.largest.share_pct.toFixed(1) }}% · 自 2013 年起连续 13 年占比最高</p>
          </div>
        </div>

        <p v-if="marriageSummary" class="mt-2 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">数字结论：</b>2025 年结婚登记 676.5 万对 = <b class="text-[#334155]">1353.0 万人</b>（1 对 = 2 人，公报按人数发布）：20–24 岁 173.4 万（12.8%）、25–29 岁 499.0 万（36.9%）、30–34 岁 290.0 万（21.4%）、35–39 岁 156.0 万（11.5%）、40 岁以上 234.6 万（17.3%）。
          25 岁及以上合计 {{ marriageSummary.plus25Wan.toFixed(1) }} 万人，占 <b class="text-[#334155]">87.2%</b>；30 岁及以上 {{ marriageSummary.plus30Wan.toFixed(1) }} 万人，占 <b class="text-[#334155]">50.3%</b>——即每 2 个结婚登记的人里约有 1 个在 30 岁及以上，每 8 个里约有 7 个在 25 岁及以上。
        </p>
        <p class="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
          <b class="text-[#475569]">口径提醒：</b>公报图 12 是<b>人数</b>（万人），不是<b>对数</b>，与本页其他地方的「结婚登记对数」不可混用；年龄分档为 20–24、25–29、30–34、35–39、40 岁以上，<b>未单列 20 岁以下</b>，也不含港澳台。本页不引用未经核实的「2025 年平均初婚年龄」专家数字，也不用分年龄登记人数反推「初婚年龄中位数」。
        </p>
      </section>

      <!-- 3. 同期并置：高学历化与晚婚 -->
      <section class="panel p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 class="text-base font-semibold text-[#0f172a]">同期并置：高等教育普及与晚婚同时发生</h2>
          <span class="text-[11px] text-[#94a3b8]">相关，非因果 · 不画因果箭头</span>
        </div>

        <div class="mt-2 grid gap-4 lg:grid-cols-2">
          <div class="rounded-xl border border-[#eef2f7] bg-[#fbfcfe] p-3">
            <p class="text-[12px] font-semibold text-[#334155]">高等教育毛入学率（2000–2025）</p>
            <EnrollmentRateChart :data="graduates" :height="250" class="mt-1" />
            <p class="mt-1 text-[11px] leading-relaxed text-[#64748b]">
              2000 年 12.5% → 2025 年 61.3%，2019 年首次跨过 50%；同期高校毕业生由 2000 年 100.86 万增至 2025 年 1221.75 万。
            </p>
          </div>

          <div class="flex flex-col rounded-xl border border-[#eef2f7] bg-[#fbfcfe] p-3">
            <p class="text-[12px] font-semibold text-[#334155]">2025 年结婚登记的年龄重心</p>
            <div class="mt-2 grid grid-cols-2 gap-2">
              <div class="rounded-lg bg-white px-3 py-2.5">
                <p class="text-[11px] text-[#64748b]">25 岁及以上占结婚登记人数</p>
                <p class="mt-1 flex items-baseline gap-1">
                  <span class="text-[28px] font-bold leading-none tabular-nums text-[#2563eb]">{{ marriageSummary?.plus25Pct?.toFixed(1) }}</span>
                  <span class="text-[12px] text-[#94a3b8]">%</span>
                </p>
              </div>
              <div class="rounded-lg bg-white px-3 py-2.5">
                <p class="text-[11px] text-[#64748b]">30 岁及以上占结婚登记人数</p>
                <p class="mt-1 flex items-baseline gap-1">
                  <span class="text-[28px] font-bold leading-none tabular-nums text-[#7c3aed]">{{ marriageSummary?.plus30Pct?.toFixed(1) }}</span>
                  <span class="text-[12px] text-[#94a3b8]">%</span>
                </p>
              </div>
              <div class="rounded-lg bg-white px-3 py-2.5">
                <p class="text-[11px] text-[#64748b]">25–29 岁 占结婚登记人数</p>
                <p class="mt-1 flex items-baseline gap-1">
                  <span class="text-[22px] font-bold leading-none tabular-nums text-[#0f172a]">{{ marriageSummary?.group('25-29')?.share_pct?.toFixed(1) }}</span>
                  <span class="text-[12px] text-[#94a3b8]">%</span>
                </p>
              </div>
              <div class="rounded-lg bg-white px-3 py-2.5">
                <p class="text-[11px] text-[#64748b]">20–24 岁 占结婚登记人数</p>
                <p class="mt-1 flex items-baseline gap-1">
                  <span class="text-[22px] font-bold leading-none tabular-nums text-[#0f172a]">{{ marriageSummary?.group('20-24')?.share_pct?.toFixed(1) }}</span>
                  <span class="text-[12px] text-[#94a3b8]">%</span>
                </p>
              </div>
            </div>
            <p class="mt-2 text-[11px] leading-relaxed text-[#64748b]">
              两组指标在同一时期出现：高等教育毛入学率由 12.5% 升至 61.3%、毕业生规模创历史新高（2025 年 1221.75 万），同期结婚登记中 25 岁及以上占 87.2%、30 岁及以上占 50.3%。
            </p>
          </div>
        </div>

        <div class="mt-3 flex gap-2 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-[11px] leading-relaxed text-[#92400e]">
          <span class="flex-none" aria-hidden="true">◆</span>
          <span>
            <b>读法：相关，非因果。</b>教育普及与初婚推迟同期发生，可能共同受受教育年限延长、城镇化、婚育成本、婚恋观念与劳动力市场变化等多重因素影响；本页只做时间并置，<b>不画因果箭头</b>，不写「因为读大学所以晚婚」，也不做生育率因果推断。婚姻登记年龄结构目前只有 2025 年单年，不能据此比较不同年份或推断「学历越高初婚越晚」。
          </span>
        </div>
      </section>

      <SourceNote :source="sourceText" :caliber="caliberText" :asof="asOfText" />
    </div>
  </div>
</template>
