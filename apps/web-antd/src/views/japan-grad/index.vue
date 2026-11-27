<script setup lang="ts">
import type { University } from './explorer';

import { computed, ref, watch } from 'vue';

import { App, Button, Checkbox, Input, Select } from 'ant-design-vue';

import EntityCreateFlow from './components/entity-create-flow.vue';
import ExplorerIcon from './components/explorer-icon.vue';
import ListPagination from './components/list-pagination.vue';
import ProfileExportDialog from './components/profile-export-dialog.vue';
import UniversityComparison from './components/university-comparison.vue';
import UniversityLogo from './components/university-logo.vue';
import { useExplorerStore } from './explorer';
import {
  compactUniversityLocation,
  geographySearchTerms,
} from './japan-geography';
import { vAccessibleSelect } from './select-accessibility';
import { universityDisplayGeography } from './university-catalog';
import {
  formatYen,
  universityBudgetTotals,
  universityFees,
} from './university-fees';
import { usePagination } from './use-pagination';

import './optical-views.css';

const store = useExplorerStore();
const { message } = App.useApp();
const query = ref('');
const order = ref('recent');
const editorOpen = ref(false);
const reportOpen = ref(false);
const comparisonOpen = ref(false);
const selectedIds = ref<string[]>([]);

const selectedUniversities = computed(() =>
  store.universities.filter((item) => selectedIds.value.includes(item.id)),
);

