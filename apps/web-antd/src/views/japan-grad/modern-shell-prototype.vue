<script setup lang="ts">
import type { FlowStageId } from './application-flow-model';
import type { MailRecord } from './communications';
import type { StoredDocument } from './documents';
import type { AdmissionBatch } from './foundation-types';

import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import { buildPlannerEvents } from './application-calendar';
import { agendaGroups, FLOW_STAGES } from './application-flow-model';
import BrandMark from './components/brand-mark.vue';
import ExplorerIcon from './components/explorer-icon.vue';
import QuickJump from './components/quick-jump.vue';
import UniversityLogo from './components/university-logo.vue';
import { useExplorerStore } from './explorer';
import { labContext, labPath, majorPath } from './lab-targets';
import { localApi } from './local-api';
import {
  formatYen,
  universityBudgetTotals,
  universityFees,
} from './university-fees';

import './modern-shell-prototype.css';

type ScreenId = 'directory' | 'mail' | 'overview' | 'workspace';

interface SummaryRow {
  id: string;
  lab_id: string;
  batch_id: null | string;
  workflow: { currentStage: null | string };
  materials: {
    complete: boolean;
    fileCount: number;
    id: string;
    title: string;
  }[];
}

interface TargetDetail {
  id: string;
  batch_id: null | string;
  workflow?: {
    currentStage?: FlowStageId | null;
    stages?: Record<string, Record<string, string>>;
  };
  materials: {
    complete: boolean;
    files: StoredDocument[];
    id: string;
    notes: string;
    title: string;
  }[];
  mails: (MailRecord & { documents?: StoredDocument[] })[];
}

const route = useRoute();
const router = useRouter();
const store = useExplorerStore();

const rootRef = ref<HTMLElement>();
const dockRef = ref<HTMLElement>();

const themeMode = ref<'dark' | 'light'>(
  route.query.theme === 'dark' ? 'dark' : 'light',
);
const collapsed = ref(route.query.collapsed === '1');
const motionPaused = ref(false);
const prefersReduced = ref(false);
const mobileNavOpen = ref(false);
const userMenuOpen = ref(false);
const jumpOpen = ref(false);
const screen = ref<ScreenId>(
  route.query.screen === 'workspace' ||
    route.query.screen === 'mail' ||
    route.query.screen === 'directory'
    ? route.query.screen
    : 'overview',
);
const dirQuery = ref('');
const aiHint = ref('');

const jumpKey = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
const motionEnabled = computed(
  () => !motionPaused.value && !prefersReduced.value,
);

// Live Tokyo (JST) clock
const jstClock = ref('');
let clockTimer: ReturnType<typeof setInterval> | undefined;
function updateJstClock() {
  try {
    jstClock.value = new Intl.DateTimeFormat('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Tokyo',
    }).format(new Date());
  } catch {
    jstClock.value = '';
  }
}

// 1. rAF Cursor Spotlight & 3D Hero Parallax Engine
let rafId = 0;
let pendingSpotX = 0;
let pendingSpotY = 0;
let pendingParX = 0;
let pendingParY = 0;

function handleCanvasPointerMove(event: PointerEvent) {
  if (!motionEnabled.value || event.pointerType === 'touch' || !rootRef.value)
    return;
  const rect = rootRef.value.getBoundingClientRect();
  pendingSpotX = event.clientX - rect.left;
  pendingSpotY = event.clientY - rect.top;
  pendingParX = ((event.clientX - rect.left) / rect.width - 0.5) * 18;
  pendingParY = ((event.clientY - rect.top) / rect.height - 0.5) * 14;

  if (!rafId) {
    rafId = requestAnimationFrame(() => {
      if (rootRef.value) {
        rootRef.value.style.setProperty(
          '--spot-x',
          `${pendingSpotX.toFixed(1)}px`,
        );
        rootRef.value.style.setProperty(
          '--spot-y',
          `${pendingSpotY.toFixed(1)}px`,
        );
        rootRef.value.style.setProperty(
          '--par-x',
          `${pendingParX.toFixed(2)}px`,
        );
        rootRef.value.style.setProperty(
          '--par-y',
          `${pendingParY.toFixed(2)}px`,
        );
      }
      rafId = 0;
    });
  }
}

function resetParallax() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  rootRef.value?.style.setProperty('--par-x', '0px');
  rootRef.value?.style.setProperty('--par-y', '0px');
}

// 2. Animated Ring Sweep & Count-Up Readouts
const ringArmed = ref(false);
const animWanted = ref(0);
const animUniversities = ref(0);
const animMajors = ref(0);
let countFrame = 0;

function animateNumbers(targetW: number, targetU: number, targetM: number) {
  cancelAnimationFrame(countFrame);
  if (!motionEnabled.value) {
    animWanted.value = targetW;
    animUniversities.value = targetU;
    animMajors.value = targetM;
    return;
  }
  const start = performance.now();
  const duration = 680;
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - (1 - t) ** 3;
    animWanted.value = Math.round(targetW * eased);
    animUniversities.value = Math.round(targetU * eased);
    animMajors.value = Math.round(targetM * eased);
    if (t < 1) countFrame = requestAnimationFrame(tick);
  };
  countFrame = requestAnimationFrame(tick);
}

// 3. Sliding Pill Glider on Floating Glass Dock
const gliderStyle = ref({ transform: 'translateX(6px)', width: '92px' });

function syncDockGlider() {
  if (!dockRef.value) return;
  const activeBtn = dockRef.value.querySelector<HTMLElement>(
    '.ms-dock-item.is-active',
  );
  if (!activeBtn) return;
  gliderStyle.value = {
    transform: `translateX(${activeBtn.offsetLeft}px)`,
    width: `${activeBtn.offsetWidth}px`,
  };
}

const summaries = ref<SummaryRow[]>([]);
const batches = ref<Record<string, AdmissionBatch>>({});
const selectedLabId = ref('');
const activeTargetDetail = ref<null | TargetDetail>(null);
const selectedStageId = ref<FlowStageId>('prepare');
const loadingData = ref(true);

