<script setup lang="ts">
import type { CatalogUniversity } from '../university-catalog';

import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { App, Button, Checkbox, Drawer, Input, Select } from 'ant-design-vue';

import { titleOptions, useExplorerStore } from '../explorer';
import { jsonOptions, localApi } from '../local-api';
import { vAccessibleSelect } from '../select-accessibility';
import {
  catalogUniversities,
  loadUniversityCatalog,
} from '../university-catalog';
import { UNIVERSITY_CATEGORIES } from '../university-fees';
import ExplorerIcon from './explorer-icon.vue';
import UniversityLogo from './university-logo.vue';

const emit = defineEmits<{
  created: [payload: { labId: string; targetId?: string }];
}>();
const open = defineModel<boolean>('open', { default: false });
const store = useExplorerStore();
const router = useRouter();
const { message } = App.useApp();

const uniSearch = ref('');
const selectedExistingUniId = ref('');
const selectedCatalogUni = ref<CatalogUniversity>();
const customUniCategory = ref('国立');

const schoolName = ref('');
const selectedSchoolId = ref('');

const majorName = ref('');
const selectedMajorId = ref('');

const labName = ref('');
const research = ref('');
const labWebsite = ref('');

const professorName = ref('');
const professorTitle = ref('教授');
const professorEmail = ref('');

const activateTarget = ref(true);
const busy = ref(false);
const errorText = ref('');

watch(open, (isOpen) => {
  if (!isOpen) return;
  void loadUniversityCatalog();
  errorText.value = '';
});

function resetForm(keepUniversity = false) {
  if (!keepUniversity) {
    uniSearch.value = '';
    selectedExistingUniId.value = '';
    selectedCatalogUni.value = undefined;
    customUniCategory.value = '国立';
    schoolName.value = '';
    selectedSchoolId.value = '';
  }
  majorName.value = '';
  selectedMajorId.value = '';
  labName.value = '';
  research.value = '';
  labWebsite.value = '';
  professorName.value = '';
  professorTitle.value = '教授';
  professorEmail.value = '';
  errorText.value = '';
}

const activeExistingUni = computed(() =>
  store.universities.find((u) => u.id === selectedExistingUniId.value),
);

const uniFocused = ref(false);

const uniSuggestions = computed(() => {
  const q = uniSearch.value.trim().toLowerCase();
  const existingMatches = store.universities
    .filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.japaneseName.toLowerCase().includes(q),
    )
    .slice(0, 4)
    .map((u) => ({
      key: `existing:${u.id}`,
      kind: 'existing' as const,
      id: u.id,
      catalogId: u.catalogId || '',
      logoId: u.logoId || '',
      name: u.name,
      sub: `${u.category || '大学'} · 已在我的清单`,
      uni: u,
      cat: undefined,
    }));

  const existingCatalogIds = new Set(
    store.universities.map((u) => u.catalogId).filter(Boolean),
  );
  const catalogMatches = catalogUniversities.value
    .filter(
      (c) =>
        !existingCatalogIds.has(c.id) &&
        (!q ||
          c.name.toLowerCase().includes(q) ||
          c.japaneseName.toLowerCase().includes(q) ||
          (c.englishName || '').toLowerCase().includes(q) ||
          (c.aliases || []).some((a) => a.toLowerCase().includes(q))),
    )
    .slice(0, 6)
    .map((c) => ({
      key: `catalog:${c.id}`,
      kind: 'catalog' as const,
      id: c.id,
      catalogId: c.id,
      logoId: '',
      name: c.name,
      sub: `${c.japaneseName && c.japaneseName !== c.name ? `${c.japaneseName} · ` : ''}${c.category} · ${c.prefecture}`,
      uni: undefined,
      cat: c,
    }));

  return [...existingMatches, ...catalogMatches];
});

