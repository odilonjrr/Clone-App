"use client";
import { useState } from "react";
import { ShieldCheck, ShieldAlert, RefreshCw } from "lucide-react";
import { update, useData, nowIso } from "@/lib/store";
import { AUDIT_CHECKS } from "@/lib/method";
import { score } from "@/lib/analysis";
import type { AuditItem } from "@/lib/audit";
import { Badge, Button, Card, CheckItem, Notice, PageHeader, Progress, useStatus } from "@/components/ui";

export default function Auditoria() {
  const d = useData();
  const status = useStatus();
  const metaOk = Boolean(status?.meta.ok);
  const [itens, setItens] = useState<AuditItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const conferir = async () => {
    setLoading(true);
    setErr("");
    try {
      const r = await fetch("/api/meta/audit");
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setItens(j.itens);
      update((x) => ({ ...x, auditoria: { ...x.auditoria, data: nowIso(), saude: j.saude, fonte: "api" } }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  const marcar = (id: string, v: boolean) =>
    update((x) => {
      const marcados = { ...x.auditoria.marcados, [id]: v };
      return { ...x, auditoria: { data: nowIso(), saude: score(marcados, AUDIT_CHECKS), fonte: "manual", marcados } };
    });

  const saude = d.auditoria.saude;
  const Shield = saude !== null && saude >= 90 ? ShieldCheck : ShieldAlert;

  return (
    <>
      <PageHeader title="Saúde do tráfego" desc="Confere a conta de anúncios item por item contra as regras do método. Saiu do lugar, aparece aqui.">
        {metaOk && <Button variant="primary" disabled={loading} onClick={conferir}><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Conferir conta na Meta</Button>}
      </PageHeader>

      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <Shield size={44} className={saude === null ? "text-muted" : saude >= 90 ? "text-brand" : saude >= 60 ? "text-amber-500" : "text-red-500"} aria-hidden />
          <div className="min-w-48 flex-1">
            <p className="text-2xl font-bold">{saude === null ? "—" : `${saude}% saudável`}</p>
            <p className="text-sm text-muted">{d.auditoria.data ? `Última conferência: ${new Date(d.auditoria.data).toLocaleString("pt-BR")} · ${d.auditoria.fonte === "api" ? "automática (Meta)" : "manual"}` : "Ainda não conferida."}</p>
            {saude !== null && <div className="mt-2"><Progress value={saude} /></div>}
          </div>
        </div>
      </Card>

      {err && <div className="mb-3"><Notice tone="err">{err}</Notice></div>}

      {itens ? (
        <Card title="Resultado da conferência">
          <ul className="divide-y divide-line text-sm">
            {itens.map((i) => (
              <li key={i.id} className="flex items-start justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="font-medium">{i.titulo}</span>
                  <span className="block text-xs text-muted">{i.detalhe}{!i.ok && i.ajuda ? ` Como arrumar: ${i.ajuda}` : ""}</span>
                </span>
                <Badge tone={i.ok ? "ok" : "err"}>{i.ok ? "Certo" : "Ajustar"}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card title={metaOk ? "Ou confira à mão" : "Conferência manual (abra o Gerenciador ao lado)"}>
          {!metaOk && <div className="mb-3"><Notice>Com a Meta conectada, o app lê a conta e confere tudo sozinho.</Notice></div>}
          {AUDIT_CHECKS.map((c) => (
            <CheckItem key={c.id} checked={!!d.auditoria.marcados[c.id]} label={c.titulo} hint={c.ajuda} onChange={(v) => marcar(c.id, v)} />
          ))}
        </Card>
      )}
    </>
  );
}