const wantedTargets = computed(() =>
  store.labs
    .filter((lab) => lab.wantApply)
    .flatMap((lab) => {
      const ctx = labContext(store, lab.id);
      return ctx ? [ctx] : [];
    }),
);

const allLabTargets = computed(() =>
  store.labs.flatMap((lab) => {
    const ctx = labContext(store, lab.id);
    return ctx ? [ctx] : [];
  }),
);

const overviewItems = computed(() => {
  if (summaries.value.length > 0) {
    return summaries.value.flatMap((row) => {
      const target =
        wantedTargets.value.find((t) => t.lab.id === row.lab_id) ??
        allLabTargets.value.find((t) => t.lab.id === row.lab_id);
      if (!target) return [];
      const currentStage = row.workflow?.currentStage ?? null;
      const stageIndex = FLOW_STAGES.findIndex((s) => s.id === currentStage);
      return [
        {
          id: row.id,
          labId: target.lab.id,
          target,
          batch: row.batch_id ? batches.value[row.batch_id] : undefined,
          currentStage,
          stageIndex,
          stageLabel:
            FLOW_STAGES.find((s) => s.id === currentStage)?.label ||
            '阶段待设定',
          materials: row.materials,
          doneCount: row.materials.filter((m) => m.complete).length,
          pending: row.materials.filter((m) => !m.complete),
        },
      ];
    });
  }
  return wantedTargets.value.map((target) => ({
    id: target.lab.id,
    labId: target.lab.id,
    target,
    batch: undefined,
    currentStage: null,
    stageIndex: -1,
    stageLabel: '阶段待设定',
    materials: [],
    doneCount: 0,
    pending: [],
  }));
});

const stageRingCircumference = 2 * Math.PI * 42;
const innerRingCircumference = 2 * Math.PI * 29;

const stageRingOffset = computed(() => {
  if (!ringArmed.value) return stageRingCircumference;
  const first = overviewItems.value[0];
  let ratio = 0;
  if (first && first.stageIndex >= 0) {
    ratio = (first.stageIndex + 1) / FLOW_STAGES.length;
  } else if (wantedTargets.value.length > 0) {
    ratio = 0.16;
  }
  return stageRingCircumference * (1 - ratio);
});

const materialRingOffset = computed(() => {
  if (!ringArmed.value) return innerRingCircumference;
  const total = overviewItems.value.reduce(
    (s, item) => s + item.materials.length,
    0,
  );
  const done = overviewItems.value.reduce((s, item) => s + item.doneCount, 0);
  const ratio = total > 0 ? done / total : 0;
  return innerRingCircumference * (1 - ratio);
});

const recordedEvents = computed(() =>
  agendaGroups(
    buildPlannerEvents(
      wantedTargets.value.length > 0
        ? wantedTargets.value
        : allLabTargets.value,
      'all',
    ).filter((e) =>
      ['exam', 'followup', 'interview', 'result', 'written'].includes(e.kind),
    ),
  ),
);

const currentWorkspaceTarget = computed(() => {
  const pool =
    wantedTargets.value.length > 0 ? wantedTargets.value : allLabTargets.value;
  return (
    pool.find((item) => item.lab.id === selectedLabId.value) ?? pool[0] ?? null
  );
});

const currentBatch = computed(() => {
  const id = activeTargetDetail.value?.batch_id;
  return id ? batches.value[id] : undefined;
});

const enrichedUniversities = computed(() => {
  const q = dirQuery.value.trim().toLowerCase();
  return store.universities
    .filter((u) => {
      if (!q) return true;
      return [u.name, u.japaneseName, u.region, u.location, u.category]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q));
    })
    .map((u) => {
      const schools = store.schools.filter((s) => s.universityId === u.id);
      const schoolIds = new Set(schools.map((s) => s.id));
      const majors = store.majors.filter((m) => schoolIds.has(m.schoolId));
      const majorIds = new Set(majors.map((m) => m.id));
      const labs = store.labs.filter((l) => majorIds.has(l.majorId));
      const fees = universityFees(u);
      const budget = universityBudgetTotals(u);
      const adm = Number(fees.admissionFee || 0);
      const tui = Number(fees.annualTuition || 0);
      const living =
        (Number(u.monthlyRent || 0) + Number(u.monthlyLivingExpenses || 0)) *
        12;
      const sum = adm + tui + living;
      return {
        university: u,
        schoolCount: schools.length,
        majorCount: majors.length,
        labCount: labs.length,
        firstYearFee:
          budget.firstYear === ''
            ? '费用待确认'
            : `¥ ${formatYen(budget.firstYear)}`,
        hasFeeBreakdown: sum > 0,
        admPct: sum > 0 ? Math.max(12, Math.round((adm / sum) * 100)) : 0,
        tuiPct: sum > 0 ? Math.max(20, Math.round((tui / sum) * 100)) : 0,
        livPct:
          sum > 0 && living > 0
            ? Math.max(12, Math.round((living / sum) * 100))
            : 0,
        admissionText: fees.admissionFee
          ? `入学金 ¥${formatYen(fees.admissionFee)}`
          : '入学金待确认',
        tuitionText: fees.annualTuition
          ? `学费 ¥${formatYen(fees.annualTuition)}`
          : '学费待确认',
      };
    });
});

function formatHumanDate(raw?: string) {
  if (!raw) return '时间未填写';
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}:\d{2}))?/.exec(
    raw.trim(),
  );
  if (!match) return raw;
  const [, year, month, day, hm] = match;
  return hm ? `${year}.${month}.${day} ${hm}` : `${year}.${month}.${day}`;
}

async function loadTargetDetail(labId: string) {
  if (!labId) {
    activeTargetDetail.value = null;
    return;
  }
  try {
    const list = await localApi<TargetDetail[]>(`/applications/labs/${labId}`);
    const first = list[0] ?? null;
    activeTargetDetail.value = first;
    if (first?.workflow?.currentStage) {
      selectedStageId.value = first.workflow.currentStage;
    }
  } catch {
    activeTargetDetail.value = null;
  }
}