function pickSuggestion(item: (typeof uniSuggestions.value)[number]) {
  if (item.kind === 'existing' && item.uni) {
    selectedExistingUniId.value = item.uni.id;
    selectedCatalogUni.value = undefined;
    uniSearch.value = item.uni.name;
    selectedSchoolId.value = '';
    selectedMajorId.value = '';
    uniFocused.value = false;
    return;
  }
  if (item.kind === 'catalog' && item.cat) {
    selectedCatalogUni.value = item.cat;
    selectedExistingUniId.value = '';
    uniSearch.value = item.cat.name;
    customUniCategory.value = item.cat.category || '国立';
    selectedSchoolId.value = '';
    selectedMajorId.value = '';
    uniFocused.value = false;
  }
}

function onUniTextChange() {
  const text = uniSearch.value.trim();
  uniFocused.value = true;
  if (activeExistingUni.value && activeExistingUni.value.name !== text) {
    selectedExistingUniId.value = '';
    selectedSchoolId.value = '';
    selectedMajorId.value = '';
  }
  if (selectedCatalogUni.value && selectedCatalogUni.value.name !== text) {
    selectedCatalogUni.value = undefined;
  }
  const exactExisting = store.universities.find(
    (u) => u.name === text || (Boolean(text) && u.japaneseName === text),
  );
  if (exactExisting) {
    selectedExistingUniId.value = exactExisting.id;
    return;
  }
  const exactCatalog = catalogUniversities.value.find(
    (c) => c.name === text || (Boolean(text) && c.japaneseName === text),
  );
  if (exactCatalog) {
    selectedCatalogUni.value = exactCatalog;
    customUniCategory.value = exactCatalog.category || '国立';
  }
}

const existingSchools = computed(() =>
  selectedExistingUniId.value
    ? store.schoolsFor(selectedExistingUniId.value)
    : [],
);

function pickSchool(id: string, name: string) {
  if (selectedSchoolId.value === id) {
    selectedSchoolId.value = '';
    schoolName.value = '';
    selectedMajorId.value = '';
    majorName.value = '';
    return;
  }
  selectedSchoolId.value = id;
  schoolName.value = name;
  selectedMajorId.value = '';
  majorName.value = '';
}

const existingMajors = computed(() =>
  selectedSchoolId.value ? store.majorsFor(selectedSchoolId.value) : [],
);

function pickMajor(id: string, name: string) {
  if (selectedMajorId.value === id) {
    selectedMajorId.value = '';
    majorName.value = '';
    return;
  }
  selectedMajorId.value = id;
  majorName.value = name;
}

const suggestedLabName = computed(() => {
  const prof = professorName.value.trim();
  if (!prof || labName.value.trim()) return '';
  const surname = prof.split(/\s+/)[0] || prof;
  return `${surname}研究室`;
});

const canSave = computed(() => {
  const hasUni =
    Boolean(selectedExistingUniId.value) ||
    Boolean(selectedCatalogUni.value) ||
    uniSearch.value.trim().length > 0;
  const hasSchool =
    Boolean(selectedSchoolId.value) || schoolName.value.trim().length > 0;
  const hasMajor =
    Boolean(selectedMajorId.value) || majorName.value.trim().length > 0;
  const hasLab = labName.value.trim().length > 0;
  return hasUni && hasSchool && hasMajor && hasLab;
});

