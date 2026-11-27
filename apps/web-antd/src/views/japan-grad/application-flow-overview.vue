<script setup lang="ts">
import type { AdmissionBatch } from './foundation-types';

import { computed, onMounted, onUnmounted, ref } from 'vue';

import { buildPlannerEvents } from './application-calendar';
import { agendaGroups, FLOW_STAGES } from './application-flow-model';
import ExplorerIcon from './components/explorer-icon.vue';
import UniversityLogo from './components/university-logo.vue';
import { useExplorerStore } from './explorer';
import { labContext } from './lab-targets';
import { localApi } from './local-api';

import './application-flow-prototype.css';
import './optical-views.css';

interface Summary {
  id: string;
  lab_id: string;
  batch_id: null | string;
  workflow: { currentStage: null | string };
  materials: {
    id: string;
    title: string;
    complete: boolean;
    fileCount: number;
  }[];
}

const store = useExplorerStore();
const rows = ref<Summary[]>([]);
const errorMessage = ref('');
const loading = ref(true);
const batches = ref<Record<string, AdmissionBatch>>({});
const ringReady = ref(false);

const overviewRef = ref<HTMLElement>();
let parFrame = 0;
let parX = 0;
let parY = 0;
function onHeroMove(event: PointerEvent) {
  if (event.pointerType === 'touch' || !overviewRef.value) return;
  const rect = overviewRef.value.getBoundingClientRect();
  parX = ((event.clientX - rect.left) / rect.width - 0.5) * 16;
  parY = ((event.clientY - rect.top) / rect.height - 0.5) * 12;
  if (!parFrame) {
    parFrame = requestAnimationFrame(() => {
      overviewRef.value?.style.setProperty('--par-x', `${parX.toFixed(2)}px`);
      overviewRef.value?.style.setProperty('--par-y', `${parY.toFixed(2)}px`);
      parFrame = 0;
    });
  }
}
function resetHeroParallax() {
  if (parFrame) {
    cancelAnimationFrame(parFrame);
    parFrame = 0;
  }
  overviewRef.value?.style.setProperty('--par-x', '0px');
  overviewRef.value?.style.setProperty('--par-y', '0px');
}

const targets = computed(() =>
  store.labs
    .filter((l) => l.wantApply)
    .flatMap((l) => {
      const t = labContext(store, l.id);
      return t ? [t] : [];
    }),
);

const items = computed(() =>
  rows.value.flatMap((row) => {
    const target = targets.value.find((t) => t.lab.id === row.lab_id);
    if (!target) return [];
    const stageIndex = FLOW_STAGES.findIndex(
      (s) => s.id === row.workflow.currentStage,
    );
    return [
      {
        ...row,
        target,
        batch: row.batch_id ? batches.value[row.batch_id] : undefined,
        pending: row.materials.filter((m) => !m.complete),
        stageIndex,
        stage:
          FLOW_STAGES.find((s) => s.id === row.workflow.currentStage)?.label ||
          '申请阶段未设置',
      },
    ];
  }),
);

const events = computed(() =>
  agendaGroups(
    buildPlannerEvents(targets.value, 'all').filter((e) =>
      ['exam', 'followup', 'interview', 'result', 'written'].includes(e.kind),
    ),
  ),
);

const outerCirc = 2 * Math.PI * 42;
const innerCirc = 2 * Math.PI * 29;

const outerOffset = computed(() => {
  if (!ringReady.value) return outerCirc;
  const first = items.value[0];
  let ratio = 0;
  if (first && first.stageIndex >= 0) {
    ratio = (first.stageIndex + 1) / FLOW_STAGES.length;
  } else if (targets.value.length > 0) {
    ratio = 0.14;
  }
  return outerCirc * (1 - ratio);
});

const innerOffset = computed(() => {
  if (!ringReady.value) return innerCirc;
  const total = items.value.reduce((s, item) => s + item.materials.length, 0);
  const done = items.value.reduce(
    (s, item) => s + item.materials.filter((m) => m.complete).length,
    0,
  );
  return innerCirc * (1 - (total > 0 ? done / total : 0));
});