function triggerHeroSweep() {
  ringArmed.value = false;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      ringArmed.value = true;
      animateNumbers(
        wantedTargets.value.length,
        store.universities.length,
        store.majors.length,
      );
    });
  });
}

async function bootstrapData() {
  loadingData.value = true;
  try {
    await store.load();
    const majorIds = [...new Set(store.majors.map((m) => m.id))];
    const [summaryRes, batchLists] = await Promise.all([
      localApi<SummaryRow[]>('/applications/summary').catch(() => []),
      Promise.all(
        majorIds.map((id) =>
          localApi<AdmissionBatch[]>(`/foundation/majors/${id}/batches`).catch(
            () => [],
          ),
        ),
      ),
    ]);
    summaries.value = summaryRes;
    batches.value = Object.fromEntries(batchLists.flat().map((b) => [b.id, b]));
    const initialLab =
      wantedTargets.value[0]?.lab.id ?? allLabTargets.value[0]?.lab.id ?? '';
    selectedLabId.value = initialLab;
    if (initialLab) {
      await loadTargetDetail(initialLab);
    }
    triggerHeroSweep();
  } finally {
    loadingData.value = false;
  }
}

watch(selectedLabId, (id) => {
  aiHint.value = '';
  if (id) void loadTargetDetail(id);
});

watch([themeMode, collapsed, screen], () => {
  void router.replace({
    query: {
      ...route.query,
      theme: themeMode.value,
      collapsed: collapsed.value ? '1' : '0',
      screen: screen.value,
    },
  });
  void nextTick(() => {
    syncDockGlider();
    if (screen.value === 'overview') triggerHeroSweep();
  });
});

function switchScreen(next: ScreenId) {
  screen.value = next;
  mobileNavOpen.value = false;
  userMenuOpen.value = false;
}

function handleKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    jumpOpen.value = true;
  } else if (
    event.key === '[' &&
    !['INPUT', 'SELECT', 'TEXTAREA'].includes(
      (event.target as HTMLElement | null)?.tagName ?? '',
    )
  ) {
    collapsed.value = !collapsed.value;
  }
}

let motionMedia: MediaQueryList | undefined;
function syncReducedMotion() {
  prefersReduced.value = motionMedia?.matches ?? false;
  if (prefersReduced.value) resetParallax();
}

onMounted(() => {
  motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
  syncReducedMotion();
  motionMedia.addEventListener('change', syncReducedMotion);
  updateJstClock();
  clockTimer = setInterval(updateJstClock, 30_000);
  void bootstrapData();
  void nextTick(syncDockGlider);
  window.addEventListener('resize', syncDockGlider);
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  resetParallax();
  cancelAnimationFrame(countFrame);
  motionMedia?.removeEventListener('change', syncReducedMotion);
  if (clockTimer) clearInterval(clockTimer);
  window.removeEventListener('resize', syncDockGlider);
  window.removeEventListener('keydown', handleKeydown);
});

const navPrimary = computed(() => [
  {
    id: 'overview' as const,
    label: '志望总览轨迹',
    icon: 'home',
    count:
      overviewItems.value.length > 0 ? overviewItems.value.length : undefined,
  },
  {
    id: 'workspace' as const,
    label: '修考推进丝线',
    icon: 'notebook',
    count:
      wantedTargets.value.length > 0 ? wantedTargets.value.length : undefined,
  },
  {
    id: 'mail' as const,
    label: '教授联络流',
    icon: 'mail',
    count:
      (activeTargetDetail.value?.mails?.length ?? 0) > 0
        ? activeTargetDetail.value?.mails?.length
        : undefined,
  },
  {
    id: 'directory' as const,
    label: '院校与费用光谱',
    icon: 'grid',
    count:
      store.universities.length > 0 ? store.universities.length : undefined,
  },
]);

const navLinks = [
  { to: '/japan-grad/calendar', label: '日历时间表', icon: 'calendar' },
  { to: '/japan-grad/files', label: '资料归档库', icon: 'folder' },
  { to: '/japan-grad/experiences', label: '前辈经验帖', icon: 'book' },
  { to: '/japan-grad/collection', label: '网页智能采集', icon: 'globe' },
];
</script>