async function submit(andOpenWorkbench: boolean) {
  if (!canSave.value || busy.value) return;
  busy.value = true;
  errorText.value = '';
  try {
    const created = await store.quickCreateLabTarget({
      universityId: selectedExistingUniId.value || undefined,
      catalogUniversity: selectedCatalogUni.value,
      universityName: uniSearch.value.trim(),
      universityCategory: customUniCategory.value,
      schoolId: selectedSchoolId.value || undefined,
      schoolName: schoolName.value.trim(),
      majorId: selectedMajorId.value || undefined,
      majorName: majorName.value.trim(),
      labName: labName.value.trim(),
      research: research.value.trim(),
      website: labWebsite.value.trim(),
      professorName: professorName.value.trim(),
      professorTitle: professorTitle.value,
      professorEmail: professorEmail.value.trim(),
      wantApply: activateTarget.value,
    });

    let targetId: string | undefined;
    if (activateTarget.value) {
      try {
        const targetState = await localApi<{ id: string }>(
          `/applications/labs/${created.labId}`,
          jsonOptions('POST', {}),
        );
        targetId = targetState.id;
      } catch {
        /* Target row can still be initialized on workbench entry if offline. */
      }
      window.dispatchEvent(new Event('juai:application-change'));
    }

    emit('created', { labId: created.labId, targetId });

    if (andOpenWorkbench) {
      open.value = false;
      resetForm(false);
      message.success('目标研究室已建好，正在进入 7 阶段申请工作台');
      await router.push(
        targetId
          ? `/japan-grad/applications/labs/${created.labId}?target=${targetId}`
          : `/japan-grad/applications/labs/${created.labId}`,
      );
      return;
    }

    selectedExistingUniId.value = created.universityId;
    selectedCatalogUni.value = undefined;
    selectedSchoolId.value = created.schoolId;
    resetForm(true);
    message.success('已添加研究室，可继续录入同校其他研究室');
  } catch (error) {
    errorText.value =
      error instanceof Error ? error.message : '保存失败，请检查输入项。';
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Drawer
    v-model:open="open"
    title="一步添加目标研究室"
    placement="right"
    :width="520"
    :closable="!busy"
    :mask-closable="!busy"
  >
    <div class="qt-drawer">
      <p class="qt-lead">
        无需逐层切换 5
        个页面——直接选定学校并填写所属研究科、专攻与研究室，一次保存即可开启 7
        阶段追踪。
      </p>

      <!-- 1. 大学 -->
      <section class="qt-step">
        <header class="qt-step-head">
          <span class="qt-badge">01</span>
          <strong>选择或新建目标大学</strong>
          <small>支持 819 校目录检索</small>
        </header>

        <div class="qt-field">
          <Input
            v-model:value="uniSearch"
            :disabled="busy"
            allow-clear
            placeholder="搜索如：东京大学 / 東京科学大学 / 早稻田…"
            aria-label="目标大学名称"
            @focus="uniFocused = true"
            @change="onUniTextChange"
          />
          <div
            v-if="
              uniFocused &&
              !activeExistingUni &&
              !selectedCatalogUni &&
              uniSuggestions.length > 0
            "
            class="qt-suggest-list"
            role="listbox"
            aria-label="匹配的大学候选"
          >
            <button
              v-for="item in uniSuggestions"
              :key="item.key"
              type="button"
              class="qt-suggest-item"
              @click="pickSuggestion(item)"
            >
              <span class="qt-crest is-sm">
                <UniversityLogo
                  :name="item.name"
                  :catalog-id="item.catalogId"
                  :logo-id="item.logoId"
                />
              </span>
              <span class="qt-suggest-meta">
                <strong>{{ item.name }}</strong>
                <small>{{ item.sub }}</small>
              </span>
            </button>
          </div>
        </div>

        <div
          v-if="activeExistingUni || selectedCatalogUni"
          class="qt-uni-matched"
        >
          <span class="qt-crest">
            <UniversityLogo
              :name="
                activeExistingUni?.name || selectedCatalogUni?.name || uniSearch
              "
              :catalog-id="
                activeExistingUni?.catalogId || selectedCatalogUni?.id
              "
              :logo-id="activeExistingUni?.logoId || ''"
            />
          </span>
          <div>
            <strong>
              {{ activeExistingUni?.name || selectedCatalogUni?.name }}
            </strong>
            <span>
              {{
                activeExistingUni
                  ? `复用清单内已有大学 · ${activeExistingUni.category}`
                  : `匹配 819 校公共目录 · ${selectedCatalogUni?.category} · ${selectedCatalogUni?.prefecture}`
              }}
            </span>
          </div>
        </div>

        <div v-else-if="uniSearch.trim()" class="qt-inline-two">
          <span class="qt-hint">未匹配目录，将作为自定义大学新建：</span>
          <Select
            v-accessible-select
            v-model:value="customUniCategory"
            size="small"
            aria-label="大学办学类别"
            :options="
              UNIVERSITY_CATEGORIES.map((c) => ({ value: c, label: c }))
            "
          />
        </div>
      </section>

      <!-- 2. 研究科与专攻 -->
      <section class="qt-step">
        <header class="qt-step-head">
          <span class="qt-badge">02</span>
          <strong>所属研究科与专攻</strong>
          <small>可点选已有层级复用</small>
        </header>

        <div v-if="existingSchools.length > 0" class="qt-chips">
          <button
            v-for="s in existingSchools"
            :key="s.id"
            type="button"
            class="qt-chip"
            :class="{ 'is-active': selectedSchoolId === s.id }"
            @click="pickSchool(s.id, s.name)"
          >
            {{ s.name }}
          </button>
        </div>

        <label class="qt-label">
          <span>研究科 / 学院名称 *</span>
          <Input
            v-model:value="schoolName"
            :disabled="busy"
            placeholder="如：情報理工学系研究科"
            @change="
              if (
                selectedSchoolId &&
                existingSchools.find((s) => s.id === selectedSchoolId)?.name !==
                  schoolName.trim()
              ) {
                selectedSchoolId = '';
                selectedMajorId = '';
              }
            "
          />
        </label>

        <div v-if="existingMajors.length > 0" class="qt-chips">
          <button
            v-for="m in existingMajors"
            :key="m.id"
            type="button"
            class="qt-chip"
            :class="{ 'is-active': selectedMajorId === m.id }"
            @click="pickMajor(m.id, m.name)"
          >
            {{ m.name }}
          </button>
        </div>

        <label class="qt-label">
          <span>专攻 / 系名称 *</span>
          <Input
            v-model:value="majorName"
            :disabled="busy"
            placeholder="如：コンピュータ科学専攻"
            @change="
              if (
                selectedMajorId &&
                existingMajors.find((m) => m.id === selectedMajorId)?.name !==
                  majorName.trim()
              ) {
                selectedMajorId = '';
              }
            "
          />
        </label>
      </section>

      <!-- 3. 研究室与教授 -->
      <section class="qt-step">
        <header class="qt-step-head">
          <span class="qt-badge">03</span>
          <strong>目标研究室与指导老师</strong>
          <small>老师信息选填，可后续补充</small>
        </header>

        <div class="qt-two-col">
          <label class="qt-label">
            <span>指导老师姓名（选填）</span>
            <Input
              v-model:value="professorName"
              :disabled="busy"
              placeholder="如：佐藤 健一"
            />
          </label>
          <label class="qt-label">
            <span>职称</span>
            <Select
              v-accessible-select
              v-model:value="professorTitle"
              :disabled="busy"
              aria-label="老师职称"
              :options="titleOptions"
            />
          </label>
        </div>

        <label class="qt-label">
          <span>
            研究室名称 *
            <button
              v-if="suggestedLabName"
              type="button"
              class="qt-suggest-btn"
              @click="labName = suggestedLabName"
            >
              一键填入「{{ suggestedLabName }}」
            </button>
          </span>
          <Input
            v-model:value="labName"
            :disabled="busy"
            placeholder="如：视觉与表征智能研究室 / 佐藤研究室"
          />
        </label>

        <label class="qt-label">
          <span>研究方向关键词（选填）</span>
          <Input
            v-model:value="research"
            :disabled="busy"
            placeholder="如：多模态大模型、计算机视觉、编译优化"
          />
        </label>

        <div class="qt-two-col">
          <label class="qt-label">
            <span>老师联系邮箱（选填）</span>
            <Input
              v-model:value="professorEmail"
              :disabled="busy"
              placeholder="prof@example.ac.jp"
            />
          </label>
          <label class="qt-label">
            <span>研究室官网（选填）</span>
            <Input
              v-model:value="labWebsite"
              :disabled="busy"
              placeholder="https://..."
            />
          </label>
        </div>
      </section>

      <Checkbox v-model:checked="activateTarget" :disabled="busy">
        立即设为「想考目标」并初始化 7 阶段申请工作台（总览与修考之路同步显示）
      </Checkbox>

      <p v-if="errorText" class="qt-error" role="alert">{{ errorText }}</p>

      <footer class="qt-footer">
        <Button :disabled="!canSave || busy" @click="submit(false)">
          保存并继续加同校研究室
        </Button>
        <Button
          type="primary"
          :loading="busy"
          :disabled="!canSave"
          @click="submit(true)"
        >
          <span>{{ activateTarget ? '保存并进入工作台' : '保存档案' }}</span>
          <ExplorerIcon name="arrow" />
        </Button>
      </footer>
    </div>
  </Drawer>
</template>

<style scoped>
.qt-drawer {
  display: grid;
  gap: 18px;
}

.qt-lead {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--jg-muted);
}

.qt-step {
  display: grid;
  gap: 12px;
  padding: 15px 16px;
  background: var(--jg-surface);
  border: 1px solid var(--jg-line);
  border-radius: 14px;
}

.qt-step-head {
  display: flex;
  gap: 8px;
  align-items: center;
}

.qt-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  font-size: 11px;
  font-weight: 700;
  color: var(--jg-accent-text);
  background: var(--jg-accent-soft);
  border-radius: 7px;
}

