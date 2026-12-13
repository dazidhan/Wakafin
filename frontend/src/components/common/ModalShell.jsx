import { useEffect } from 'react';

let activeModalCount = 0;
let previousBodyOverflow = '';

/**
 * Shared accessible modal container with:
 * - Guaranteed max-h-[90dvh] flex-col layout (prevents top clipping on short viewports)
 * - Body scroll lock (supports stacked modals safely)
 * - Escape key & backdrop click dismissal (disabled while busy)
 */
export function ModalShell({
  open,
  onClose,
  busy = false,
  maxWidthClass = 'max-w-lg',
  labelledBy,
  describedBy,
  children,
}) {
  useEffect(() => {
    if (!open) return undefined;

    if (activeModalCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    activeModalCount += 1;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-3 sm:p-4 backdrop-blur-[1.5px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onClose?.();
        }
      }}
    >
      <div
        className={`flex max-h-[90dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl`}
      >
        {children}
      </div>
    </div>
  );
}