<template>
  <div
    ref="rootRef"
    class="ms-root"
    :class="{ 'is-still': !motionEnabled }"
    :data-theme="themeMode"
    @pointermove="handleCanvasPointerMove"
    @pointerleave="resetParallax"
  >
    <div
      v-if="mobileNavOpen"
      class="ms-backdrop"
      @click="mobileNavOpen = false"
    ></div>

    <!-- Collapsible Modern Left Sidebar -->
    <aside
      class="ms-sidebar"
      :class="{
        'is-collapsed': collapsed,
        'is-mobile-open': mobileNavOpen,
      }"
      aria-label="可折叠现代侧边栏"
    >
      <div class="ms-sidebar-top">
        <button
          type="button"
          class="ms-brand-btn"
          :title="collapsed ? 'JUAI 考学空间' : undefined"
          @click="switchScreen('overview')"
        >
          <BrandMark />
          <span v-if="!collapsed" class="ms-brand-copy">
            <strong>JUAI</strong>
            <small>日本大学院考学空间</small>
          </span>
        </button>
        <button
          type="button"
          class="ms-icon-btn"
          :aria-label="collapsed ? '展开左侧边栏' : '收起左侧边栏'"
          :title="collapsed ? '展开侧边栏 [' : '收起侧边栏 ['"
          @click="collapsed = !collapsed"
        >
          <ExplorerIcon name="panel-left" />
        </button>
      </div>

      <button
        type="button"
        class="ms-search-pill"
        aria-label="打开全局快速搜索"
        :title="collapsed ? `快速搜索 (${jumpKey})` : undefined"
        @click="jumpOpen = true"
      >
        <ExplorerIcon name="search" />
        <template v-if="!collapsed">
          <span>搜索院校、老师…</span>
          <kbd>{{ jumpKey }}</kbd>
        </template>
      </button>

      <div class="ms-nav-scroll">
        <div class="ms-nav-group">
          <div v-if="!collapsed" class="ms-nav-heading">Workspace</div>
          <button
            v-for="item in navPrimary"
            :key="item.id"
            type="button"
            class="ms-nav-item"
            :class="{ 'is-active': screen === item.id }"
            :title="collapsed ? item.label : undefined"
            @click="switchScreen(item.id)"
          >
            <ExplorerIcon :name="item.icon" />
            <template v-if="!collapsed">
              <span class="ms-nav-text">{{ item.label }}</span>
              <span v-if="item.count" class="ms-nav-count">{{
                item.count
              }}</span>
            </template>
          </button>
        </div>

        <div class="ms-nav-group">
          <div v-if="!collapsed" class="ms-nav-heading">Tools</div>
          <RouterLink
            v-for="item in navLinks"
            :key="item.to"
            :to="item.to"
            class="ms-nav-item"
            :title="collapsed ? `${item.label}（正式页）` : undefined"
          >
            <ExplorerIcon :name="item.icon" />
            <span v-if="!collapsed" class="ms-nav-text">{{ item.label }}</span>
          </RouterLink>
        </div>
      </div>

      <!-- Unified User Pod -->
      <div class="ms-user-pod">
        <div v-if="userMenuOpen" class="ms-user-popover" role="menu">
          <RouterLink to="/japan-grad/settings" role="menuitem">
            <span>个人学术档案</span>
            <ExplorerIcon name="arrow" />
          </RouterLink>
          <button
            type="button"
            role="menuitem"
            @click="themeMode = themeMode === 'light' ? 'dark' : 'light'"
          >
            <span>切换{{ themeMode === 'light' ? '深色' : '浅色' }}外观</span>
            <ExplorerIcon :name="themeMode === 'light' ? 'moon' : 'sun'" />
          </button>
          <RouterLink to="/japan-grad/overview" role="menuitem">
            <span>返回当前正式版</span>
            <ExplorerIcon name="link" />
          </RouterLink>
        </div>
        <button
          type="button"
          class="ms-user-trigger"
          aria-label="个人空间与偏好"
          @click="userMenuOpen = !userMenuOpen"
        >
          <span class="ms-avatar-orb">JU</span>
          <span v-if="!collapsed" class="ms-user-info">
            <strong>个人考学空间</strong>
            <small>档案 · 外观 · 账号安全</small>
          </span>
        </button>
      </div>
    </aside>

    <!-- Optical Open Canvas with Interactive Spotlight & Aurora -->
    <div class="ms-stage">
      <div class="ms-canvas">
        <div class="ms-ambient" aria-hidden="true"></div>
        <div class="ms-cursor-spotlight" aria-hidden="true"></div>

        <!-- Minimal Top Status Ribbon -->
        <header class="ms-top-ribbon">
          <div class="ms-ribbon-left">
            <button
              type="button"
              class="ms-icon-btn ms-mobile-menu"
              aria-label="打开导航抽屉"
              @click="mobileNavOpen = true"
            >
              <ExplorerIcon name="menu" />
            </button>
            <span class="ms-live-badge">
              <i class="ms-pulse-dot"></i>
              <span>现代光感预览 · 只读同步真实数据</span>
              <template v-if="jstClock"> · 東京 JST {{ jstClock }}</template>
            </span>
          </div>

          <div class="ms-ribbon-right">
            <button
              v-if="!prefersReduced"
              type="button"
              class="ms-motion-pill"
              :aria-pressed="motionPaused"
              @click="
                motionPaused = !motionPaused;
                resetParallax();
              "
            >
              {{ motionPaused ? '开启动态' : '✦ 动态已开启' }}
            </button>
            <button
              type="button"
              class="ms-icon-btn"
              :aria-label="themeMode === 'light' ? '切换深色' : '切换浅色'"
              :title="themeMode === 'light' ? '切换深色模式' : '切换浅色模式'"
              @click="themeMode = themeMode === 'light' ? 'dark' : 'light'"
            >
              <ExplorerIcon :name="themeMode === 'light' ? 'moon' : 'sun'" />
            </button>
            <RouterLink to="/japan-grad/overview" class="ms-plain-link">
              返回正式版 →
            </RouterLink>
          </div>
        </header>

        <main class="ms-content">
          <Transition name="ms-view-fade" mode="out-in">
            <!-- ==============================================================
                 SCREEN 1: OVERVIEW (3D Parallax Campus + Sweeping Rings + Laser Ruler)
                 ============================================================== -->
            <section v-if="screen === 'overview'" key="overview">
              <div class="ms-hero-showcase">
                <div class="ms-hero-copy ms-stagger" style="

--stagger: 0">
                  <p class="ms-kicker">
                    <span>OPTICAL WORKSPACE</span>
                    <span>·</span>
                    <span>志望进度与日程总览</span>
                  </p>
                  <h1 class="ms-hero-title">把考学目标化作清晰生长的轨迹。</h1>
                  <p class="ms-hero-lead">
                    融合现代日本校园建筑光影、双轨进度圆环、地平线流光刻度尺与连续节点链，让每一次套磁、出愿与入试节点都一目了然。
                  </p>
                  <div style="display: flex; flex-wrap: wrap; gap: 10px">
                    <button
                      type="button"
                      class="ms-capsule-btn is-primary"
                      @click="switchScreen('workspace')"
                    >
                      <span>进入修考推进丝线</span>
                      <ExplorerIcon name="arrow" />
                    </button>
                    <button
                      type="button"
                      class="ms-capsule-btn"
                      @click="switchScreen('directory')"
                    >
                      <span>
                        浏览院校与费用光谱 ({{ store.universities.length }})
                      </span>
                    </button>
                  </div>
                </div>

                <!-- 3-Layer Pointer Parallax Scene -->
                <div class="ms-visual-stage ms-stagger" style="

