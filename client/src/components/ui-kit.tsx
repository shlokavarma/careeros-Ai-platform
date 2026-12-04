import { cn } from "@/lib/utils";
import { ArrowUpRight, Loader2 } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({
  number,
  kicker,
  title,
  description,
  actions,
}: {
  number: string;
  kicker: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 border-b border-line pb-6">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start gap-5">
          <span className="numeral hidden text-[64px] md:block">{number}</span>
          <div>
            <p className="label mb-2">{kicker}</p>
            <h1 className="text-3xl font-semibold tracking-tight md:text-[40px]">{title}</h1>
            {description && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Stamp({ kind = "live", children }: { kind?: "live" | "sim" | "ai"; children: ReactNode }) {
  return <span className={cn("stamp", kind === "live" ? "stamp-live" : kind === "ai" ? "stamp-ai" : "stamp-sim")}>{children}</span>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="border-l-2 border-ink/80 pl-3">
      <p className="label">{label}</p>
      <p className="font-display text-2xl font-semibold leading-tight">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Meter({ value, className, tone = "violet" }: { value: number; className?: string; tone?: "violet" | "ink" | "lime" }) {
  return (
    <div className={cn("h-1.5 w-full bg-ink/10", className)}>
      <div
        className={cn("h-full transition-all duration-500", tone === "violet" ? "bg-violet" : tone === "lime" ? "bg-lime" : "bg-ink")}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function ScoreRing({ value, label, size = 132 }: { value: number; label?: string; size?: number }) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, value)) / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(21,20,15,0.12)" strokeWidth="6" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--violet)"
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="square"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute text-center">
        <p className="font-display text-3xl font-semibold leading-none">{Math.round(value)}</p>
        {label && <p className="label mt-1">{label}</p>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 border border-dashed border-ink/25 bg-card/60 p-8">
      {icon && <div className="text-ink/60">{icon}</div>}
      <div>
        <h3 className="font-display text-lg font-semibold">{title}</h3>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">{body}</p>
      </div>
      {action}
    </div>
  );
}

export function LoadingBlock({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 border border-line bg-card p-6 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      {label}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="border border-destructive/30 bg-destructive/5 p-5 text-sm">
      <p className="font-medium text-destructive">Something went wrong</p>
      <p className="mt-1 text-muted-foreground">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-3 font-mono text-xs uppercase tracking-wider text-destructive underline">
          Retry
        </button>
      )}
    </div>
  );
}

export function Tag({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "violet" | "lime" | "warn" }) {
  const styles = {
    neutral: "border-ink/15 bg-ink/5 text-ink/70",
    violet: "border-violet/30 bg-violet/10 text-violet",
    lime: "border-ink/20 bg-lime/40 text-ink",
    warn: "border-amber-600/30 bg-amber-500/10 text-amber-800",
  } as const;
  return <span className={cn("inline-flex items-center border px-2 py-0.5 text-[11px] font-medium", styles[tone])}>{children}</span>;
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex items-center gap-1 text-sm font-medium text-violet underline decoration-violet/30 underline-offset-2 hover:decoration-violet">
      {children}
      <ArrowUpRight className="h-3.5 w-3.5" />
    </a>
  );
}

export function Why({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 border-l-2 border-violet/50 pl-3 text-xs leading-relaxed text-muted-foreground">
      <span className="font-mono text-[10px] uppercase tracking-widest text-violet">Why · </span>
      {children}
    </div>
  );
}

export function InlineError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-destructive">{message}</p>;
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="font-display text-lg font-semibold">{children}</h2>
      {hint && <span className="label">{hint}</span>}
    </div>
  );
}
