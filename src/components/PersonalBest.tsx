import { Trophy } from 'lucide-react';
import type { Activity } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { parseMovingTime } from '@/hooks/useActivities';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface PersonalBestProps {
  activities: Activity[];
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

const DISTANCES = [
  { key: '5K', min: 4.8, max: 5.5 },
  { key: '10K', min: 9.5, max: 11 },
  { key: 'Half Marathon', min: 20, max: 22.5 },
  { key: 'Marathon', min: 41, max: 44 },
];

export function PersonalBest({
  activities,
  onSelectActivity,
}: PersonalBestProps) {
  const { locale } = useLocale();

  const runs = activities.filter(
    (a) =>
      a.type === 'Run' && a.summary_polyline && a.summary_polyline.length > 20
  );

  const labels: Record<string, string> =
    locale === 'zh'
      ? {
          '5K': '5公里',
          '10K': '10公里',
          'Half Marathon': '半程马拉松',
          Marathon: '全程马拉松',
        }
      : {
          '5K': '5K',
          '10K': '10K',
          'Half Marathon': 'Half Marathon',
          Marathon: 'Marathon',
        };

  const bests = DISTANCES.map(({ key, min, max }) => {
    const matching = runs.filter((a) => {
      const km = a.distance / 1000;
      if (km < min || km > max) return false;
      const time = parseMovingTime(a.moving_time);
      const pacePerKm = time / km;
      return pacePerKm >= 180 && pacePerKm <= 480;
    });
    if (matching.length === 0) return { key, activity: null, time: 0 };
    const best = matching.reduce((b, a) => {
      return parseMovingTime(a.moving_time) < parseMovingTime(b.moving_time)
        ? a
        : b;
    });
    return { key, activity: best, time: parseMovingTime(best.moving_time) };
  });

  const hasBests = bests.some((b) => b.activity !== null);
  if (!hasBests) return null;

  return (
    <Card className="hover:border-primary/35 hover:bg-accent/20 gap-0 px-4 py-3.5 transition-colors">
      <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
        <Trophy className="text-primary size-4" />
        {locale === 'zh' ? '个人最佳' : 'Personal Best'}
      </h3>

      <div className="divide-border divide-y">
        {bests.map(({ key, activity, time }) => (
          <div
            key={key}
            className={cn(
              'flex items-center justify-between py-1.5',
              activity &&
                'hover:bg-accent -mx-2 cursor-pointer rounded-md px-2 transition-colors'
            )}
            onClick={() => activity && onSelectActivity?.(activity)}
          >
            <span className="text-foreground text-xs">{labels[key]}</span>
            <span
              className={cn(
                'font-mono text-xs font-semibold tabular-nums',
                activity ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              {activity ? formatTime(time) : '--'}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
