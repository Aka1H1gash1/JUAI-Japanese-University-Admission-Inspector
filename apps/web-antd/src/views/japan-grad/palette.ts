/**
 * JUAI 统一现代光感配色（Optical Workspace）：
 * 纯净中性锌灰阶（Zinc）+ 皇家靛蓝（Royal Cobalt）+ 翡翠绿完成态。
 * CSS 变量（--jg-*）和 Ant Design 主题均由此唯一来源生成。
 */
import { theme as antdTheme } from 'ant-design-vue';

export interface Palette {
  /** 页面底色（外壳） */
  bg: string;
  /** 卡片、表格、输入框等内容面 */
  surface: string;
  /** 弹窗、浮层 */
  elevated: string;
  /** 次级底色：标签、代码块、悬停 */
  subtle: string;
  /** 卡片标题条、表头 */
  cardHeader: string;
  text: string;
  secondary: string;
  muted: string;
  placeholder: string;
  /** 分隔线、卡片边缘 */
  line: string;
  /** 输入框等控件边框 */
  border: string;
  /** 主操作填充色 */
  accent: string;
  accentHover: string;
  /** 主操作上的文字 */
  onAccent: string;
  /** 链接、选中项文字 */
  accentText: string;
  /** 选中项底色 */
  accentSoft: string;
  accentLine: string;
  /** 品牌标记和想考状态 */
  seal: string;
  sealSoft: string;
  ice: string;
  mint: string;
  mintSoft: string;
  mintText: string;
  mintInk: string;
  coral: string;
  coralSoft: string;
  lavender: string;
  lavenderSoft: string;
  sunshine: string;
  sunshineSoft: string;
  heading: string;
  error: string;
  errorBg: string;
  success: string;
  warning: string;
  shadow: string;
  overlayShadow: string;
}

export const LIGHT: Palette = {
  bg: '#f3f4f6',
  surface: '#ffffff',
  elevated: '#ffffff',
  subtle: '#f8fafc',
  cardHeader: '#f8fafc',
  text: '#09090b',
  secondary: '#3f3f46',
  muted: '#71717a',
  placeholder: '#71717a',
  line: '#e4e4e7',
  border: '#d4d4d8',
  accent: '#1d4ed8',
  accentHover: '#1e40af',
  onAccent: '#ffffff',
  accentText: '#2563eb',
  accentSoft: '#eff6ff',
  accentLine: '#bfdbfe',
  seal: '#2563eb',
  sealSoft: '#eff6ff',
  ice: '#f4f4f5',
  mint: '#d1fae5',
  mintInk: '#065f46',
  mintSoft: '#ecfdf5',
  mintText: '#047857',
  coral: '#be123c',
  coralSoft: '#fff1f2',
  lavender: '#6d28d9',
  lavenderSoft: '#f5f3ff',
  sunshine: '#b45309',
  sunshineSoft: '#fffbeb',
  heading: '#09090b',
  error: '#dc2626',
  errorBg: '#fef2f2',
  success: '#059669',
  warning: '#d97706',
  shadow: '0 1px 3px rgb(9 9 11 / 4%), 0 1px 2px -1px rgb(9 9 11 / 4%)',
  overlayShadow: '0 20px 48px rgb(9 9 11 / 14%)',
};

export const DARK: Palette = {
  bg: '#09090b',
  surface: '#121216',
  elevated: '#18181d',
  subtle: '#1c1c22',
  cardHeader: '#18181d',
  text: '#fafafa',
  secondary: '#b4b4bc',
  muted: '#8e8e98',
  placeholder: '#71717a',
  line: '#27272a',
  border: '#3f3f46',
  accent: '#60a5fa',
  accentHover: '#93c5fd',
  onAccent: '#09090b',
  accentText: '#60a5fa',
  accentSoft: '#172554',
  accentLine: '#1e3a8a',
  seal: '#6ee7b7',
  sealSoft: '#064e3b',
  ice: '#18181b',
  mint: '#064e3b',
  mintInk: '#ecfdf5',
  mintSoft: '#064e3b',
  mintText: '#6ee7b7',
  coral: '#fda4af',
  coralSoft: '#4c0519',
  lavender: '#c4b5fd',
  lavenderSoft: '#2e1065',
  sunshine: '#fcd34d',
  sunshineSoft: '#451a03',
  heading: '#fafafa',
  error: '#f87171',
  errorBg: '#450a0a',
  success: '#34d399',
  warning: '#fbbf24',
  shadow: '0 1px 3px rgb(0 0 0 / 32%)',
  overlayShadow: '0 22px 54px rgb(0 0 0 / 60%)',
};

export const FONT_SANS =
  '"JUAI Manrope", Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';
/** 统一现代几何无衬线字体，消除传统宋体混排割裂感 */
export const FONT_SERIF = FONT_SANS;

const RADIUS = { card: '12px', control: '8px', tag: '6px' };

const kebab = (key: string) =>
  key.replaceAll(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** --jg-* 变量，挂在 <html> 上，弹窗等挂到 body 的浮层也能读到。 */
export function cssVariables(palette: Palette): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(palette))
    vars[`--jg-${kebab(key)}`] = value;
  return {
    ...vars,
    '--jg-font': FONT_SANS,
    '--jg-font-serif': FONT_SERIF,
    '--jg-radius': RADIUS.card,
    '--jg-control-radius': RADIUS.control,
    '--jg-tag-radius': RADIUS.tag,
    '--jg-heading-bg': palette.subtle,
    '--jg-heading-line': palette.line,
    '--jg-sidebar-bg': palette.bg,
    '--explorer-ink': palette.text,
    '--explorer-muted': palette.muted,
    '--explorer-line': palette.line,
    '--explorer-accent': palette.accentText,
    '--explorer-soft': palette.accentSoft,
  };
}

export function antdThemeConfig(
  palette: Palette,
  dark: boolean,
  motion: boolean,
) {
  return {
    inherit: false,
    algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: palette.accent,
      colorInfo: palette.accentText,
      colorLink: palette.accentText,
      colorBgBase: palette.surface,
      colorBgLayout: palette.bg,
      colorBgContainer: palette.surface,
      colorBgElevated: palette.elevated,
      colorText: palette.text,
      colorTextSecondary: palette.secondary,
      colorTextPlaceholder: palette.placeholder,
      colorTextLightSolid: palette.onAccent,
      colorBorder: palette.border,
      colorBorderSecondary: palette.line,
      colorFillAlter: palette.subtle,
      colorError: palette.error,
      colorSuccess: palette.success,
      colorWarning: palette.warning,
      borderRadius: 8,
      borderRadiusLG: 12,
      controlHeight: 34,
      fontSize: 13,
      fontSizeSM: 12,
      sizeUnit: 4,
      fontFamily: FONT_SANS,
      boxShadowTertiary: palette.shadow,
      boxShadowSecondary: palette.overlayShadow,
      motion,
    },
  };
}