async function load() {
  loading.value = true;
  try {
    await store.load();
    const [summary, lists] = await Promise.all([
      localApi<Summary[]>('/applications/summary'),
      Promise.all(
        [...new Set(targets.value.map((item) => item.major.id))].map((id) =>
          localApi<AdmissionBatch[]>(`/foundation/majors/${id}/batches`),
        ),
      ),
    ]);
    rows.value = summary;
    batches.value = Object.fromEntries(
      lists.flat().map((item) => [item.id, item]),
    );
    errorMessage.value = '';
    requestAnimationFrame(() => {
      ringReady.value = true;
    });
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : '读取申请进度失败';
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void load();
  window.addEventListener('focus', load);
  window.addEventListener('juai:application-change', load);
});
onUnmounted(() => {
  resetHeroParallax();
  window.removeEventListener('focus', load);
  window.removeEventListener('juai:application-change', load);
});
</script>

<template>
  <section
    ref="overviewRef"
    class="flow-prototype juai-design op-overview"
    @pointermove="onHeroMove"
    @pointerleave="resetHeroParallax"
  >
    <!-- 现代光感水庭全景 + 悬浮毛玻璃双轨圆环仪表舱 -->
    <div class="op-hero-grid">
      <div class="op-hero-copy op-stagger" style="

--stagger: 0">
        <p class="op-kicker">
          <span>OPTICAL WORKSPACE</span>
          <span>·</span>
          <span>修考之路实时摘要</span>
        </p>
        <h1>申请总览</h1>
        <p class="op-hero-tagline">把考学目标化作清晰生长的轨迹。</p>
        <p class="op-hero-lead">
          同步追踪申请阶段、待准备材料缺项与已记录的笔试/入试面试坐标。
        </p>
        <div class="op-hero-actions">
          <RouterLink
            to="/japan-grad/journey"
            class="op-capsule-btn is-primary"
          >
            <span>进入修考之路</span>
            <ExplorerIcon name="arrow" />
          </RouterLink>
          <RouterLink to="/japan-grad/universities" class="op-capsule-btn">
            <span>浏览院校名录 ({{ store.universities.length }})</span>
          </RouterLink>
        </div>
      </div>

      <div class="op-visual-stage op-stagger" style="

--stagger: 1">
        <div class="op-campus-frame">
          <img
            class="op-campus-img"
            src="/images/modern/campus-atrium.jpg"
            alt="现代日本大学混凝土与玻璃连廊水庭意象"
            loading="eager"
          />
        </div>
        <div class="op-water-vignette" aria-hidden="true">
          <img src="/images/welcome/campus-light.jpg" alt="" loading="lazy" />
        </div>

        <div class="op-glass-pod">
          <svg
            class="op-ring-svg"
            viewBox="0 0 100 100"
            aria-label="阶段与材料双轨进度环"
          >
            <circle class="op-ring-track" cx="50" cy="50" r="42" />
            <circle
              class="op-ring-outer"
              cx="50"
              cy="50"
              r="42"
              :stroke-dasharray="outerCirc"
              :stroke-dashoffset="outerOffset"
            />
            <circle
              class="op-ring-track"
              cx="50"
              cy="50"
              r="29"
              style=" opacity: 0.45;stroke-width: 5.5"
            />
            <circle
              class="op-ring-inner"
              cx="50"
              cy="50"
              r="29"
              :stroke-dasharray="innerCirc"
              :stroke-dashoffset="innerOffset"
            />
          </svg>
          <div class="op-pod-metrics">
            <div class="op-pod-stat">
              <strong>{{ items.length }}</strong>
              <span>申请目标</span>
            </div>
            <div class="op-pod-stat">
              <strong>{{ store.universities.length }}</strong>
              <span>收录院校</span>
            </div>
            <div class="op-pod-stat">
              <strong>{{ store.majors.length }}</strong>
              <span>目标专攻</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <p v-if="errorMessage" role="alert" class="flow-alert">
      {{ errorMessage }}
    </p>
    <p v-if="loading" role="status" class="flow-muted">正在读取申请进度…</p>

    <!-- 流光扫描时间刻度尺（Horizon Time Ruler） -->
    <section class="op-horizon op-stagger" style="

