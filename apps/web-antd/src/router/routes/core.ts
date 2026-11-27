import type { RouteRecordRaw } from 'vue-router';

import { LOGIN_PATH } from '@vben/constants';

import { $t } from '#/locales';

const BasicLayout = () => import('#/layouts/basic.vue');
const AuthPageLayout = () => import('#/layouts/auth.vue');
/** 全局404页面 */
const fallbackNotFoundRoute: RouteRecordRaw = {
  component: () => import('#/views/japan-grad/workspace-not-found.vue'),
  meta: {
    hideInBreadcrumb: true,
    hideInMenu: true,
    hideInTab: true,
    title: '404',
  },
  name: 'FallbackNotFound',
  path: '/:path(.*)*',
};

/** 基本路由，这些路由是必须存在的 */
const coreRoutes: RouteRecordRaw[] = [
  /**
   * 根路由
   * 使用基础布局，作为所有页面的父级容器，子级就不必配置BasicLayout。
   * 此路由必须存在，且不应修改
   */
  {
    component: BasicLayout,
    meta: {
      hideInBreadcrumb: true,
      title: 'Root',
    },
    name: 'Root',
    path: '/',
    redirect: '/welcome',
    children: [],
  },
  {
    name: 'JapanGradWelcome',
    path: '/welcome',
    component: () => import('#/views/japan-grad/welcome.vue'),
    meta: { title: 'JUAI 择校笔记', ignoreAccess: true, hideInMenu: true },
  },
  {
    name: 'JapanGradModernPrototype',
    path: '/japan-grad/design/modern-shell',
    component: () => import('#/views/japan-grad/modern-shell-prototype.vue'),
    meta: {
      title: 'JUAI 现代界面原型 (A/B)',
      ignoreAccess: true,
      hideInMenu: true,
    },
  },
  {
    path: '/japan-grad',
    component: () => import('#/views/japan-grad/layout.vue'),
    meta: { title: '大学选择与对比' },
    children: [
      {
        name: 'JapanGrad',
        path: '',
        redirect: { name: 'ApplicationOverview' },
      },
      {
        path: 'calendar',
        component: () => import('#/views/japan-grad/overview.vue'),
        meta: { title: '日历与待办' },
      },
      {
        name: 'ApplicationOverview',
        path: 'overview',
        component: () =>
          import('#/views/japan-grad/application-flow-overview.vue'),
        meta: { title: '申请总览' },
      },
      {
        name: 'UniversityList',
        path: 'universities',
        component: () => import('#/views/japan-grad/index.vue'),
        meta: {
          title: '大学选择与对比',
        },
      },
      {
        path: 'applications/labs/:labId',
        component: () => import('#/views/japan-grad/application-route.vue'),
        meta: { title: '申请工作台' },
      },
      {
        name: 'ExamJourney',
        path: 'journey',
        component: () => import('#/views/japan-grad/journey.vue'),
        meta: { title: '修考之路' },
      },
      {
        name: 'LabOverview',
        path: 'labs',
        component: () => import('#/views/japan-grad/lab-overview.vue'),
        meta: { title: '老师与研究室' },
      },
      {
        name: 'ExperienceHub',
        path: 'experiences/:universityId?',
        component: () => import('#/views/japan-grad/experience-hub.vue'),
        meta: { title: '经验帖' },
      },
      {
        name: 'FileManager',
        path: 'files',
        component: () => import('#/views/japan-grad/file-manager.vue'),
        meta: { title: '文件管理' },
      },
      {
        name: 'InformationCollection',
        path: 'collection',
        component: () => import('#/views/japan-grad/collection.vue'),
        meta: { title: '网址解析' },
      },
      {
        name: 'AiManagement',
        path: 'ai',
        component: () => import('#/views/japan-grad/ai-management.vue'),
        meta: { title: 'AI 管理' },
      },
      {
        name: 'SpecialAdmissionPrograms',
        path: 'special-programs',
        component: () => import('#/views/japan-grad/special-programs.vue'),
        meta: { title: '特殊入学项目' },
      },
      {
        path: 'design/application-flow',
        component: () =>
          import('#/views/japan-grad/application-flow-prototype.vue'),
        meta: { title: '申请工作流 · 交互原型', hideInMenu: true },
      },
      {
        path: 'design',
        component: () =>
          import('#/views/japan-grad/design-system/preview-index.vue'),
        meta: { title: 'JUAI 1.0 设计预览' },
      },
      {
        name: 'WorkspaceSettings',
        path: 'settings',
        component: () => import('#/views/japan-grad/settings.vue'),
        meta: { title: '设置' },
      },
      {
        name: 'SpecialAdmissionProgramDetails',
        path: 'special-programs/:programId',
        component: () => import('#/views/japan-grad/special-programs.vue'),
        meta: { title: '特殊入学项目详情' },
      },
      {
        name: 'MajorGuidelineAnalysis',
        path: 'analysis/:analysisMajorId',
        component: () => import('#/views/japan-grad/major-analysis.vue'),
        meta: { title: '募集要项分析' },
      },
      {
        name: 'DocumentReader',
        path: 'documents/:documentId',
        component: () => import('#/views/japan-grad/document-reader.vue'),
        meta: { title: '资料阅读与笔记' },
      },
      {
        name: 'UniversityDetails',
        path: 'universities/:universityId',
        component: () => import('#/views/japan-grad/university.vue'),
        meta: { title: '大学 · 研究科' },
      },
      {
        name: 'GraduateSchoolDetails',
        path: 'universities/:universityId/schools/:schoolId',
        component: () => import('#/views/japan-grad/school.vue'),
        meta: { title: '研究科 · 专攻' },
      },
      {
        name: 'MajorDetails',
        path: 'universities/:universityId/schools/:schoolId/majors/:majorId',
        component: () => import('#/views/japan-grad/major.vue'),
        meta: { title: '专攻 · 研究室' },
      },
      {
        name: 'ResearchLabDetails',
        path: 'universities/:universityId/schools/:schoolId/majors/:majorId/labs/:labId',
        component: () => import('#/views/japan-grad/research-lab.vue'),
        meta: { title: '研究室 · 资料与老师' },
      },
      {
        name: 'LabProfessorDetails',
        path: 'universities/:universityId/schools/:schoolId/majors/:majorId/labs/:labId/professors/:professorId',
        component: () => import('#/views/japan-grad/professor.vue'),
        meta: { title: '老师 · 资料与研究' },
      },
      {
        name: 'ProfessorDetails',
        // 遗留书签兼容入口；新链接统一使用 labs/:labId/professors/:professorId。
        path: 'universities/:universityId/schools/:schoolId/majors/:majorId/professors/:professorId',
        component: () => import('#/views/japan-grad/professor.vue'),
        meta: { title: '老师 · 资料与研究' },
      },
    ],
  },
  {
    component: AuthPageLayout,
    meta: {
      hideInTab: true,
      title: 'Authentication',
    },
    name: 'Authentication',
    path: '/auth',
    redirect: LOGIN_PATH,
    children: [
      {
        name: 'Login',
        path: 'login',
        component: () => import('#/views/_core/authentication/login.vue'),
        meta: {
          title: $t('page.auth.login'),
        },
      },
      {
        name: 'CodeLogin',
        path: 'code-login',
        component: () => import('#/views/_core/authentication/code-login.vue'),
        meta: {
          title: $t('page.auth.codeLogin'),
        },
      },
      {
        name: 'QrCodeLogin',
        path: 'qrcode-login',
        component: () =>
          import('#/views/_core/authentication/qrcode-login.vue'),
        meta: {
          title: $t('page.auth.qrcodeLogin'),
        },
      },
      {
        name: 'ForgetPassword',
        path: 'forget-password',
        component: () =>
          import('#/views/_core/authentication/forget-password.vue'),
        meta: {
          title: $t('page.auth.forgetPassword'),
        },
      },
      {
        name: 'Register',
        path: 'register',
        component: () => import('#/views/_core/authentication/register.vue'),
        meta: {
          title: $t('page.auth.register'),
        },
      },
    ],
  },
];

export { coreRoutes, fallbackNotFoundRoute };
