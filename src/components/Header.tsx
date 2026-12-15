import { Moon, Sun } from 'lucide-react';
import type { Activity } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { Button } from '@/components/ui/button';
import TopProjectedStat from '@/components/TopProjectedStat';
import { cn } from '@/lib/utils';

type Page = 'home' | 'tracks';

interface HeaderProps {
  dark: boolean;
  toggleTheme: () => void;
  activities: Activity[];
  page: Page;
  onNavigate: (p: Page) => void;
  onOpenYearTarget: (year: number) => void;
}

export function Header({
  dark,
  toggleTheme,
  activities,
  page,
  onNavigate,
  onOpenYearTarget,
}: HeaderProps) {
  const { locale, setLocale, t } = useLocale();

  const navItems: { label: string; page: Page }[] = [
    { label: t('home'), page: 'home' },
    { label: t('tracks'), page: 'tracks' },
  ];

  return (
    <header className="border-border bg-background/80 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4">
        {/* Logo + Projected Stat */}
        <div className="flex items-center gap-3 sm:gap-4">
          <span className="text-foreground text-xl font-bold tracking-tight">
            RUNNING<span className="text-primary">.</span>PAGE
          </span>
          <TopProjectedStat
            activities={activities}
            onOpenModal={onOpenYearTarget}
          />
        </div>

        {/* Right nav */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {navItems.map((item) => (
            <Button
              key={item.page}
              type="button"
              variant={item.page === page ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => onNavigate(item.page)}
              className={cn(
                item.page === page
                  ? 'bg-primary/10 text-primary hover:bg-primary/15'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {item.label}
            </Button>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={toggleTheme}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setLocale(locale === 'zh' ? 'en' : 'zh')}
            className="text-muted-foreground hover:text-foreground text-xs font-semibold"
            title={locale === 'zh' ? 'Switch to English' : '切换中文'}
          >
            {locale === 'zh' ? 'EN' : '中'}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            asChild
            className="text-muted-foreground hover:text-foreground"
          >
            <a
              href="https://github.com/yihong0618/running_page"
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub"
            >
              <svg className="size-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </a>
          </Button>
        </div>
      </div>
    </header>
  );
}
