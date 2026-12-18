import { Activity, BarChart3, Map as MapIcon, Target } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { cn } from '@/lib/utils';

export type MobileTab = 'overview' | 'target' | 'tracks' | 'stats';

interface MobileTabBarProps {
  activeTab: MobileTab;
  onChangeTab: (tab: MobileTab) => void;
}

export function MobileTabBar({ activeTab, onChangeTab }: MobileTabBarProps) {
  const { locale, t } = useLocale();

  const items: {
    id: MobileTab;
    label: string;
    icon: typeof Activity;
  }[] = [
    { id: 'overview', label: t('overview'), icon: Activity },
    { id: 'target', label: t('tabTarget'), icon: Target },
    { id: 'tracks', label: t('tabTracks'), icon: MapIcon },
    { id: 'stats', label: t('tabStats'), icon: BarChart3 },
  ];

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeTab)
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <nav
        aria-label={locale === 'zh' ? '底部导航' : 'Bottom navigation'}
        className="liquid-glass-bar pointer-events-auto w-full max-w-[360px] rounded-full p-1"
      >
        <div className="relative grid h-[54px] grid-cols-4 items-center">
          <span
            aria-hidden="true"
            className="liquid-glass-lens pointer-events-none absolute inset-y-0 left-0 w-1/4 rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
            style={{ transform: `translateX(${activeIndex * 100}%)` }}
          />
          {items.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative z-10 flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full transition-transform duration-150 select-none active:scale-95',
                  isActive ? 'text-primary' : 'text-foreground/90'
                )}
              >
                <Icon
                  className={cn(
                    'size-[20px] transition-all duration-200',
                    isActive && 'fill-primary/18'
                  )}
                  strokeWidth={isActive ? 2.25 : 2.1}
                />
                <span
                  className={cn(
                    'text-[10px] leading-tight tracking-tight',
                    isActive ? 'font-semibold' : 'font-medium'
                  )}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