const visibleUniversities = computed(() => {
  const keyword = query.value.trim().toLowerCase();
  const results = store.universities.filter((item) =>
    [
      item.name,
      item.japaneseName,
      item.location,
      item.region,
      ...geographySearchTerms(item),
      item.qsRank,
      item.japanRank || '',
      item.category,
      item.notes,
      ...store
        .schoolsFor(item.id)
        .flatMap((school) => [school.name, school.research]),
      ...store
        .universityMajors(item.id)
        .flatMap((major) => [major.name, major.research]),
      ...store
        .universityLabs(item.id)
        .flatMap((lab) => [lab.name, lab.research]),
      ...store
        .universityProfessors(item.id)
        .flatMap((professor) => [professor.name, professor.research]),
    ].some((value) => value.toLowerCase().includes(keyword)),
  );
  return order.value === 'name'
    ? results.toSorted((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    : results.toReversed();
});

watch(
  () => store.universities.map((item) => item.id),
  (ids) => {
    selectedIds.value = selectedIds.value.filter((id) => ids.includes(id));
  },
);

function toggleCompare(id: string) {
  if (selectedIds.value.includes(id))
    selectedIds.value = selectedIds.value.filter((item) => item !== id);
  else if (selectedIds.value.length < 4) selectedIds.value.push(id);
  else message.info('一次最多对比 4 所大学，请先取消一个已选目标。');
}

function feeSpectrum(university: University) {
  const fees = universityFees(university);
  const budget = universityBudgetTotals(university);
  const adm = Number(fees.admissionFee || 0);
  const tui = Number(fees.annualTuition || 0);
  const liv =
    (Number(university.monthlyRent || 0) +
      Number(university.monthlyLivingExpenses || 0)) *
    12;
  const sum = adm + tui + liv;
  return {
    hasData: sum > 0,
    admPct: sum > 0 ? Math.max(12, Math.round((adm / sum) * 100)) : 0,
    tuiPct: sum > 0 ? Math.max(20, Math.round((tui / sum) * 100)) : 0,
    livPct:
      sum > 0 && liv > 0 ? Math.max(12, Math.round((liv / sum) * 100)) : 0,
    summary:
      fees.admissionFee || fees.annualTuition
        ? `入学金 ${fees.admissionFee ? `¥${formatYen(fees.admissionFee)}` : '待确认'} · 学费 ${fees.annualTuition ? `¥${formatYen(fees.annualTuition)}` : '待确认'}`
        : '入学金与年度学费待确认',
    total:
      budget.firstYear === ''
        ? '首年待确认'
        : `¥ ${formatYen(budget.firstYear)}`,
  };
}

const { page, pageSize, total, paged } = usePagination(visibleUniversities, [
  query,
  order,
]);
</script>

<template>
  <section class="juai-design juai-stack university-collection-page">
    <!-- 现代日本大学图书馆全景视窗横幅 -->
    <header class="op-library-banner op-stagger" style="

--stagger: 0">
      <img
        class="op-library-bg"
        src="/images/modern/library-gallery.jpg"
        alt="现代日本大学图书馆木格栅阳光阅览长廊"
        loading="eager"
      />
      <div class="op-library-scrim">
        <div>
          <span
            style="
              font-size: 11px;
              font-weight: 700;
              letter-spacing: 0.1em;
              opacity: 0.86;
            "
          >
            UNIVERSITY &amp; FEE SPECTRUM
          </span>
          <h1>大学清单</h1>
          <p>
            已收录 {{ store.universities.length }} 所院校 ·
            {{ store.majors.length }} 个专攻 · {{ store.labs.length }} 个研究室
          </p>
        </div>
        <div class="detail-actions">
          <Button
            :disabled="!store.universities.length"
            @click="reportOpen = true"
          >
            导出大学信息
          </Button>
          <Button
            type="primary"
            size="large"
            class="icon-button"
            @click="editorOpen = true"
          >
            <ExplorerIcon name="plus" />新增大学
          </Button>
        </div>
      </div>
    </header>

    <template v-if="store.universities.length">
      <div class="list-toolbar op-stagger" style="

--stagger: 1">
        <Input
          v-model:value="query"
          allow-clear
          class="explorer-search"
          placeholder="搜索大学、所在地、研究方向或老师"
          aria-label="搜索大学"
        >
          <template #prefix><ExplorerIcon name="search" /></template>
        </Input>
        <Select
          v-accessible-select
          v-model:value="order"
          aria-label="大学排序"
          class="sort-select"
          :options="[
            { label: '最近添加', value: 'recent' },
            { label: '按名称排列', value: 'name' },
          ]"
        />
        <Button
          :disabled="selectedIds.length < 2"
          class="icon-button"
          @click="comparisonOpen = true"
        >
          <ExplorerIcon name="compare" />对比所选{{
            selectedIds.length ? ` (${selectedIds.length})` : ''
          }}
        </Button>
      </div>

      <!-- 无框开放名录 + 分段首年费用光谱条 -->
      <div v-if="visibleUniversities.length">
        <article
          v-for="(university, idx) in paged"
          :key="university.id"
          class="op-uni-row op-stagger"
          :class="{ 'is-selected': selectedIds.includes(university.id) }"
          :style="{ '--stagger': Math.min(idx + 2, 8) }"
        >
          <RouterLink
            :to="`/japan-grad/universities/${university.id}`"
            :aria-label="`查看${university.name}详情`"
            class="op-uni-link"
          >
            <span class="op-medallion">
              <UniversityLogo
                :catalog-id="university.catalogId"
                :logo-id="university.logoId"
                :name="university.name"
              />
            </span>
            <div class="op-identity">
              <h2>{{ university.name }}</h2>
              <p>
                <template
                  v-if="
                    university.japaneseName &&
                    university.japaneseName !== university.name
                  "
                >
                  {{ university.japaneseName }} ·
                </template>
                {{ university.category || '类型未确认' }} ·
                {{
                  compactUniversityLocation(
                    universityDisplayGeography(university),
                  ) || '所在地未确认'
                }}
                <template v-if="university.qsRank">
                  · QS #{{ university.qsRank }}
                </template>
              </p>
            </div>
          </RouterLink>

          <div class="op-spectrum">
            <div class="op-spectrum-bar" aria-label="首年费用结构光谱">
              <template v-if="feeSpectrum(university).hasData">
                <span
                  class="op-seg-1"
                  :style="{ width: `${feeSpectrum(university).admPct}%` }"
                ></span>
                <span
                  class="op-seg-2"
                  :style="{ width: `${feeSpectrum(university).tuiPct}%` }"
                ></span>
                <span
                  v-if="feeSpectrum(university).livPct > 0"
                  class="op-seg-3"
                  :style="{ width: `${feeSpectrum(university).livPct}%` }"
                ></span>
              </template>
              <span v-else class="op-seg-3" style="width: 100%"></span>
            </div>
            <div class="op-spectrum-meta">
              <span>{{ feeSpectrum(university).summary }}</span>
              <strong>{{ feeSpectrum(university).total }}</strong>
            </div>
          </div>

          <div class="op-uni-actions">
            <Checkbox
              :checked="selectedIds.includes(university.id)"
              :aria-label="`加入对比：${university.name}`"
              @change="toggleCompare(university.id)"
            />
            <RouterLink
              :to="`/japan-grad/universities/${university.id}`"
              class="op-capsule-btn"
            >
              <span>
                {{ store.schoolsFor(university.id).length }} 研究科 ·
                {{ store.universityMajors(university.id).length }} 专攻
              </span>
              <ExplorerIcon name="arrow" />
            </RouterLink>
          </div>
        </article>
      </div>

      <div v-else class="search-empty">
        <ExplorerIcon name="search" />
        <h2>没有找到相关大学</h2>
        <p>试试其他名称、所在地或研究方向。</p>
        <Button @click="query = ''">清除搜索</Button>
      </div>

      <ListPagination
        v-model:page="page"
        v-model:page-size="pageSize"
        :total="total"
      />

      <div v-if="selectedIds.length" class="comparison-tray">
        <div class="tray-label">
          <ExplorerIcon name="compare" /><span>待对比</span>
        </div>
        <div class="tray-targets">
          <button
            v-for="item in selectedUniversities"
            :key="item.id"
            :aria-label="`取消对比：${item.name}`"
            @click="toggleCompare(item.id)"
          >
            {{ item.name }}<ExplorerIcon name="close" />
          </button>
        </div>
        <button class="text-button" @click="selectedIds = []">清空</button><Button
          type="primary"
          :disabled="selectedIds.length < 2"
          @click="comparisonOpen = true"
        >
          开始对比
        </Button>
      </div>
    </template>

    <section v-else class="welcome-empty">
      <span class="empty-symbol"><ExplorerIcon name="building" /></span>
      <h2>从一所大学开始</h2>
      <p>
        添加你感兴趣的大学，再为它整理研究科、专攻与研究室。<br />你的择校清单，由你自己建立。
      </p>
      <div class="empty-journey">
        <span><ExplorerIcon name="building" />大学</span><ExplorerIcon name="chevron" /><span><ExplorerIcon name="book" />研究科</span><ExplorerIcon name="chevron" /><span><ExplorerIcon name="book" />专攻</span><ExplorerIcon name="chevron" /><span><ExplorerIcon name="folder" />研究室</span><ExplorerIcon name="chevron" /><span><ExplorerIcon name="user" />老师</span>
      </div>
    </section>

    <ProfileExportDialog
      v-model:open="reportOpen"
      scope="university"
      :universities="store.universities"
      :initial-ids="
        selectedIds.length ? selectedIds : visibleUniversities.map((u) => u.id)
      "
    />
    <EntityCreateFlow v-model:open="editorOpen" kind="university" />
    <UniversityComparison v-model:open="comparisonOpen" :ids="selectedIds" />
  </section>
</template>