--stagger: 1">
                  <div class="ms-campus-frame">
                    <img
                      class="ms-campus-panorama"
                      src="/images/modern/campus-atrium.jpg"
                      alt="现代日本大学混凝土与玻璃连廊水庭意象"
                      loading="eager"
                    />
                  </div>
                  <div class="ms-detail-vignette" aria-hidden="true">
                    <img
                      src="/images/welcome/campus-light.jpg"
                      alt=""
                      loading="lazy"
                    />
                  </div>

                  <!-- Foreground Parallax Glass Gauge Pod with Sweeping SVG Rings -->
                  <div class="ms-glass-gauge-pod">
                    <svg
                      class="ms-ring-svg"
                      viewBox="0 0 100 100"
                      aria-label="阶段与材料双轨进度环"
                    >
                      <circle class="ms-ring-track" cx="50" cy="50" r="42" />
                      <circle
                        class="ms-ring-progress"
                        cx="50"
                        cy="50"
                        r="42"
                        :stroke-dasharray="stageRingCircumference"
                        :stroke-dashoffset="stageRingOffset"
                      />
                      <circle
                        class="ms-ring-track"
                        cx="50"
                        cy="50"
                        r="29"
                        style=" opacity: 0.45;stroke-width: 5.5"
                      />
                      <circle
                        class="ms-ring-inner"
                        cx="50"
                        cy="50"
                        r="29"
                        :stroke-dasharray="innerRingCircumference"
                        :stroke-dashoffset="materialRingOffset"
                      />
                    </svg>
                    <div class="ms-pod-metrics">
                      <div class="ms-pod-stat">
                        <strong>{{ animWanted }}</strong>
                        <span>志望研究室</span>
                      </div>
                      <div class="ms-pod-stat">
                        <strong>{{ animUniversities }}</strong>
                        <span>收录院校</span>
                      </div>
                      <div class="ms-pod-stat">
                        <strong>{{ animMajors }}</strong>
                        <span>目标专攻</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Horizon Time Ruler with Animated Laser Sweep -->
              <div class="ms-horizon ms-stagger" style="

--stagger: 2">
                <div class="ms-horizon-head">
                  <h2>Horizon · 近期关键日程刻度尺</h2>
                  <RouterLink to="/japan-grad/calendar" class="ms-plain-link">
                    打开完整日历 →
                  </RouterLink>
                </div>
                <div class="ms-ruler-track" aria-hidden="true"></div>
                <div class="ms-ruler-ticks" aria-hidden="true"></div>
                <div v-if="recordedEvents.length > 0" class="ms-ruler-pins">
                  <div
                    v-for="ev in recordedEvents.slice(0, 4)"
                    :key="ev.id"
                    class="ms-pin"
                  >
                    <span class="ms-pin-orb"></span>
                    <div class="ms-pin-copy">
                      <strong>{{ ev.title }}</strong>
                      <small>
                        {{ ev.start }} · {{ ev.labName }}
                        <template v-if="ev.sourceIds.length > 1">
                          (+{{ ev.sourceIds.length - 1 }})
                        </template>
                      </small>
                    </div>
                  </div>
                </div>
                <p
                  v-else
                  style="margin: 0; font-size: 13px; color: var(--ms-ink-muted)"
                >
                  流光刻度尺待点亮 —
                  当前工作区尚无已确认的笔试/面试日期（不伪造推算日期）。
                </p>
              </div>

              <!-- Connected 7-Node Pipeline Stream -->
              <div class="ms-stagger" style="

--stagger: 3">
                <div class="ms-horizon-head">
                  <h2>Active Pipelines · 志望推进轨迹</h2>
                  <button
                    type="button"
                    class="ms-plain-link"
                    style="
                      padding: 0;
                      cursor: pointer;
                      background: none;
                      border: 0;
                    "
                    @click="switchScreen('directory')"
                  >
                    浏览全部院校 →
                  </button>
                </div>

                <div v-if="overviewItems.length > 0">
                  <div
                    v-for="(item, idx) in overviewItems"
                    :key="item.id"
                    class="ms-open-row ms-stagger"
                    :style="{ '--stagger': idx + 4 }"
                  >
                    <div class="ms-crest-pair">
                      <span class="ms-crest-medallion">
                        <UniversityLogo
                          :name="item.target.university.name"
                          :catalog-id="item.target.university.catalogId"
                          :logo-id="item.target.university.logoId"
                        />
                      </span>
                      <div class="ms-row-identity">
                        <h3>{{ item.target.lab.name }}</h3>
                        <p>
                          {{ item.target.university.name }} ·
                          {{ item.target.major.name }}
                        </p>
                      </div>
                    </div>

                    <div class="ms-node-pipeline" aria-label="七阶段节点流">
                      <div
                        v-for="(st, sIdx) in FLOW_STAGES"
                        :key="st.id"
                        class="ms-pipe-step"
                        :class="{
                          'is-done':
                            item.stageIndex >= 0 && sIdx < item.stageIndex,
                          'is-active': sIdx === item.stageIndex,
                        }"
                      >
                        <span class="ms-pipe-dot"></span>
                        <span>{{ st.label }}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      class="ms-capsule-btn"
                      @click="
                        selectedLabId = item.labId;
                        switchScreen('workspace');
                      "
                    >
                      <span>推进</span>
                      <ExplorerIcon name="arrow" />
                    </button>
                  </div>
                </div>

                <p
                  v-else
                  style="
                    padding: 24px 0;
                    font-size: 13.5px;
                    color: var(--ms-ink-muted);
                    border-top: 1px solid var(--ms-line);
                  "
                >
                  当前工作区尚未标记「想考」研究室，可在底部灵动岛切换至「费用光谱」查看全部已收录大学。
                </p>
              </div>
            </section>

            <!-- ==============================================================
                 SCREEN 2: WORKSPACE (Optical Prism Manuscript + Stepper)
                 ============================================================== -->
            <section v-else-if="screen === 'workspace'" key="workspace">
              <div class="ms-prism-banner ms-stagger" style="

