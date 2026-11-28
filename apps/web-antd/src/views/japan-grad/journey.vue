<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { App, Button, Input, Modal, Select, Tabs } from 'ant-design-vue';

import { FLOW_STAGES } from './application-flow-model';
import ExplorerIcon from './components/explorer-icon.vue';
import JourneyContactDialog from './components/journey-contact-dialog.vue';
import JourneyExportDialog from './components/journey-export-dialog.vue';
import JourneyLabEntry from './components/journey-lab-entry.vue';
import JourneyLabPicker from './components/journey-lab-picker.vue';
import JourneyTimeline from './components/journey-timeline.vue';
import ListPagination from './components/list-pagination.vue';
import ProfileExportDialog from './components/profile-export-dialog.vue';
import QuestionLibrary from './components/question-library.vue';
import { useExplorerStore } from './explorer';
import { geographySearchTerms } from './japan-geography';
import { labComparisonRows, labContext, labPath } from './lab-targets';
import { localApi } from './local-api';
import { vAccessibleSelect } from './select-accessibility';
import { usePagination } from './use-pagination';
const store = useExplorerStore();
const applicationRows = ref<
  {
    id: string;
    lab_id: string;
    batch_id: null | string;
    workflow: { currentStage: null | string };
    materials: { complete: boolean }[];
  }[]
