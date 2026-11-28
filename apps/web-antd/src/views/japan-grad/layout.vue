<script setup lang="ts">
import {
  computed,
  h,
  onBeforeUnmount,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import {
  useEventListener,
  useIntervalFn,
  usePreferredDark,
  usePreferredReducedMotion,
  useStorage,
} from '@vueuse/core';
import { App, ConfigProvider, Drawer } from 'ant-design-vue';

import { useCollectionJobsStore } from './collection-jobs';
import BrandMark from './components/brand-mark.vue';
import ExplorerIcon from './components/explorer-icon.vue';
import JgLoader from './components/jg-loader.vue';
import QuickJump from './components/quick-jump.vue';
import QuickTargetDrawer from './components/quick-target-drawer.vue';
import WorkspaceNavigation from './components/workspace-navigation.vue';
import { useExplorerStore } from './explorer';
import { antdThemeConfig, cssVariables, DARK, LIGHT } from './palette';

// Order matters: page styles, the older refresh layer, then shell and the paper theme.
import './style.css';
import './visual.css';
import './shell.css';
import './paper.css';
import './directory.css';
import './affiliation-cards.css';
import './quick-jump.css';
import './density.css';
import './design-system/tokens.css';
import './design-system/entity-pages.css';
import './design-system/workspace-pages.css';

interface ServerBootInfo {
  user?: {
    id: string;
    name: string;
    role?: string;
  };
}

const serverUser = computed(
  () =>
    (window as unknown as { __JUAI_SERVER__?: ServerBootInfo }).__JUAI_SERVER__
      ?.user,
);

const jobs = useCollectionJobsStore();
const { message } = App.useApp();
onMounted(() => jobs.start());
onBeforeUnmount(() => jobs.stop());
watch(
  () => jobs.completed,
  () => {
    message.success({
      content: () =>
        h(
          RouterLink,
          { to: '/japan-grad/collection' },
          () => '解析任务已完成，点此查看结果',
        ),
      duration: 6,
    });
  },
);
watch(
  () => jobs.ended,
  () => {
    message.info({
      content: () =>
        h(
          RouterLink,
          { to: '/japan-grad/collection' },
          () => '解析任务已结束，点此查看状态',
        ),
      duration: 6,
    });
  },
);

const store = useExplorerStore();
void store.load();
const jumpOpen = ref(false);
const quickTargetOpen = ref(false);
const userMenuOpen = ref(false);
useEventListener(window, 'juai:open-quick-target', () => {
  quickTargetOpen.value = true;
});
const jumpKey = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';

const sidebarCollapsed = useStorage('japangrad-sidebar-collapsed', false);
const motionPaused = useStorage('japangrad-motion-paused', false);

const routeLoading = ref(false);
let routeTimer: ReturnType<typeof setTimeout> | undefined;
const layoutRouter = useRouter();
const endRouteLoading = () => {
  clearTimeout(routeTimer);
  routeLoading.value = false;
};
const stopBefore = layoutRouter.beforeEach((to, from) => {
  if (to.path !== from.path) {
    clearTimeout(routeTimer);
    routeTimer = setTimeout(() => (routeLoading.value = true), 180);
  }
});
const stopAfter = layoutRouter.afterEach(endRouteLoading);
const stopError = layoutRouter.onError(endRouteLoading);
onUnmounted(() => {
  endRouteLoading();
  stopBefore();
  stopAfter();
  stopError();
});

let refreshingWorkspace = false;
async function refreshWorkspace() {
  if (
    !store.loaded ||
    store.saving ||
    refreshingWorkspace ||
    document.visibilityState === 'hidden'
  )
    return;
  if (
    [...document.querySelectorAll('.ant-modal-wrap')].some(
      (el) => el.getClientRects().length > 0,
    )
  )
    return;
  refreshingWorkspace = true;
  try {
    await store.refresh();
  } catch {
    /* Existing workspace remains visible; saving still reports connection failures. */
  } finally {
    refreshingWorkspace = false;
  }
}
useIntervalFn(() => void refreshWorkspace(), 15_000);
useEventListener(window, 'focus', () => void refreshWorkspace());

const route = useRoute();
const router = useRouter();
const parentNavigation = computed(() => {
  if (
    ['/japan-grad/ai', '/japan-grad/collection'].includes(route.path) &&
    typeof route.query.returnTo === 'string' &&
    route.query.returnTo.startsWith('/japan-grad/') &&
    !route.query.returnTo.startsWith('/japan-grad/ai') &&
    !route.query.returnTo.startsWith('/japan-grad/collection')
  )
    return { path: route.query.returnTo, label: '之前的页面' };
  if (route.path.replace(/\/$/, '') === '/japan-grad/overview')
    return undefined;
  if (route.params.programId)
    return { path: '/japan-grad/special-programs', label: '特殊入学项目' };
  if (
    [
      '/japan-grad/ai',
      '/japan-grad/collection',
      '/japan-grad/journey',
      '/japan-grad/settings',
      '/japan-grad/special-programs',
      '/japan-grad/universities',
      '/japan-grad/universities/',
    ].includes(route.path)
  )
    return { path: '/japan-grad/overview', label: '申请总览' };
  if (route.params.analysisMajorId) {
    const major = store.majors.find(
      (m) => m.id === route.params.analysisMajorId,
    );
    const school = store.schools.find((s) => s.id === major?.schoolId);
    return major && school
      ? {
          path: `/japan-grad/universities/${school.universityId}/schools/${school.id}/majors/${major.id}`,
          label: '专攻资料',
        }
      : { path: '/japan-grad/universities', label: '大学清单' };
  }
  const { universityId, schoolId, majorId, labId, professorId } = route.params;
  const universityPath = `/japan-grad/universities/${universityId}`;
  const schoolPath = `${universityPath}/schools/${schoolId}`;
  const majorPath = `${schoolPath}/majors/${majorId}`;
  if (professorId) {
    const parentLabId =
      labId || store.professors.find((item) => item.id === professorId)?.labId;
    return parentLabId
      ? { path: `${majorPath}/labs/${parentLabId}`, label: '研究室' }
      : { path: majorPath, label: '专攻' };
  }
  if (route.path.startsWith('/japan-grad/applications/'))
    return { path: '/japan-grad/journey', label: '修考之路' };
  if (labId) return { path: majorPath, label: '专攻' };
  if (majorId) return { path: schoolPath, label: '研究科' };
  if (schoolId) return { path: universityPath, label: '大学详情' };
  if (universityId)
    return { path: '/japan-grad/universities', label: '大学清单' };
  return undefined;
});

const showCrumbs = computed(() => {
  if (!parentNavigation.value) return false;
  if (parentNavigation.value.label === '之前的页面') return true;
  if (route.params.analysisMajorId || route.params.programId) return true;
  return false;
});
function goToParent() {
  if (parentNavigation.value) void router.push(parentNavigation.value.path);
}

const navOpen = ref(false);
const preferredDark = usePreferredDark();
const preferredMotion = usePreferredReducedMotion();
const appearance = useStorage<'dark' | 'light' | 'system'>(
  'japangrad-appearance',
  'system',
);
const isDark = computed(
  () =>
    appearance.value === 'dark' ||
    (appearance.value === 'system' && preferredDark.value),
);
const motionEnabled = computed(
  () => preferredMotion.value !== 'reduce' && !motionPaused.value,
);

function toggleTheme() {
  appearance.value = isDark.value ? 'light' : 'dark';
}

const previousTheme = document.documentElement.dataset.japangradTheme;
watch(
  isDark,
  (value) => {
    document.documentElement.dataset.japangradTheme = value ? 'dark' : 'light';
  },
  { immediate: true },
);
onUnmounted(() => {
  if (previousTheme === null)
    delete document.documentElement.dataset.japangradTheme;
  else document.documentElement.dataset.japangradTheme = previousTheme;
});

watch(
  () => route.path,
  () => {
    navOpen.value = false;
    userMenuOpen.value = false;
  },
);

const palette = computed(() => (isDark.value ? DARK : LIGHT));
const theme = computed(() =>
  antdThemeConfig(palette.value, isDark.value, motionEnabled.value),
);

const appliedVariables = new Set<string>();
watch(
  palette,
  (value) => {
    const style = document.documentElement.style;
    for (const [name, color] of Object.entries(cssVariables(value))) {
      style.setProperty(name, color);
      appliedVariables.add(name);
    }
  },
  { immediate: true },
);
onUnmounted(() => {
  for (const name of appliedVariables)
    document.documentElement.style.removeProperty(name);
});

const saveLabel = computed(() => {
  if (store.storageError) return '服务连接异常';
  if (store.loading) return '正在同步工作区…';
  if (store.saving) return '正在保存…';
  return '工作区已同步';
});

const contextLabel = computed(() => {
  if (route.path === '/japan-grad/calendar') return '日历与待办';
  if (route.path.startsWith('/japan-grad/applications/')) return '申请工作台';
  if (route.path === '/japan-grad/settings') return '设置';
  if (route.path.startsWith('/japan-grad/special-programs'))
    return '特殊入学项目';
  if (route.path === '/japan-grad/overview') return '申请总览';
  if (route.path === '/japan-grad/ai') return 'AI 管理';
  if (route.path === '/japan-grad/collection') return '网址解析';
  if (route.params.analysisMajorId) return '募集要项分析';
  if (route.path === '/japan-grad/journey') return '修考之路';
  if (route.params.professorId) return '老师资料';
  if (route.params.labId) return '研究室资料';
  if (route.params.majorId) return '专攻资料';
  if (route.params.schoolId) return '研究科';
  if (route.params.universityId) return '大学详情';
  return '大学清单';
});

// Live Tokyo JST Clock
const jstClock = ref('');
function updateClock() {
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
useIntervalFn(updateClock, 30_000);

// rAF Optical Cursor Spotlight
const explorerRoot = ref<HTMLElement>();
let spotFrame = 0;
let spotX = 0;
let spotY = 0;
function onPointerMove(event: PointerEvent) {
  if (
    !motionEnabled.value ||
    event.pointerType === 'touch' ||
    !explorerRoot.value
  )
    return;
  const rect = explorerRoot.value.getBoundingClientRect();
  spotX = event.clientX - rect.left;
  spotY = event.clientY - rect.top;
  if (!spotFrame) {
    spotFrame = requestAnimationFrame(() => {
      explorerRoot.value?.style.setProperty(
        '--jg-spot-x',
        `${spotX.toFixed(1)}px`,
      );
      explorerRoot.value?.style.setProperty(
        '--jg-spot-y',
        `${spotY.toFixed(1)}px`,
      );
      spotFrame = 0;
    });
  }
}

// Floating Glass Dock items
const dockItems = computed(() => [
  {
    to: '/japan-grad/overview',
    label: '总览轨迹',
    icon: 'home',
    active: route.path === '/japan-grad/overview',
  },
  {
    to: '/japan-grad/journey',
    label: '修考推进',
    icon: 'notebook',
    active:
      route.path === '/japan-grad/journey' ||
      route.path.startsWith('/japan-grad/applications/'),
  },
  {
    to: '/japan-grad/universities',
    label: '院校光谱',
    icon: 'grid',
    active: route.path.startsWith('/japan-grad/universities'),
  },
  {
    to: '/japan-grad/files',
    label: '资料归档',
    icon: 'folder',
    active: route.path === '/japan-grad/files',
  },
]);

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (
    event.key === '[' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !['INPUT', 'SELECT', 'TEXTAREA'].includes(
      (event.target as HTMLElement | null)?.tagName ?? '',
    ) &&
    !(event.target as HTMLElement | null)?.isContentEditable
  ) {
    sidebarCollapsed.value = !sidebarCollapsed.value;
  }
});

