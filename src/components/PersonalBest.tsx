import { Trophy } from 'lucide-react';
import type { Activity, SummaryData } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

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

export function PersonalBest({ summary, onSelectActivity }: PersonalBestProps) {
  const { locale } = useLocale();
  const bests = summary.personalBests;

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

  const hasBests = bests.some((b) => b.activity !== null);
  if (!hasBests) return null;

  return (
    <Card className="glass-regular-hover hover:border-fitness-gold/40 gap-0 px-4 py-3.5 transition-colors">
      <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
        <Trophy className="text-fitness-gold size-4" />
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
                activity ? 'text-fitness-gold' : 'text-muted-foreground'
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