>([]);
const applicationError = ref('');
async function refreshApplications() {
  try {
    applicationRows.value = await localApi('/applications/summary');
    applicationError.value = '';
  } catch (error) {
    applicationError.value =
      error instanceof Error ? error.message : '进度读取失败';
  }
}
onMounted(() => {
  void refreshApplications();
  window.addEventListener('focus', refreshApplications);
});
onUnmounted(() => window.removeEventListener('focus', refreshApplications));
const { message } = App.useApp();
const route = useRoute();
const router = useRouter();
const view = computed({
  get: () =>
    ['contacts', 'questions', 'timeline'].includes(String(route.query.view))
      ? String(route.query.view)
      : 'targets',
  set: (value: string) => {
    void router.replace({ query: { ...route.query, view: value } });
  },
});
const contactOpen = ref(false);
const contactLabId = ref('');
const contactProfessorId = ref('');
function manageContact(id: string, professorId?: string) {
  void router.push(
    `/japan-grad/applications/labs/${id}?view=contact${professorId ? `&professor=${professorId}` : ''}`,
  );
}
const query = ref('');
const foreignFilter = ref('');
const languageFilter = ref('');
const schoolFilter = ref('');
const stageFilter = ref('');
const universityFilter = ref('');
const filterSchools = computed(() =>
  store.schools.filter(
    (s) => !universityFilter.value || s.universityId === universityFilter.value,
  ),
);
watch(universityFilter, () => {
  schoolFilter.value = '';
});
const year = ref('latest');
const comparisonOpen = ref(false);
const pickerOpen = ref(false);
const exportOpen = ref(false);
const reportOpen = ref(false);
const exportInitialIds = ref<string[]>([]);
const selected = ref<string[]>([]);
const targets = computed(() =>
  store.labs
    .filter((lab) => lab.wantApply)
    .flatMap((lab) => {
      const value = labContext(store, lab.id);
      return value ? [value] : [];
    }),
);
const visible = computed(() =>
  targets.value.filter(
    (item) =>
      (!universityFilter.value ||
        item.university.id === universityFilter.value) &&
      (!schoolFilter.value || item.school.id === schoolFilter.value) &&
      (!stageFilter.value ||
        applicationRows.value.some(
          (row) =>
            row.lab_id === item.lab.id &&
            row.workflow.currentStage === stageFilter.value,
        )) &&
      (!foreignFilter.value ||
        (item.lab.foreignStudentStatus || 'unknown') === foreignFilter.value) &&
      (!languageFilter.value ||
        (item.lab.languageRequirements || item.major.languageRequirements || '')
          .toLowerCase()
          .includes(languageFilter.value.toLowerCase())) &&
      [
        item.lab.name,
        item.lab.research,
        item.university.name,
        item.major.name,
        item.school.name,
        ...geographySearchTerms(item.university),
        ...item.professors.map((person) => person.name),
      ].some((value) =>
        value.toLowerCase().includes(query.value.trim().toLowerCase()),
      ),
  ),
);
const selectedTargets = computed(() =>
  targets.value.filter((item) => selected.value.includes(item.lab.id)),
);
const rows = computed(() =>
  labComparisonRows(selectedTargets.value, year.value),
);
const yearOptions = computed(() => [
  { label: '各专攻最新记录年份', value: 'latest' },
  ...[
    ...new Set(
      targets.value.flatMap((item) =>
        item.major.examHistory.map((exam) => exam.year),
      ),
    ),
  ]
    .toSorted()
    .toReversed()
    .map((value) => ({ label: `${value} 年`, value })),
]);
watch(
  () => targets.value.map((item) => item.lab.id),
  (ids) => {
    selected.value = selected.value.filter((id) => ids.includes(id));
    if (selected.value.length < 2) comparisonOpen.value = false;
  },
);
watch(yearOptions, (options) => {
  if (!options.some((item) => item.value === year.value)) year.value = 'latest';
});
function select(id: string) {
  if (selected.value.includes(id))
    selected.value = selected.value.filter((item) => item !== id);
  else if (selected.value.length < 6) selected.value.push(id);
  else message.info('一次最多对比 6 个研究室，请先取消一个已选目标。');
}
function openReport() {
  exportInitialIds.value =
    selected.value.length > 0
      ? [...selected.value]
      : visible.value.map((t) => t.lab.id);
  reportOpen.value = true;
}
function openExport() {
  exportInitialIds.value = [...selected.value];
  comparisonOpen.value = false;
  exportOpen.value = true;
}
function openQuickTarget() {
  window.dispatchEvent(new CustomEvent('juai:open-quick-target'));
}
function targetStageLabel(labId: string) {
  const row = applicationRows.value.find((r) => r.lab_id === labId);
  return (
    FLOW_STAGES.find((s) => s.id === row?.workflow.currentStage)?.label ||
    '阶段未设置'
  );
}
function targetPendingMaterials(labId: string) {
  const row = applicationRows.value.find((r) => r.lab_id === labId);
  if (!row || row.materials.length === 0) return '材料清单待建立';
  const done = row.materials.filter((m) => m.complete).length;
  return `材料 ${done}/${row.materials.length} 完成`;
}
const { page, pageSize, total, paged } = usePagination(visible, [
  query,
  universityFilter,
  schoolFilter,
  stageFilter,
  foreignFilter,
  languageFilter,
]);
</script>
<template>
  <section class="explorer-page journey-page directory-page">
    <header class="page-heading workspace-page-heading">
      <div>
        <h1 class="workspace-title">修考之路</h1>
      </div>
      <div class="detail-actions">
        <Button type="primary" class="icon-button" @click="openQuickTarget">
          <ExplorerIcon name="plus" />一步新建目标
        </Button>
        <Button class="icon-button" @click="pickerOpen = true">
          <ExplorerIcon name="heart" />从已有研究室挑选
        </Button>
        <Button
          class="icon-button"
          :disabled="!targets.length"
          @click="openReport"
        >
          <ExplorerIcon name="export" />导出心仪档案
        </Button>
      </div>
    </header>
    <template v-if="targets.length || view === 'questions'">
      <div class="journey-planning-layout">
        <div class="journey-planning-main">
          <div class="list-toolbar">
            <Input
              v-model:value="query"
              allow-clear
              class="explorer-search"
              placeholder="搜索研究室、大学、方向、地域或老师"
              aria-label="搜索想考研究室"
            >
              <template #prefix>
                <ExplorerIcon name="search" />
              </template>