async function logoutServer() {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        'X-JapanGrad-Client': '1',
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
  } catch {
    /* Redirect to login regardless of transient network errors. */
  }
  try {
    const channel = new BroadcastChannel('juai-account');
    channel.postMessage('logout');
    channel.close();
  } catch {
    /* Ignore if BroadcastChannel is unavailable. */
  }
  window.location.replace('/login');
}

const userInitials = computed(() => {
  const name = serverUser.value?.name?.trim();
  if (!name) return 'JU';
  return name.slice(0, 2).toUpperCase();
});

onMounted(() => {
  updateClock();
});
onUnmounted(() => {
  if (spotFrame) cancelAnimationFrame(spotFrame);
});
</script>

<template>
  <ConfigProvider :theme="theme">
    <App>
      <div
        ref="explorerRoot"
        class="university-explorer"
        :class="{
          'is-document-reader': !!route.params.documentId,
          'is-still': !motionEnabled,
        }"
        :data-theme="isDark ? 'dark' : 'light'"
        @pointermove="onPointerMove"
      >
        <a class="skip-to-content" href="#japangrad-main">跳转到主要内容</a>

        <!-- 可收起现代左侧边栏 -->
        <aside
          class="jg-sidebar"
          :class="{ 'is-collapsed': sidebarCollapsed }"
          aria-label="工作区侧边栏"
        >
          <div class="jg-sidebar-top">
            <RouterLink
              to="/japan-grad/overview"
              class="jg-brand"
              aria-label="JUAI 申请总览首页"
              :title="sidebarCollapsed ? 'JUAI 择校笔记' : undefined"
            >
              <BrandMark />
              <span v-if="!sidebarCollapsed" class="jg-brand-copy">
                <strong>JUAI</strong>
                <small>日本大学院考学空间</small>
              </span>
            </RouterLink>
            <button
              type="button"
              class="jg-icon-btn"
              :aria-label="sidebarCollapsed ? '展开左侧边栏' : '收起左侧边栏'"
              :title="sidebarCollapsed ? '展开侧边栏 [' : '收起侧边栏 ['"
              @click="sidebarCollapsed = !sidebarCollapsed"
            >
              <ExplorerIcon name="panel-left" />
            </button>
          </div>

          <button
            v-if="store.loaded"
            type="button"
            class="jg-jump"
            aria-label="快速跳转到研究室、老师或专攻"
            :title="sidebarCollapsed ? `快速跳转 (${jumpKey})` : undefined"
            @click="jumpOpen = true"
          >
            <ExplorerIcon name="search" />
            <template v-if="!sidebarCollapsed">
              <span>快速跳转…</span>
              <kbd>{{ jumpKey }}</kbd>
            </template>
          </button>

          <div class="jg-sidebar-scroll">
            <WorkspaceNavigation
              variant="sidebar"
              :collapsed="sidebarCollapsed"
            />
          </div>

          <!-- 统一底部个人空间与平台账号菜单（替代旧双顶栏） -->
          <div class="jg-user-pod">
            <div v-if="userMenuOpen" class="jg-user-popover" role="menu">
              <RouterLink
                to="/japan-grad/settings"
                role="menuitem"
                @click="userMenuOpen = false"
              >
                <span>个人学术档案</span>
                <ExplorerIcon name="user" />
              </RouterLink>
              <button
                type="button"
                role="menuitem"
                @click="
                  toggleTheme();
                  userMenuOpen = false;
                "
              >
                <span>切换{{ isDark ? '浅色' : '深色' }}外观</span>
                <ExplorerIcon :name="isDark ? 'sun' : 'moon'" />
              </button>
              <template v-if="serverUser">
                <a href="/account" role="menuitem">
                  <span>账号与安全</span>
                  <ExplorerIcon name="link" />
                </a>
                <a
                  v-if="serverUser.role === 'admin'"
                  href="/admin"
                  role="menuitem"
                >
                  <span>管理后台</span>
                  <ExplorerIcon name="system" />
                </a>
                <button type="button" role="menuitem" @click="logoutServer">
                  <span>退出登录</span>
                  <ExplorerIcon name="close" />
                </button>
              </template>
            </div>

            <button
              type="button"
              class="jg-user-trigger"
              aria-label="个人空间与偏好菜单"
              :title="
                sidebarCollapsed
                  ? serverUser
                    ? `个人空间 · ${serverUser.name}`
                    : '个人考学空间'
                  : undefined
              "
              @click="userMenuOpen = !userMenuOpen"
            >
              <span class="jg-avatar-orb">{{ userInitials }}</span>
              <span v-if="!sidebarCollapsed" class="jg-user-info">
                <strong>{{
                  serverUser ? serverUser.name : '个人考学空间'
                }}</strong>
                <small>{{
                  serverUser ? '档案 · 账号与安全 · 外观' : '档案 · 外观偏好'
                }}</small>
              </span>
            </button>
          </div>
        </aside>

        <!-- 右侧内嵌圆角光感主画布 -->
        <div class="jg-stage">
          <!-- 窄屏轻量顶栏 -->
          <header class="jg-mobile-bar explorer-topbar">
            <button
              type="button"
              class="jg-menu-button"
              aria-label="打开工作区导航"
              @click="navOpen = true"
            >
              <ExplorerIcon name="menu" />
            </button>
            <RouterLink
              to="/japan-grad/overview"
              class="jg-brand"
              aria-label="JUAI 申请总览首页"
            >
              <BrandMark />
              <span class="jg-brand-copy">
                <strong>JUAI</strong>
              </span>
            </RouterLink>
            <button
              v-if="store.loaded"
              type="button"
              class="jg-mobile-jump"
              aria-label="快速跳转到研究室、老师或专攻"
              @click="jumpOpen = true"
            >
              <ExplorerIcon name="search" />
              <span>搜索</span>
            </button>
          </header>

          <div class="jg-page">
            <div class="jg-ambient" aria-hidden="true"></div>
            <div class="jg-cursor-spotlight" aria-hidden="true"></div>

            <div v-if="store.storageError" class="storage-alert" role="alert">
              {{ store.storageError
              }}<button
                v-if="!store.loaded"
                class="text-button"
                @click="store.load()"
              >
                重试连接
              </button>
            </div>

            <!-- 顶部极简东京时钟与动态控制条 -->
            <div class="jg-optical-ribbon">
              <span class="jg-ribbon-status" role="status">
                <i
                  class="jg-live-dot"
                  :class="{
                    'is-error': store.storageError,
                    'is-pending': store.loading || store.saving,
                  }"
                ></i>
                <span>{{ saveLabel }}</span>
                <template v-if="jstClock"> · 東京 JST {{ jstClock }}</template>
              </span>

              <div class="jg-ribbon-actions">
                <button
                  type="button"
                  class="jg-motion-toggle"
                  @click="quickTargetOpen = true"
                >
                  + 快速添加目标
                </button>
                <button
                  v-if="preferredMotion !== 'reduce'"
                  type="button"
                  class="jg-motion-toggle"
                  :aria-pressed="motionPaused"
                  @click="motionPaused = !motionPaused"
                >
                  {{ motionPaused ? '开启动态' : '✦ 动态已开启' }}
                </button>
                <button
                  type="button"
                  class="jg-icon-btn"
                  :aria-label="isDark ? '切换浅色外观' : '切换深色外观'"
                  :title="isDark ? '切换浅色外观' : '切换深色外观'"
                  @click="toggleTheme"
                >
                  <ExplorerIcon :name="isDark ? 'sun' : 'moon'" />
                </button>
              </div>
            </div>

            <div class="jg-sheet workspace-document">
              <nav
                v-if="showCrumbs && parentNavigation"
                class="jg-crumbs"
                aria-label="返回上一级"
              >
                <button type="button" class="jg-back" @click="goToParent">
                  <ExplorerIcon name="back" /><span>返回{{ parentNavigation.label }}</span>
                </button>
                <span aria-hidden="true">·</span>
                <span class="jg-crumbs-here">{{ contextLabel }}</span>
              </nav>

              <main
                id="japangrad-main"
                class="jg-main explorer-main"
                tabindex="-1"
              >
                <p v-if="store.migrationNotice" class="workspace-notice">
                  {{ store.migrationNotice }}
                </p>
                <RouterView v-if="store.loaded" />
                <JgLoader v-else-if="store.loading" text="正在打开工作区" />
                <section v-else class="collection-empty">
                  <span class="empty-symbol">
                    <ExplorerIcon name="drive" />
                  </span>
                  <h2>等待本地服务连接</h2>
                  <p>请双击 JUAI 打开工作台。</p>
                </section>
                <JgLoader
                  v-if="store.loaded && routeLoading"
                  layout="overlay"
                  text="正在打开页面"
                />
              </main>
            </div>
          </div>

          <!-- 底部居中毛玻璃悬浮灵动岛 -->
          <nav
            v-if="store.loaded"
            class="jg-floating-dock"
            aria-label="工作区快捷灵动岛"
          >
            <RouterLink
              v-for="item in dockItems"
              :key="item.to"
              :to="item.to"
              class="jg-dock-item"
              :class="{ 'is-active': item.active }"
            >
              <ExplorerIcon :name="item.icon" />
              <span>{{ item.label }}</span>
            </RouterLink>
            <span class="jg-dock-sep" aria-hidden="true"></span>
            <button
              type="button"
              class="jg-dock-item is-theme-btn"
              :aria-label="isDark ? '切换浅色模式' : '切换深色模式'"
              @click="toggleTheme"
            >
              <ExplorerIcon :name="isDark ? 'sun' : 'moon'" />
              <span>{{ isDark ? '浅色' : '深色' }}</span>
            </button>
          </nav>
        </div>

        <Drawer
          v-model:open="navOpen"
          title="工作区导航"
          placement="left"
          :width="280"
          class="jg-nav-drawer"
        >
          <WorkspaceNavigation variant="drawer" @navigate="navOpen = false" />
          <div v-if="serverUser" class="jg-user-pod" style="margin-top: 18px">
            <div style="display: grid; gap: 6px; font-size: 13px">
              <a href="/account" style="padding: 8px 10px">账号与安全</a>
              <a
                v-if="serverUser.role === 'admin'"
                href="/admin"
                style="padding: 8px 10px"
              >
                管理后台
              </a>
              <button
                type="button"
                class="jg-back"
                style="padding: 8px 10px"
                @click="logoutServer"
              >
                退出登录
              </button>
            </div>
          </div>
        </Drawer>
        <QuickTargetDrawer v-model:open="quickTargetOpen" />
      </div>
    </App>
    <QuickJump v-model:open="jumpOpen" />
  </ConfigProvider>
</template>
