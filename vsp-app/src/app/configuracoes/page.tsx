"use client";
import { useRef, useState } from "react";
import { Check, Download, Save, Upload } from "lucide-react";
import { replaceAll, update, useData } from "@/lib/store";
import type { Business } from "@/lib/types";
import { Badge, Button, Card, Field, Input, Notice, PageHeader, Textarea, useStatus } from "@/components/ui";

const FIELDS: { k: keyof Business; label: string; hint?: string; long?: boolean }[] = [
  { k: "nome", label: "Nome do negócio" },
  { k: "segmento", label: "Segmento", hint: "Ex.: pizzaria delivery, salão de beleza, pediatra, escola de música" },
  { k: "cidade", label: "Cidade / estado" },
  { k: "bairros", label: "Bairros que você atende" },
  { k: "publico", label: "Quem é seu cliente", long: true },
  { k: "diferencial", label: "Por que escolher você (fatos, não adjetivos)", long: true },
  { k: "whatsapp", label: "WhatsApp" },
  { k: "instagram", label: "@ do Instagram" },
  { k: "tom", label: "Tom de voz", hint: "Ex.: descontraído, acolhedor, técnico e direto" },
];

export default function Config() {
  const d = useData();
  const status = useStatus();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [salvo, setSalvo] = useState(false);
  const salvar = () => {
    // Os campos já gravam a cada alteração; o botão confirma e marca a etapa.
    update((x) => ({ ...x, stepsDone: { ...x.stepsDone, negocio: Boolean(x.business.nome) } }));
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2500);
  };
  const set = (k: keyof Business, v: string) =>
    update((x) => ({ ...x, business: { ...x.business, [k]: v }, stepsDone: { ...x.stepsDone, negocio: Boolean(x.business.nome || v) } }));

  const exportar = () => {
    const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `semeador-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importar = async (f: File) => {
    try {
      const json = JSON.parse(await f.text());
      if (json?.version !== 1) throw new Error("Arquivo não reconhecido.");
      if (!confirm("Substituir todos os dados atuais por este backup?")) return;
      replaceAll(json);
      setMsg("Backup restaurado.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Falha ao importar.");
    }
  };

  return (
    <>
      <PageHeader title="Configurações" desc="Dados do negócio, conexões e backup." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Seu negócio" className="lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.k} className={f.long ? "sm:col-span-2" : ""}>
                <Field label={f.label} hint={f.hint}>
                  {f.long ? <Textarea value={d.business[f.k]} onChange={(e) => set(f.k, e.target.value)} /> : <Input value={d.business[f.k]} onChange={(e) => set(f.k, e.target.value)} />}
                </Field>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={salvar}>{salvo ? <><Check size={15} /> Dados salvos</> : <><Save size={15} /> Salvar dados</>}</Button>
            <p className="text-xs text-muted">Tudo o que você digita é salvo automaticamente neste aparelho.</p>
          </div>
        </Card>
        <div className="space-y-4">
          <Card title="Conexões">
            <ul className="space-y-3 text-sm">
              <li className="flex items-center justify-between gap-2">IA (textos) <Badge tone={status?.ai ? "ok" : "neutral"}>{status ? (status.ai ? "ligada" : "desligada") : "…"}</Badge></li>
              <li className="flex items-center justify-between gap-2">
                Meta (anúncios e Instagram)
                <Badge tone={status?.meta.ok ? "ok" : status?.metaConfigurada ? "err" : "neutral"}>
                  {!status ? "…" : status.meta.ok ? "conectada" : status.metaConfigurada ? "erro" : "modo manual"}
                </Badge>
              </li>
            </ul>
            {status?.meta.ok && <p className="mt-2 text-xs text-muted">{status.meta.nome} · conta {status.meta.conta} ({status.meta.moeda})</p>}
            {status?.meta.erro && <div className="mt-2"><Notice tone="err">{status.meta.erro}</Notice></div>}
            {status && status.meta.faltando.length > 0 && <div className="mt-2"><Notice tone="warn">Faltando: {status.meta.faltando.join(", ")}</Notice></div>}
            <p className="mt-3 text-xs text-muted">Para ligar: na Vercel, abra o projeto → <b>Settings → Environment Variables</b>, adicione as chaves (<code>ANTHROPIC_API_KEY</code> para a IA; <code>META_…</code> para a Meta, veja o README) e faça um <b>Redeploy</b>. No computador, use o arquivo <code>.env.local</code>. As chaves ficam só no servidor, nunca no navegador.</p>
          </Card>
          <Card title="Backup">
            <p className="mb-3 text-sm text-muted">Seus dados ficam só neste navegador. Exporte um backup de vez em quando — e para levar para outro aparelho.</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={exportar}><Download size={15} /> Exportar</Button>
              <Button onClick={() => file.current?.click()}><Upload size={15} /> Importar</Button>
              <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importar(e.target.files[0])} />
            </div>
            {msg && <p className="mt-2 text-sm">{msg}</p>}
          </Card>
        </div>
      </div>
    </>
  );
}