</Input><Button
              class="icon-button"
              :disabled="selectedTargets.length < 2"
              @click="comparisonOpen = true"
            >
              <ExplorerIcon name="compare" />横向对比{{
                selectedTargets.length ? `（${selectedTargets.length}）` : ''
              }}
            </Button>
            <label class="journey-toolbar-year">考试年份<Select
                v-accessible-select
                v-model:value="year"
                aria-label="对比与时间线使用的考试年份"
                :options="yearOptions"
            /></label>
          </div>
          <div v-if="selected.length" class="journey-selection">
            <span>已选 {{ selected.length }} 个研究室</span><Button @click="openReport">导出所选</Button><Button type="text" @click="selected = []">清空选择</Button>
          </div>
          <details class="journey-fine-filters">
            <summary>详细筛选</summary>
            <div class="journey-fine-filter-grid">
              <label>大学<Select
                  v-model:value="universityFilter"
                  :options="[
                    { value: '', label: '全部大学' },
                    ...store.universities.map((u) => ({
                      value: u.id,
                      label: u.name,
                    })),
                  ]"
              /></label>
              <label>研究科<Select
                  v-model:value="schoolFilter"
                  :options="[
                    { value: '', label: '全部研究科' },
                    ...filterSchools.map((s) => ({
                      value: s.id,
                      label: s.name,
                    })),
                  ]"
              /></label>
              <label>申请阶段<Select
                  v-model:value="stageFilter"
                  :options="[
                    { value: '', label: '全部阶段' },
                    ...FLOW_STAGES.map((stage) => ({
                      value: stage.id,
                      label: stage.label,
                    })),
                  ]"
              /></label>
              <label>外国人学生<Select
                  v-model:value="foreignFilter"
                  :options="[
                    { value: '', label: '全部情况' },
                    { value: 'yes', label: '有' },
                    { value: 'no', label: '无' },
                    { value: 'unknown', label: '待确认' },
                  ]"
              /></label>
              <label>语言要求关键词<Input
                  v-model:value="languageFilter"
                  placeholder="如 TOEFL、日语、英语"
                  allow-clear
              /></label>
              <Button
                @click="
                  universityFilter = '';
                  schoolFilter = '';
                  stageFilter = '';
                  foreignFilter = '';
                  languageFilter = '';
                "
              >
                清除详细筛选
              </Button>
            </div>
          </details>
          <Tabs v-model:active-key="view" class="journey-workspace-tabs">
            <Tabs.TabPane key="targets" tab="研究室清单">
              <div v-if="visible.length > 0" class="journey-directory">
                <JourneyLabEntry
                  :applications="applicationRows"
                  v-for="item in paged"
                  :key="item.lab.id"
                  :target="item"
                  :selected="selected.includes(item.lab.id)"
                  @select="select"
                  @contact="manageContact"
                />
              </div>
              <div v-else class="search-empty">
                <ExplorerIcon name="search" />
                <h2>没有符合条件的研究室</h2>
                <Button @click="query = ''">清除搜索</Button>
              </div>
              <ListPagination
                v-model:page="page"
                v-model:page-size="pageSize"
                :total="total"
              />
            </Tabs.TabPane>
            <Tabs.TabPane key="timeline" tab="时间线与日程">
              <JourneyTimeline
                v-if="view === 'timeline'"
                :targets="visible"
                :year="year"
              />
            </Tabs.TabPane>
            <Tabs.TabPane key="contacts" tab="联络与阶段速览">
              <p v-if="applicationError" role="alert" class="form-error">
                {{ applicationError }}
              </p>
              <div
                v-for="entry in visible"
                :key="entry.lab.id"
                class="journey-directory-entry"
              >
                <div
                  style="
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                    align-items: center;
                    justify-content: space-between;
                  "
                >
                  <div>
                    <h2 style="margin: 0">{{ entry.lab.name }}</h2>
                    <p style="margin: 4px 0 0; font-size: 12.5px">
                      {{ entry.university.name }} · {{ entry.major.name }} ·
                      {{
                        entry.professors.map((p) => p.name).join('、') ||
                        '指导老师待补充'
                      }}
                      <template v-if="entry.professors[0]?.email">
                        （{{ entry.professors[0].email }}）
                      </template>
                    </p>
                  </div>
                  <div
                    style="
                      display: flex;
                      flex-wrap: wrap;
                      gap: 8px;
                      align-items: center;
                    "
                  >
                    <span class="flow-state-label">{{
                      targetStageLabel(entry.lab.id)
                    }}</span>
                    <small style="color: var(--jg-muted)">{{
                      targetPendingMaterials(entry.lab.id)
                    }}</small>
                    <RouterLink
                      :to="`/japan-grad/applications/labs/${entry.lab.id}?view=mail`"
                    >
                      打开书信舱 →
                    </RouterLink>
                    <RouterLink
                      :to="`/japan-grad/applications/labs/${entry.lab.id}?view=stages`"
                    >
                      阶段与材料 →
                    </RouterLink>
                  </div>
                </div>
              </div>
            </Tabs.TabPane>
            <Tabs.TabPane key="questions" tab="过去问专区">
              <QuestionLibrary v-if="view === 'questions'" />
            </Tabs.TabPane>
          </Tabs>
        </div>
      </div>
    </template>
    <section v-else class="collection-empty journey-empty">
      <span class="empty-symbol"><ExplorerIcon name="book" /></span>
      <h2>从一个想考的研究室开始</h2>
      <p>支持直接检索 819 所日本大学一步新建目标研究室，或从已有档案中挑选。</p>
      <div
        style="
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          justify-content: center;
        "
      >
        <Button type="primary" class="icon-button" @click="openQuickTarget">
          <ExplorerIcon name="plus" />一步新建目标研究室
        </Button>
        <Button class="icon-button" @click="pickerOpen = true">
          从已有研究室挑选
        </Button>
        <Button @click="view = 'questions'">过去问专区</Button>
      </div>
    </section>
    <ProfileExportDialog
      v-model:open="reportOpen"
      scope="favorites"
      :targets="targets"
      :initial-ids="exportInitialIds"
    >
      <template #extra>
        <Button
          @click="
            reportOpen = false;
            openExport();
          "
        >
          自选字段Excel
        </Button>
      </template>
    </ProfileExportDialog>
    <JourneyExportDialog
      v-model:open="exportOpen"
      :targets="targets"
      :initial-ids="exportInitialIds"
      :initial-year="year"
    />
    <JourneyContactDialog
      v-model:open="contactOpen"
      :lab-id="contactLabId"
      :professor-id="contactProfessorId || undefined"
    />
    <JourneyLabPicker v-model:open="pickerOpen" @added="query = ''" />
    <Modal
      v-model:open="comparisonOpen"
      title="想考研究室横向对比"
      :width="1280"
      :footer="null"
      class="explorer-comparison-modal"
    >
      <label class="journey-comparison-year">考试年份<Select
          v-accessible-select
          v-model:value="year"
          aria-label="对比考试年份"
          :options="yearOptions"
      /></label>
      <p class="comparison-intro">
        考试信息采用{{
          year === 'latest' ? '各专攻最新已记录年份' : `${year} 年记录`
        }}，同年多个批次分别展示。年度开销不含一次性入学金。
      </p>
      <div class="comparison-scroll">
        <table class="comparison-table">
          <caption class="sr-only">
            所选研究室的方向、预算与报考信息
          </caption>
          <thead>
            <tr>
              <th scope="col">比较项</th>
              <th
                v-for="item in selectedTargets"
                :key="item.lab.id"
                scope="col"
              >
                <RouterLink :to="labPath(item)" @click="comparisonOpen = false">
                  {{ item.lab.name }} →