--stagger: 0">
                <div>
                  <p class="ms-kicker">
                    <span>APPLICATION FLOW</span>
                    <template v-if="currentWorkspaceTarget">
                      <span>·</span>
                      <span>
                        {{ currentWorkspaceTarget.university.name }} /
                        {{ currentWorkspaceTarget.major.name }}
                      </span>
                    </template>
                  </p>
                  <h1 class="ms-hero-title" style="font-size: 30px">
                    {{ currentWorkspaceTarget?.lab.name || '修考推进丝线' }}
                  </h1>

                  <div
                    style="
                      display: flex;
                      flex-wrap: wrap;
                      gap: 10px 22px;
                      margin-top: 14px;
                      font-size: 13px;
                      color: var(--ms-ink-secondary);
                    "
                  >
                    <span>
                      批次：<strong>{{
                        currentBatch?.label || '未绑定（范围待确认）'
                      }}</strong>
                    </span>
                    <span>
                      笔试坐标：<strong>{{
                        currentBatch?.examDate || '未确认'
                      }}</strong>
                    </span>
                    <span>
                      面试坐标：<strong>{{
                        currentBatch?.interviewDate || '未确认'
                      }}</strong>
                    </span>
                  </div>

                  <div
                    v-if="currentWorkspaceTarget"
                    style="
                      display: flex;
                      flex-wrap: wrap;
                      gap: 10px;
                      align-items: center;
                      margin-top: 18px;
                    "
                  >
                    <select
                      v-model="selectedLabId"
                      aria-label="切换申请目标研究室"
                      style="
                        height: 35px;
                        padding: 0 14px;
                        font: inherit;
                        font-size: 13px;
                        color: var(--ms-ink);
                        background: var(--ms-surface-tint);
                        border: 0;
                        border-radius: 999px;
                      "
                    >
                      <option
                        v-for="t in wantedTargets.length > 0
                          ? wantedTargets
                          : allLabTargets"
                        :key="t.lab.id"
                        :value="t.lab.id"
                      >
                        {{ t.university.name }} · {{ t.lab.name }}
                      </option>
                    </select>
                    <RouterLink
                      :to="`/japan-grad/applications/labs/${currentWorkspaceTarget.lab.id}`"
                      class="ms-capsule-btn is-primary"
                    >
                      <span>在正式编辑台中操作</span>
                    </RouterLink>
                    <RouterLink
                      :to="labPath(currentWorkspaceTarget)"
                      class="ms-plain-link"
                    >
                      研究室档案 ↗
                    </RouterLink>
                  </div>
                </div>

                <figure class="ms-prism-figure" style="margin: 0">
                  <img
                    src="/images/modern/research-prism.jpg"
                    alt="研究计划手稿与光学棱镜蓝光折射意象"
                    loading="lazy"
                  />
                </figure>
              </div>

              <div
                class="ms-open-split ms-stagger"
                style="

 --stagger: 1;

margin-top: 26px;"
              >
                <nav class="ms-stepper-rail" aria-label="七阶段丝线导航">
                  <button
                    v-for="st in FLOW_STAGES"
                    :key="st.id"
                    type="button"
                    class="ms-step-link"
                    :class="{
                      'is-active': selectedStageId === st.id,
                      'is-current':
                        activeTargetDetail?.workflow?.currentStage === st.id,
                    }"
                    @click="selectedStageId = st.id"
                  >
                    <span>{{ st.label }}</span>
                    <small>{{ st.hint }}</small>
                  </button>
                </nav>

                <div>
                  <div
                    style="
                      display: flex;
                      flex-wrap: wrap;
                      gap: 12px;
                      align-items: center;
                      justify-content: space-between;
                      margin-bottom: 18px;
                    "
                  >
                    <div>
                      <h2 style="margin: 0; font-size: 20px; font-weight: 660">
                        {{
                          FLOW_STAGES.find((s) => s.id === selectedStageId)
                            ?.label
                        }}
                      </h2>
                      <p
                        style="
                          margin: 4px 0 0;
                          font-size: 13.5px;
                          color: var(--ms-ink-muted);
                        "
                      >
                        {{
                          FLOW_STAGES.find((s) => s.id === selectedStageId)
                            ?.hint
                        }}
                      </p>
                    </div>
                    <span class="ms-tag-pill">
                      {{
                        activeTargetDetail?.workflow?.currentStage ===
                        selectedStageId
                          ? '● 当前激活阶段'
                          : '阶段要求查阅'
                      }}
                    </span>
                  </div>

                  <div
                    style="
                      padding-top: 20px;
                      margin-top: 20px;
                      border-top: 1px solid var(--ms-line);
                    "
                  >
                    <div class="ms-horizon-head">
                      <h2>Materials · 出愿与研究计划材料流</h2>
                      <span style="font-size: 12px; color: var(--ms-ink-muted)">
                        {{
                          activeTargetDetail?.materials?.length
                            ? `${activeTargetDetail.materials.length} 项真实材料`
                            : '尚无材料条目'
                        }}
                      </span>
                    </div>

                    <div
                      v-if="activeTargetDetail?.materials?.length"
                      class="ms-thread"
                      style="margin-top: 16px"
                    >
                      <div
                        v-for="(mat, mIdx) in activeTargetDetail.materials"
                        :key="mat.id"
                        class="ms-thread-item ms-stagger"
                        :class="{ 'is-highlight': !mat.complete }"
                        :style="{ '--stagger': mIdx + 2 }"
                      >
                        <span class="ms-thread-marker"></span>
                        <div
                          style="
                            display: flex;
                            gap: 12px;
                            align-items: baseline;
                            justify-content: space-between;
                          "
                        >
                          <strong style="font-size: 15px">{{
                            mat.title
                          }}</strong>
                          <span
                            style="font-size: 12px; color: var(--ms-ink-muted)"
                          >
                            {{ mat.complete ? '已就绪' : '准备中' }} ·
                            {{ mat.files.length }} 份附件
                          </span>
                        </div>
                        <p
                          v-if="mat.notes"
                          style="
                            margin: 4px 0 0;
                            font-size: 13px;
                            color: var(--ms-ink-secondary);
                          "
                        >
                          {{ mat.notes }}
                        </p>
                      </div>
                    </div>

                    <p
                      v-else
                      style="
                        margin: 14px 0 0;
                        font-size: 13.5px;
                        color: var(--ms-ink-muted);
                      "
                    >
                      当前目标尚无已保存材料；录入后将沿左侧连续进度丝线自然展开。
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <!-- ==============================================================
                 SCREEN 3: MAIL & AI (Levitating 3D Optical Glass Sculpture)
                 ============================================================== -->
            <section v-else-if="screen === 'mail'" key="mail">
              <div class="ms-mail-hero ms-stagger" style="

