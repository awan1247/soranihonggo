import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator({ aboveBottomNav = false }: { aboveBottomNav?: boolean }) {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed left-4 z-40 inline-flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-amber-300/70 bg-white/95 px-3.5 py-2 text-xs font-medium text-amber-900 shadow-lg backdrop-blur-md transition-all dark:border-amber-500/40 dark:bg-[#0F172A]/95 dark:text-amber-200 ${
        aboveBottomNav ? 'bottom-20' : 'bottom-4'
      }`}
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
      <span className="truncate">
        Mode Offline — Materi &amp; data lokal siap dipakai
      </span>
    </div>
  );
}
