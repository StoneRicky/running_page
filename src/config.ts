/**
 * 配置从根目录 config.yml 加载，由 Vite 在构建时转换。
 * 直接编辑 config.yml 即可，无需改动此文件。
 */
import rawConfig from '@config';
import type { Locale } from '@/i18n';

export interface GoalConfig {
  yearly: number;
  monthly: number;
  weekly: number;
  /** 'distance' (km) | 'time' (minutes) */
  unit: 'distance' | 'time';
}

interface AppConfig {
  locale: Locale;
  theme: 'light' | 'dark' | 'system';
  goals: Record<string, GoalConfig>;
  avatar?: string;
  blog_url?: string;
  github_url?: string;
  maptiler_key?: string;
  map_style_light?: string;
  map_style_dark?: string;
}

const config = rawConfig as unknown as AppConfig;

export const DEFAULT_LOCALE: Locale = config.locale ?? 'zh';
export const DEFAULT_THEME: 'light' | 'dark' | 'system' =
  config.theme ?? 'light';
export const GOALS: Record<string, GoalConfig> = config.goals ?? {};
export const DEFAULT_GOAL: GoalConfig = GOALS.all ?? {
  yearly: 2000,
  monthly: 150,
  weekly: 35,
  unit: 'distance',
};
export const AVATAR: string = config.avatar ?? '';
export const BLOG_URL: string = config.blog_url ?? '';
export const GITHUB_URL: string = config.github_url ?? '';
export const MAPTILER_KEY: string =
  import.meta.env.VITE_MAPTILER_KEY || config.maptiler_key || '';
export const MAP_STYLE_LIGHT: string = config.map_style_light ?? '';
export const MAP_STYLE_DARK: string = config.map_style_dark ?? '';

export function getMapStyleUrl(isDark: boolean): string {
  const baseUrl = isDark ? MAP_STYLE_DARK : MAP_STYLE_LIGHT;
  return `${baseUrl}?key=${MAPTILER_KEY}`;
}