--stagger: 0">
                <div>
                  <p class="ms-kicker">COMMUNICATION THREAD · 往来动态丝线</p>
                  <h1 class="ms-hero-title" style="font-size: 30px">
                    教授联络与 AI 辅助流
                  </h1>
                  <p class="ms-hero-lead" style="margin-bottom: 18px">
                    用时间丝线串联发信、回信与草稿节点，配合悬浮呼吸的光学书信雕塑与胶囊指令，告别左中右三层死板线框。
                  </p>

                  <div
                    style="
                      display: flex;
                      flex-wrap: wrap;
                      gap: 8px;
                      align-items: center;
                    "
                  >
                    <button
                      type="button"
                      class="ms-capsule-btn"
                      @click="
                        aiHint =
                          '原型只读提示：正式模式会基于真实邮件脉络提炼教授态度，此处不调用付费 AI。'
                      "
                    >
                      <ExplorerIcon name="chat" />
                      <span>提炼教授回复要点</span>
                    </button>
                    <button
                      type="button"
                      class="ms-capsule-btn"
                      @click="
                        aiHint =
                          '原型只读提示：正式模式会结合研究室方向生成跟进建议，此处不调用付费 AI。'
                      "
                    >
                      <ExplorerIcon name="highlight" />
                      <span>构思下一封跟进切入点</span>
                    </button>
                    <button
                      type="button"
                      class="ms-capsule-btn"
                      @click="
                        aiHint =
                          '原型只读提示：生成的日文敬语信件仅存为未发送草稿，绝不自动发信。'
                      "
                    >
                      <ExplorerIcon name="mail" />
                      <span>生成日文礼貌草稿</span>
                    </button>
                  </div>
                </div>

                <div class="ms-optical-sculpture">
                  <img
                    src="/images/modern/mail-optical.jpg"
                    alt="磨砂玻璃与蓝色光弧连接的学术信笺插画"
                    loading="lazy"
                  />
                </div>
              </div>

              <p
                v-if="aiHint"
                role="status"
                style="
                  margin: 0 0 24px;
                  font-size: 13px;
                  color: var(--ms-accent);
                "
              >
                {{ aiHint }}
              </p>

              <div
                v-if="activeTargetDetail?.mails?.length"
                class="ms-thread"
                style="padding-top: 8px"
              >
                <article
                  v-for="(mail, idx) in activeTargetDetail.mails"
                  :key="mail.id"
                  class="ms-thread-item is-highlight ms-stagger"
                  :style="{ '--stagger': idx + 1 }"
                >
                  <span class="ms-thread-marker"></span>
                  <div
                    style="
                      display: flex;
                      flex-wrap: wrap;
                      gap: 10px;
                      align-items: baseline;
                      justify-content: space-between;
                    "
                  >
                    <strong style="font-size: 16px">
                      {{ mail.subject || '（无主题往来记录）' }}
                    </strong>
                    <span
                      style="
                        font-size: 12px;
                        font-variant-numeric: tabular-nums;
                        color: var(--ms-ink-muted);
                      "
                    >
                      {{
                        mail.direction === 'received' ? '教授来信' : '我方信件'
                      }}
                      · {{ formatHumanDate(mail.date || mail.createdAt) }}
                    </span>
                  </div>
                  <div
                    style="
                      margin-top: 8px;
                      font-size: 14px;
                      line-height: 1.8;
                      color: var(--ms-ink-secondary);
                      white-space: pre-wrap;
                    "
                  >
                    {{ mail.body || '（无正文内容）' }}
                  </div>
                </article>
              </div>

              <div
                v-else
                class="ms-thread ms-stagger"
                style="

 --stagger: 1;

padding-top: 8px;"
              >
                <div class="ms-thread-item">
                  <span class="ms-thread-marker"></span>
                  <strong style="font-size: 15px">
                    起点 · 等待首封套磁或联络记录
                  </strong>
                  <p
                    style="
                      margin: 4px 0 0;
                      font-size: 13.5px;
                      color: var(--ms-ink-muted);
                    "
                  >
                    当前目标尚无已存邮件（不展示虚构信件）。正式录入后，每封往来信件将沿时间丝线向下自然延伸。
                  </p>
                </div>
              </div>
            </section>

            <!-- ==============================================================
                 SCREEN 4: DIRECTORY (Breathing Library Panorama + Spectrum Bars)
                 ============================================================== -->
            <section v-else key="directory">
              <div class="ms-library-hero ms-stagger" style="

