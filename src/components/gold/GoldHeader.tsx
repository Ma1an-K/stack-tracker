import { useRef, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useGoldScene } from '@/hooks/useGoldScene';
import { at } from '@/lib/gold/at';
import { chipsAlong } from '@/lib/gold/chips';
import { sheet } from '@/lib/gold/shapes';
import { cn } from '@/lib/utils';

interface GoldHeaderProps {
  /** Names the page to the gold layer: a new one moves the edge. */
  scene: string;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Beside the title. */
  action?: ReactNode;
  /** Shows a back button; this is where it goes when there is nothing to go back to. */
  backTo?: string;
  /** Players whose chips stand on the edge. Leave out for a plain edge. */
  chips?: { id: string; name?: string }[];
  /** Under the title, on the gold. */
  children?: ReactNode;
}

/** The gold at the top of a page: its title, what it is about, and the players on its edge. */
export function GoldHeader({ scene, title, subtitle, action, backTo, chips, children }: GoldHeaderProps) {
  const ledge = useRef<HTMLDivElement>(null);
  useGoldScene(
    scene,
    (m) => {
      if (!ledge.current) return null;
      const box = m.box(ledge.current);
      return {
        edge: sheet(m.width, box.bottom),
        bottom: box.bottom,
        chips: chipsAlong(box, chips ?? []),
        light: { pale: [m.width * 0.3, 30], amber: [m.width + 20, box.bottom + 120] },
      };
    },
    [chips?.map((c) => c.id + (c.name ?? '')).join()],
  );

  return (
    <header className="on-gold">
      <div className="gold-in flex min-h-[2.75rem] items-center gap-1">
        {backTo && <BackButton to={backTo} />}
        <h1 className="page-title line-clamp-2 min-w-0 flex-1 break-words">{title}</h1>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {subtitle && <p className="gold-in mt-1" style={at(1)}>{subtitle}</p>}
      {children && <div className="gold-in" style={at(2)}>{children}</div>}
      <div ref={ledge} aria-hidden="true" className={cn('transition-[height] duration-300', chips?.length ? 'h-[3.75rem]' : 'h-6')} />
    </header>
  );
}

/** Back never leaves the app on a deep link or a cold start. */
function BackButton({ to }: { to: string }) {
  const navigate = useNavigate();
  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate(to);
  };
  return (
    <Button variant="ghost" size="icon" className="-ml-3 shrink-0" onClick={goBack} aria-label="Back">
      <ArrowLeft className="!size-5" />
    </Button>
  );
}