.qt-step-head strong {
  font-size: 13.5px;
  font-weight: 650;
  color: var(--jg-text);
}

.qt-step-head small {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--jg-muted);
}

.qt-uni-matched {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 9px 12px;
  background: var(--jg-accent-soft);
  border: 1px solid var(--jg-line);
  border-radius: 10px;
}

.qt-crest {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 32px;
  height: 32px;
  overflow: hidden;
  background: #fff;
  border-radius: 8px;
}

.qt-crest.is-sm {
  width: 26px;
  height: 26px;
  border-radius: 6px;
}

.qt-suggest-list {
  display: grid;
  gap: 4px;
  max-height: 210px;
  padding: 6px;
  margin-top: 6px;
  overflow-y: auto;
  background: var(--jg-bg, #fff);
  border: 1px solid var(--jg-line);
  border-radius: 10px;
}

.qt-suggest-item {
  display: flex;
  gap: 10px;
  align-items: center;
  width: 100%;
  padding: 6px 8px;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 8px;
}

.qt-suggest-item:hover {
  background: var(--jg-accent-soft);
}

.qt-suggest-meta {
  display: grid;
  min-width: 0;
}

.qt-suggest-meta strong {
  font-size: 12.5px;
  color: var(--jg-text);
}

.qt-suggest-meta small {
  font-size: 11px;
  color: var(--jg-muted);
}

.qt-uni-matched strong {
  display: block;
  font-size: 13px;
  color: var(--jg-text);
}

.qt-uni-matched span {
  display: block;
  font-size: 11.5px;
  color: var(--jg-muted);
}

.qt-inline-two {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
}

.qt-hint {
  font-size: 12px;
  color: var(--jg-muted);
}

.qt-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.qt-chip {
  padding: 4px 10px;
  font-size: 12px;
  color: var(--jg-secondary);
  cursor: pointer;
  background: var(--jg-bg, transparent);
  border: 1px solid var(--jg-line);
  border-radius: 999px;
  transition: all 0.15s ease;
}

.qt-chip.is-active,
.qt-chip:hover {
  font-weight: 600;
  color: var(--jg-accent-text);
  background: var(--jg-accent-soft);
  border-color: var(--jg-accent);
}

.qt-label {
  display: grid;
  gap: 6px;
  font-size: 12px;
  color: var(--jg-secondary);
}

.qt-suggest-btn {
  padding: 0 6px;
  margin-left: 6px;
  font-size: 11.5px;
  color: var(--jg-accent-text);
  cursor: pointer;
  background: var(--jg-accent-soft);
  border: 1px solid var(--jg-line);
  border-radius: 6px;
}

.qt-two-col {
  display: grid;
  grid-template-columns: 1.25fr 0.85fr;
  gap: 10px;
}

.qt-error {
  margin: 0;
  font-size: 12.5px;
  color: var(--jg-danger, #dc2626);
}

.qt-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
  padding-top: 8px;
  border-top: 1px solid var(--jg-line);
}

@media (max-width: 560px) {
  .qt-two-col {
    grid-template-columns: 1fr;
  }
}
</style>
