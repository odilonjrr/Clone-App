"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy, Loader2, Sparkles, AlertTriangle, Info, XCircle } from "lucide-react";
import type { Business } from "@/lib/types";

export function PageHeader({ title, desc, children }: { title: string; desc?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {desc && <p className="mt-1 max-w-2xl text-sm text-muted">{desc}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ children, className = "", title, actions, id }: { children: ReactNode; className?: string; title?: ReactNode; actions?: ReactNode; id?: string }) {
  return (
    <section id={id} className={`scroll-mt-20 rounded-xl border border-line bg-surface p-4 md:p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="font-semibold">{title}</h2>}
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger"; size?: "sm" | "md" };
export function Button({ variant = "ghost", size = "md", className = "", ...p }: BtnProps) {
  const v =
    variant === "primary"
      ? "bg-brand text-brand-ink hover:opacity-90"
      : variant === "danger"
        ? "border border-line text-err-ink hover:bg-err-bg"
        : "border border-line bg-surface hover:bg-surface-2";
  const s = size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-sm";
  return <button {...p} className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium disabled:opacity-50 ${v} ${s} ${className}`} />;
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

const inputCls = "w-full rounded-lg border border-line px-3 py-2 text-sm placeholder:text-muted/70";
export const Input = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${inputCls} ${p.className ?? ""}`} />;
export const Textarea = (p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={3} {...p} className={`${inputCls} ${p.className ?? ""}`} />;
export const Select = (p: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${inputCls} ${p.className ?? ""}`} />;

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "ok" | "warn" | "err" | "brand" }) {
  const t = {
    neutral: "bg-surface-2 text-muted",
    ok: "bg-ok-bg text-ok-ink",
    warn: "bg-warn-bg text-warn-ink",
    err: "bg-err-bg text-err-ink",
    brand: "bg-brand text-brand-ink",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${t}`}>{children}</span>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "err" | "ok"; children: ReactNode }) {
  const map = {
    info: ["bg-surface-2 text-ink", Info],
    warn: ["bg-warn-bg text-warn-ink", AlertTriangle],
    err: ["bg-err-bg text-err-ink", XCircle],
    ok: ["bg-ok-bg text-ok-ink", Check],
  } as const;
  const [cls, Icon] = map[tone];
  return (
    <div className={`flex gap-2 rounded-lg px-3 py-2.5 text-sm ${cls}`}>
      <Icon size={16} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function CheckItem({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode }) {
  return (
    <label className="flex cursor-pointer gap-3 rounded-lg px-2 py-2 hover:bg-surface-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]" />
      <span className="min-w-0 text-sm">
        <span className={checked ? "text-muted line-through" : ""}>{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function Progress({ value, label }: { value: number; label?: string }) {
  return (
    <div>
      {label && (
        <div className="mb-1 flex justify-between text-xs text-muted">
          <span>{label}</span>
          <span>{value}%</span>
        </div>
      )}
      <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function CopyButton({ text, label = "Copiar" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      size="sm"
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check size={14} /> : <Copy size={14} />} {done ? "Copiado" : label}
    </Button>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">{children}</div>;
}

// ---------- Status das integrações ----------

export type Status = { ai: boolean; metaConfigurada: boolean; meta: { ok: boolean; nome?: string; conta?: string; moeda?: string; erro?: string; faltando: string[] } };

let statusPromise: Promise<Status> | null = null;
export function useStatus(): Status | null {
  const [s, setS] = useState<Status | null>(null);
  useEffect(() => {
    statusPromise ??= fetch("/api/status").then((r) => r.json());
    statusPromise.then(setS).catch(() => setS({ ai: false, metaConfigurada: false, meta: { ok: false, faltando: [] } }));
  }, []);
  return s;
}

// ---------- IA ----------

export async function callAi<T>(kind: string, business: Business, pedido: string): Promise<T> {
  const r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, business, pedido }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Falha na IA");
  return j.result as T;
}

export function useAi<T>(kind: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const run = async (business: Business, pedido: string): Promise<T | null> => {
    setLoading(true);
    setError("");
    try {
      return await callAi<T>(kind, business, pedido);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setLoading(false);
    }
  };
  return { run, loading, error };
}

export function AiButton({ loading, onClick, children, disabled }: { loading: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <Button variant="primary" type="button" onClick={onClick} disabled={loading || disabled}>
      {loading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} {children}
    </Button>
  );
}

export function AiUnavailable() {
  return (
    <Notice tone="info">
      A geração com IA está desligada. Para ligar, coloque sua <code>ANTHROPIC_API_KEY</code> no arquivo <code>.env.local</code> e reinicie o app. Sem ela, você preenche os textos à mão — todo o resto funciona.
    </Notice>
  );
}