--stagger: 2">
      <header class="op-section-bar">
        <h2>Horizon · 原时间线与考试日程坐标</h2>
        <RouterLink to="/japan-grad/calendar" class="flow-text-action">
          打开完整日历 <ExplorerIcon name="arrow" />
        </RouterLink>
      </header>
      <div class="op-ruler-line" aria-hidden="true"></div>
      <div class="op-ruler-ticks" aria-hidden="true"></div>

      <div v-if="events.length" class="op-pin-list">
        <div v-for="event in events" :key="event.id" class="op-pin">
          <span class="op-pin-dot"></span>
          <div class="op-pin-body">
            <strong>{{ event.title }} · {{ event.start }}</strong>
            <small>
              {{ event.universityName }} · {{ event.labName }} ·
              原时间线记录，适用范围以原通知为准
            </small>
          </div>
        </div>
      </div>
      <p v-else class="flow-muted" style="margin: 0; font-size: 13px">
        尚无已记录的考试日期。
      </p>
    </section>

    <!-- 无框连续七阶段推进节点流 -->
    <section class="op-stagger" style="

--stagger: 3">
      <header class="op-section-bar">
        <h2>Active Pipelines · 我的申请目标</h2>
        <span style="font-size: 12px; color: var(--jg-muted)">
          {{ items.length }} 个申请目标
        </span>
      </header>

      <article
        v-for="(item, idx) in items"
        :key="item.id"
        class="op-pipeline-row op-stagger"
        :style="{ '--stagger': idx + 4 }"
      >
        <div class="op-pipeline-top">
          <div class="op-crest-pair">
            <span class="op-medallion">
              <UniversityLogo
                :name="item.target.university.name"
                :catalog-id="item.target.university.catalogId"
                :logo-id="item.target.university.logoId"
              />
            </span>
            <div class="op-identity">
              <h3>{{ item.target.lab.name }}</h3>
              <p>
                {{ item.target.university.name }} ·
                {{ item.target.major.name }} ·
                {{ item.batch?.label || '未指定招生批次' }}
              </p>
              <p v-if="item.batch">
                考试 {{ item.batch.examDate || '未确认' }} · 面试
                {{ item.batch.interviewDate || '未确认' }}
              </p>
            </div>
          </div>

          <span class="flow-state-label">{{ item.stage }}</span>
        </div>

        <div class="op-node-track" aria-label="申请阶段推进轨">
          <div
            v-for="(stage, sIdx) in FLOW_STAGES"
            :key="stage.id"
            class="op-node"
            :class="{
              'is-done': item.stageIndex >= 0 && sIdx < item.stageIndex,
              'is-active': stage.id === item.workflow.currentStage,
            }"
          >
            <span class="op-node-dot"></span>
            <span>{{ stage.label }}</span>
          </div>
        </div>

        <div class="op-pipeline-foot">
          <div v-if="item.materials.length">
            <strong>{{ item.pending.length }}</strong> 项材料待准备 ·
            {{ item.materials.filter((m) => !m.fileCount).length }} 项尚无文件
          </div>
          <div v-else>材料清单尚未建立</div>

          <RouterLink
            :to="`/japan-grad/applications/labs/${item.lab_id}?target=${item.id}`"
            class="op-capsule-btn"
          >
            <span>继续准备</span>
            <ExplorerIcon name="arrow" />
          </RouterLink>
        </div>

        <div v-if="item.pending.length" class="flow-missing-list">
          <span v-for="material in item.pending" :key="material.id">{{
            material.title
          }}</span>
        </div>
      </article>

      <div
        v-if="!loading && !items.length"
        class="flow-empty-copy"
        style="padding: 24px 0; border-top: 1px solid var(--jg-line)"
      >
        尚无申请目标。<RouterLink to="/japan-grad/journey">
          前往修考之路选择研究室
        </RouterLink>
      </div>

      <div
        v-if="targets.some((t) => !rows.some((r) => r.lab_id === t.lab.id))"
        style="
          display: flex;
          flex-wrap: wrap;
          gap: 10px 18px;
          padding-top: 16px;
        "
      >
        <RouterLink
          v-for="target in targets.filter(
            (t) => !rows.some((r) => r.lab_id === t.lab.id),
          )"
          :key="target.lab.id"
          :to="`/japan-grad/applications/labs/${target.lab.id}`"
          class="flow-text-action"
        >
          为 {{ target.lab.name }} 建立申请目标 →
        </RouterLink>
      </div>
    </section>
  </section>
</template>