</RouterLink><small>{{ item.university.name }}</small>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.label">
              <th scope="row">{{ row.label }}</th>
              <td
                v-for="(value, index) in row.values"
                :key="index"
                :class="{ 'is-missing': !value }"
              >
                {{ value || '待填写' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="journey-comparison-footer">
        <span>共 {{ selectedTargets.length }} 个研究室 · 所有金额均为日元</span><Button type="primary" @click="openExport">
          导出这份对比（Excel）
        </Button>
      </div>
    </Modal>
  </section>
</template>
<style scoped>
.journey-planning-layout {
  display: block;
}

.journey-export-note {
  margin: 10px 0 14px;
  font-size: 11px;
  color: var(--jg-muted);
  text-align: right;
}

.journey-toolbar-year {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  font-size: 11px;
  color: var(--jg-secondary);
  white-space: nowrap;
}

.journey-toolbar-year .ant-select {
  min-width: 144px;
}

.journey-comparison-year {
  display: flex;
  gap: 10px;
  align-items: center;
  margin: 12px 0 15px;
  font-size: 11px;
  color: var(--jg-muted);
}

.journey-comparison-year .ant-select {
  min-width: 187px;
}
</style>

<style scoped>
.journey-fine-filters {
  padding: 14px 0;
  margin: 10px 0 17px;
  border-top: 1px solid var(--jg-line);
  border-bottom: 1px solid var(--jg-line);
}

.journey-fine-filters summary {
  font-size: 11px;
  color: var(--jg-accent-text);
  cursor: pointer;
}

.journey-fine-filter-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  align-items: end;
  margin-top: 14px;
}

.journey-fine-filter-grid label {
  display: grid;
  gap: 5px;
  font-size: 11px;
  color: var(--jg-muted);
}

@media (max-width: 740px) {
  .journey-fine-filter-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
