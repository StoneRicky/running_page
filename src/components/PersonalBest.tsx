import type { Activity, SummaryData } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { BarList, type BarListItem } from '@/components/ui/bar-list';
import { Card } from '@/components/ui/card';

interface PersonalBestProps {
  summary: SummaryData;
  onSelectActivity?: (a: Activity | null) => void;
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0)
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const DISTANCE_WEIGHTS: Record<string, number> = {
  '5K': 35,
  '10K': 55,
  'Half Marathon': 80,
  Marathon: 100,
};

export function PersonalBest({ summary, onSelectActivity }: PersonalBestProps) {
  const { locale } = useLocale();
  const bests = summary.personalBests;

  const labels: Record<string, string> =
    locale === 'zh'
      ? {
          '5K': '5 公里',
          '10K': '10 公里',
          'Half Marathon': '半程马拉松',
          Marathon: '全程马拉松',
        }
      : {
          '5K': '5K',
          '10K': '10K',
          'Half Marathon': 'Half Marathon',
          Marathon: 'Marathon',
        };

  const hasBests = bests.some((b) => b.activity !== null);
  if (!hasBests) return null;

  const activityByKey = new Map<string, Activity | null>(
    bests.map((b) => [b.key, b.activity])
  );

  const barListData: BarListItem[] = bests.map(({ key, activity, time }) => ({
    key,
    name: labels[key] ?? key,
    value: activity ? (DISTANCE_WEIGHTS[key] ?? 50) : 0,
    displayValue: activity ? formatTime(time) : '--',
    sublabel: activity ? activity.start_date_local.slice(0, 10) : undefined,
    disabled: !activity,
  }));

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-50">
          {locale === 'zh' ? '个人最佳' : 'Personal Best'}
        </h3>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {locale === 'zh' ? '最佳用时' : 'Best Time'}
        </span>
      </div>

      <BarList
        data={barListData}
        onValueChange={
          onSelectActivity
            ? (item) => {
                const activity = item.key ? activityByKey.get(item.key) : null;
                if (activity) onSelectActivity(activity);
              }
            : undefined
        }
      />
    </Card>
  );
}
