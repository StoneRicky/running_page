export interface Activity {
  run_id: number;
  name: string;
  distance: number; // meters
  moving_time: string; // "H:MM:SS"
  type: 'Run' | string;
  subtype?: string;
  start_date: string;
  start_date_local: string;
  location_country: string | null;
  summary_polyline?: string | null;
  has_polyline?: boolean;
  average_heartrate: number | null;
  average_speed: number; // m/s
  elevation_gain: number | null;
  source?: string;
  streak: number;
}

export type SportFilter = 'all' | 'Run';

export type PersonalBestKey = '5K' | '10K' | 'Half Marathon' | 'Marathon';

export interface PersonalBestItem {
  key: PersonalBestKey;
  time: number;
  activity: Activity | null;
}

export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  currentWeekStreak: number;
  longestWeekStreak: number;
}

export interface YearlyStatSummary {
  count: number;
  distance: number;
  seconds: number;
}

export interface SummaryData {
  exportedAt?: string;
  years: number[];
  latestYear: number;
  totalDistance: number;
  totalCount: number;
  totalSeconds: number;
  yearsActive: number;
  countries: string[];
  provinces: Record<string, number>;
  latestActivity: Activity | null;
  personalBests: PersonalBestItem[];
  streaks: StreakSummary;
  yearlyStats: Record<string, YearlyStatSummary>;
}

export type RouteMapDict = Record<string, string>;
