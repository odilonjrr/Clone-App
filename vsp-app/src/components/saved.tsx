"use client";
import { useEffect, useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { useLastSave } from "@/lib/store";

/** Mostra “✓ Salvo” por alguns segundos depois de cada gravação. */
export function SavedIndicator() {
  const last = useLastSave();
  const [hidden, setHidden] = useState(0); // última gravação já escondida
  useEffect(() => {
    if (last === 0) return;
    const t = setTimeout(() => setHidden(last), 1800);
    return () => clearTimeout(t);
  }, [last]);
  if (last === 0 || hidden === last) return null;
  const erro = last < 0;
  return (
    <div role="status" aria-live="polite" className={`fixed top-[68px] left-1/2 z-50 md:top-4 flex -translate-x-1/2 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium shadow-lg ${erro ? "bg-red-600 text-white" : "bg-brand text-brand-ink"}`}>
      {erro ? <><TriangleAlert size={15} /> Não foi possível salvar neste navegador</> : <><Check size={15} /> Salvo neste aparelho</>}
    </div>
  );
}
