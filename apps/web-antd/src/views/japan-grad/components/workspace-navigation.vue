<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

import { useCollectionJobsStore } from '../collection-jobs';
import { useExplorerStore } from '../explorer';
import ExplorerIcon from './explorer-icon.vue';

/**
 * sidebar：桌面端可收起现代左侧边栏。
 * drawer：窄屏抽屉里的完整竖排导航。
 */
const props = withDefaults(
  defineProps<{
    collapsed?: boolean;
    variant?: 'bar' | 'drawer' | 'sidebar';
  }>(),
  {
    collapsed: false,
    variant: 'sidebar',
  },
);
const emit = defineEmits<{ navigate: [] }>();
const store = useExplorerStore();
const jobs = useCollectionJobsStore();
const route = useRoute();

const wantedCount = computed(
  () => store.labs.filter((item) => item.wantApply).length,
);

const workflowGroup = computed(() => [
  {
    to: '/japan-grad/overview',
    label: '申请总览',
    icon: 'home',
    count: undefined,
    active: route.path === '/japan-grad/overview',
  },
  {
    to: '/japan-grad/journey',
    label: '修考之路',
    icon: 'notebook',
    count: wantedCount.value > 0 ? wantedCount.value : undefined,
    active:
      (route.path === '/japan-grad/journey' &&
        route.query.view !== 'questions') ||
      route.path.startsWith('/japan-grad/applications/'),
  },
  {
    to: '/japan-grad/calendar',
    label: '日历与待办',
    icon: 'calendar',
    count: undefined,
    active: route.path === '/japan-grad/calendar',
  },
]);

const directoryGroup = computed(() => [
  {
    to: '/japan-grad/universities',
    label: '大学清单',
    icon: 'grid',
    count:
      store.universities.length > 0 ? store.universities.length : undefined,
    active: route.path.startsWith('/japan-grad/universities'),
  },
  {
    to: '/japan-grad/labs',
    label: '老师/研究室',
    icon: 'book',
    count: undefined,
    active: route.path === '/japan-grad/labs',
  },
  {
    to: '/japan-grad/journey?view=questions',
    label: '历年过去问',
    icon: 'notebook',
    count: undefined,
    active:
      route.path === '/japan-grad/journey' && route.query.view === 'questions',
  },
  {
    to: '/japan-grad/experiences',
    label: '前辈经验帖',
    icon: 'book',
    count: undefined,
    active: route.path.startsWith('/japan-grad/experiences'),
  },
  {
    to: '/japan-grad/special-programs',
    label: '特殊入学项目',
    icon: 'folder',
    count: undefined,
    active: route.path.startsWith('/japan-grad/special-programs'),
  },
]);

const toolsGroup = computed(() => [
  {
    to: '/japan-grad/files',
    label: '文件管理',
    icon: 'folder',
    count: undefined,
    active: route.path === '/japan-grad/files',
  },
  {
    to: '/japan-grad/collection',
    label: '网址解析',
    icon: 'globe',
    count: jobs.running || undefined,
    active: route.path.startsWith('/japan-grad/collection'),
  },
  {
    to: '/japan-grad/ai',
    label: 'AI 管理',
    icon: 'chat',
    count: undefined,
    active: route.path === '/japan-grad/ai',
  },
  {
    to: '/japan-grad/settings',
    label: '个人档案与设置',
    icon: 'user',
    count: undefined,
    active: route.path === '/japan-grad/settings',
  },
]);

const groups = computed(() => [
  { key: 'workflow', title: '核心工作流', items: workflowGroup.value },
  { key: 'directory', title: '院校情报库', items: directoryGroup.value },
  { key: 'tools', title: '资料与设置', items: toolsGroup.value },
]);
</script>

<template>
  <div
    class="jg-nav"
    :class="[`is-${props.variant}`, { 'is-collapsed': props.collapsed }]"
  >
    <nav
      v-for="group in groups"
      :key="group.key"
      class="jg-nav-group"
      :aria-label="group.title"
    >
      <div
        v-if="!props.collapsed || props.variant === 'drawer'"
        class="jg-nav-heading"
      >
        {{ group.title }}
      </div>
      <RouterLink
        v-for="item in group.items"
        :key="item.to"
        :to="item.to"
        class="jg-nav-link"
        :class="{ 'is-active': item.active }"
        :aria-current="item.active ? 'page' : undefined"
        :title="
          props.collapsed && props.variant === 'sidebar'
            ? item.label
            : undefined
        "
        @click="emit('navigate')"
      >
        <ExplorerIcon :name="item.icon" />
        <template v-if="!props.collapsed || props.variant === 'drawer'">
          <span class="jg-nav-text">{{ item.label }}</span>
          <small v-if="item.count">{{ item.count }}</small>
        </template>
        <i v-else-if="item.count" class="jg-nav-dot" aria-hidden="true"></i>
      </RouterLink>
    </nav>
  </div>
</template>
