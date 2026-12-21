import { useEffect, useState } from 'react';
import { Calendar, Moon, Sun } from 'lucide-react';
import type { Activity } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import TopProjectedStat from '@/components/TopProjectedStat';
import { cx } from '@/lib/utils';

type Page = 'home' | 'summary' | 'tracks' | 'target';

interface HeaderProps {
  dark: boolean;
  toggleTheme: () => void;
  activities: Activity[];
  years: number[];
  selectedYear: number | null;
  onSelectYear: (year: number | null) => void;
  page: Page;
  onNavigate: (p: Page) => void;
  onOpenYearTarget: (year: number) => void;
}

export function Header({
  dark,
  toggleTheme,
  activities,
  years,
  selectedYear,
  onSelectYear,
  page,
  onNavigate,
  onOpenYearTarget,
}: HeaderProps) {
  const { locale, t } = useLocale();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setCollapsed((prev) => {
        if (y > 64) return true;
        if (y < 16) return false;
        return prev;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: { label: string; page: Page }[] = [
    { label: t('home'), page: 'home' },
    { label: t('summary'), page: 'summary' },
    { label: t('tracks'), page: 'tracks' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-xs dark:border-gray-800 dark:bg-[#090E1A]/95">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-3 gap-y-0 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-4">
        {/* Logo + Projected Stat (collapses on mobile scroll) */}
        <div
          className={cx(
            'grid w-full transition-[grid-template-rows,opacity,margin] duration-200 ease-out sm:block sm:w-auto sm:opacity-100',
            collapsed
              ? 'pointer-events-none mb-0 grid-rows-[0fr] opacity-0 sm:pointer-events-auto'
              : 'mb-2.5 grid-rows-[1fr] opacity-100 sm:mb-0'
          )}
        >
          <div className="overflow-hidden sm:overflow-visible">
            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start sm:gap-4">
              <span className="text-foreground text-lg font-bold tracking-tight whitespace-nowrap sm:text-xl">
                RUNNING<span className="text-primary">.</span>PAGE
              </span>
              <TopProjectedStat
                activities={activities}
                onOpenModal={onOpenYearTarget}
              />
            </div>
          </div>
        </div>

        {/* Right nav */}
        <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-end sm:gap-2">
          <div className="flex items-center gap-1 sm:gap-1.5">
            {navItems.map((item) => (
              <Button
                key={item.page}
                type="button"
                variant={item.page === page ? 'light' : 'ghost'}
                size="sm"
                onClick={() => onNavigate(item.page)}
                className={cx(
                  item.page === page
                    ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-400 dark:hover:bg-blue-950'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {page === 'home' && (
              <Select
                value={selectedYear === null ? 'all' : String(selectedYear)}
                onValueChange={(val) =>
                  onSelectYear(val === 'all' ? null : Number(val))
                }
              >
                <SelectTrigger
                  size="sm"
                  aria-label={locale === 'zh' ? '选择年份' : 'Select year'}
                  className="h-8 gap-1.5 rounded-md border-gray-300 bg-white px-2.5 font-mono text-xs font-semibold tabular-nums hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900"
                >
                  <Calendar className="text-primary size-3.5" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="all" className="text-xs font-medium">
                    {locale === 'zh' ? '全部年份' : 'All Years'}
                  </SelectItem>
                  {years.map((yr) => (
                    <SelectItem
                      key={yr}
                      value={String(yr)}
                      className="font-mono text-xs tabular-nums"
                    >
                      {yr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