--stagger: 0">
                <div class="ms-library-img-wrap">
                  <img
                    src="/images/modern/library-gallery.jpg"
                    alt="现代日本大学图书馆木格栅阳光阅览长廊"
                    loading="lazy"
                  />
                  <div class="ms-library-scrim">
                    <span
                      style="
                        font-size: 11px;
                        font-weight: 700;
                        letter-spacing: 0.1em;
                        opacity: 0.85;
                      "
                    >
                      UNIVERSITY &amp; FEE SPECTRUM
                    </span>
                    <h1>院校名录与首年费用光谱</h1>
                    <p>
                      共收录 {{ store.universities.length }} 所大学 ·
                      {{ store.majors.length }} 个专攻 ·
                      {{ store.labs.length }} 个研究室
                    </p>
                  </div>
                </div>

                <div class="ms-floating-search-bar">
                  <ExplorerIcon name="search" />
                  <input
                    v-model="dirQuery"
                    type="search"
                    aria-label="筛选院校"
                    placeholder="输入校名、日文名、地区或国立/私立即时过滤…"
                  />
                </div>
              </div>

              <p
                v-if="enrichedUniversities.length === 0"
                style="padding-top: 12px; color: var(--ms-ink-muted)"
              >
                没有匹配的院校记录。
              </p>

              <div v-else style="padding-top: 8px">
                <div
                  v-for="(item, idx) in enrichedUniversities"
                  :key="item.university.id"
                  class="ms-open-row ms-stagger"
                  :style="{ '--stagger': Math.min(idx + 1, 8) }"
                >
                  <RouterLink
                    :to="`/japan-grad/universities/${item.university.id}`"
                    class="ms-crest-pair"
                    style="color: inherit; text-decoration: none"
                  >
                    <span class="ms-crest-medallion">
                      <UniversityLogo
                        :name="item.university.name"
                        :catalog-id="item.university.catalogId"
                        :logo-id="item.university.logoId"
                      />
                    </span>
                    <div class="ms-row-identity">
                      <h3>{{ item.university.name }}</h3>
                      <p>
                        {{ item.university.category || '类别待确认' }} ·
                        {{
                          item.university.region ||
                          item.university.location ||
                          '地区待确认'
                        }}
                        <template v-if="item.university.qsRank">
                          · QS #{{ item.university.qsRank }}
                        </template>
                      </p>
                    </div>
                  </RouterLink>

                  <div class="ms-spectrum-wrap">
                    <div
                      class="ms-spectrum-bar"
                      aria-label="首年费用结构比例条"
                    >
                      <template v-if="item.hasFeeBreakdown">
                        <span
                          class="ms-spectrum-seg-1"
                          :style="{ width: `${item.admPct}%` }"
                        ></span>
                        <span
                          class="ms-spectrum-seg-2"
                          :style="{ width: `${item.tuiPct}%` }"
                        ></span>
                        <span
                          v-if="item.livPct > 0"
                          class="ms-spectrum-seg-3"
                          :style="{ width: `${item.livPct}%` }"
                        ></span>
                      </template>
                      <span
                        v-else
                        class="ms-spectrum-seg-3"
                        style="width: 100%"
                      ></span>
                    </div>
                    <div class="ms-spectrum-legend">
                      <span>
                        {{ item.admissionText }} · {{ item.tuitionText }}
                      </span>
                      <strong>{{ item.firstYearFee }}</strong>
                    </div>
                  </div>

                  <RouterLink
                    :to="`/japan-grad/universities/${item.university.id}`"
                    class="ms-capsule-btn"
                  >
                    <span>
                      {{ item.majorCount }} 专攻 / {{ item.labCount }} 研究室
                    </span>
                    <ExplorerIcon name="arrow" />
                  </RouterLink>
                </div>
              </div>

              <div
                v-if="allLabTargets.length > 0"
                style="
                  display: flex;
                  flex-wrap: wrap;
                  gap: 8px 18px;
                  margin-top: 32px;
                  font-size: 12.5px;
                  color: var(--ms-ink-muted);
                "
              >
                <span>直达专攻页：</span>
                <RouterLink
                  v-for="t in allLabTargets.slice(0, 4)"
                  :key="t.lab.id"
                  :to="majorPath(t)"
                  class="ms-plain-link"
                >
                  {{ t.university.name }} · {{ t.major.name }} ↗
                </RouterLink>
              </div>
            </section>
          </Transition>
        </main>

        <!-- Floating Glass Command Island with Sliding Glider Pill -->
        <nav
          ref="dockRef"
          class="ms-floating-dock"
          aria-label="底部悬浮灵动岛切换"
        >
          <span
            class="ms-dock-glider"
            :style="gliderStyle"
            aria-hidden="true"
          ></span>
          <button
            type="button"
            class="ms-dock-item"
            :class="{ 'is-active': screen === 'overview' }"
            @click="switchScreen('overview')"
          >
            <ExplorerIcon name="home" />
            <span>总览轨迹</span>
          </button>
          <button
            type="button"
            class="ms-dock-item"
            :class="{ 'is-active': screen === 'workspace' }"
            @click="switchScreen('workspace')"
          >
            <ExplorerIcon name="notebook" />
            <span>推进丝线</span>
          </button>
          <button
            type="button"
            class="ms-dock-item"
            :class="{ 'is-active': screen === 'mail' }"
            @click="switchScreen('mail')"
          >
            <ExplorerIcon name="mail" />
            <span>联络流</span>
          </button>
          <button
            type="button"
            class="ms-dock-item"
            :class="{ 'is-active': screen === 'directory' }"
            @click="switchScreen('directory')"
          >
            <ExplorerIcon name="grid" />
            <span>费用光谱</span>
          </button>
          <span class="ms-dock-sep" aria-hidden="true"></span>
          <button
            type="button"
            class="ms-dock-item"
            :aria-label="
              themeMode === 'light' ? '切换深色模式' : '切换浅色模式'
            "
            @click="themeMode = themeMode === 'light' ? 'dark' : 'light'"
          >
            <ExplorerIcon :name="themeMode === 'light' ? 'moon' : 'sun'" />
            <span>{{ themeMode === 'light' ? '深色' : '浅色' }}</span>
          </button>
        </nav>
      </div>
    </div>

    <QuickJump v-model:open="jumpOpen" />
  </div>
</template>
