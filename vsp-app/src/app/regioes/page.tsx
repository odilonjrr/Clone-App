"use client";
import { useState } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { uid, update, useData } from "@/lib/store";
import { parseCeps } from "@/lib/analysis";
import type { Region } from "@/lib/types";
import { Badge, Button, Card, CopyButton, Empty, Field, Input, Notice, PageHeader, Textarea, useStatus } from "@/components/ui";

export default function Regioes() {
  const d = useData();
  const status = useStatus();
  const [raw, setRaw] = useState<Record<string, string>>({});
  const [check, setCheck] = useState<Record<string, { loading: boolean; msg: string; tone: "ok" | "warn" | "err" }>>({});
  const setR = (id: string, patch: Partial<Region>) =>
    update((x) => {
      const regions = x.regions.map((r) => (r.id === id ? { ...r, ...patch } : r));
      return { ...x, regions, stepsDone: { ...x.stepsDone, regiao: regions.some((r) => r.ceps.length > 0) } };
    });
  const add = () => update((x) => ({ ...x, regions: [{ id: uid(), nome: "", estado: "", cidade: d.business.cidade, ceps: [], observacoes: "" }, ...x.regions] }));

  const verificar = async (r: Region) => {
    setCheck((c) => ({ ...c, [r.id]: { loading: true, msg: "", tone: "ok" } }));
    try {
      const res = await fetch("/api/meta/zips", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ceps: r.ceps }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      const miss: string[] = j.missing;
      setCheck((c) => ({ ...c, [r.id]: { loading: false, tone: miss.length ? "warn" : "ok", msg: `${j.found.length} CEP(s) reconhecidos pela Meta.${miss.length ? ` Não encontrados: ${miss.join(", ")}` : ""}` } }));
    } catch (e) {
      setCheck((c) => ({ ...c, [r.id]: { loading: false, tone: "err", msg: e instanceof Error ? e.message : String(e) } }));
    }
  };

  return (
    <>
      <PageHeader title="Demarcação territorial" desc="Domine bairros, não “a cidade”. Liste os CEPs (5 primeiros dígitos) de onde seu público mora, trabalha e convive.">
        <Button variant="primary" onClick={add}><Plus size={15} /> Nova região</Button>
      </PageHeader>
      <div className="mb-4 space-y-2">
        <Notice>
          Como achar os CEPs: em sites de consulta de CEP por bairro (ex.: <a className="underline" href="https://www.cepbrasil.org" target="_blank" rel="noreferrer">cepbrasil.org <ExternalLink size={11} className="inline" /></a>) escolha estado → cidade → bairro, copie a lista inteira e cole abaixo — o app limpa e fica só com os 5 primeiros dígitos, sem repetição.
        </Notice>
        <Notice tone="warn">
          No Gerenciador, <b>nunca</b> digite o nome da cidade nem use raio de alcance: isso vaza o anúncio para lugares distantes. Cidades pequenas do interior costumam ter um CEP geral só — nelas, domine a cidade inteira.
        </Notice>
      </div>
      {d.regions.length === 0 ? <Empty>Nenhuma região ainda.</Empty> : (
        <div className="grid gap-4 md:grid-cols-2">
          {d.regions.map((r) => {
            const lista = r.ceps.join("\n");
            const c = check[r.id];
            return (
              <Card key={r.id}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Nome da região (vira o nome da lista salva)"><Input value={r.nome} onChange={(e) => setR(r.id, { nome: e.target.value })} placeholder="Jardim Vila Mariana" /></Field>
                  <Field label="Cidade / UF"><Input value={r.cidade} onChange={(e) => setR(r.id, { cidade: e.target.value })} /></Field>
                </div>
                <div className="mt-3">
                  <Field label="Colar CEPs ou texto do site" hint="Aceita 04102-000, 04102, separados por linha, vírgula ou espaço.">
                    <Textarea rows={4} value={raw[r.id] ?? ""} onChange={(e) => setRaw({ ...raw, [r.id]: e.target.value })} />
                  </Field>
                  <Button size="sm" className="mt-2" onClick={() => {
                    const { ceps, invalidos } = parseCeps(raw[r.id] ?? "");
                    setR(r.id, { ceps: [...new Set([...r.ceps, ...ceps])] });
                    setRaw({ ...raw, [r.id]: invalidos.length ? `Ignorados: ${invalidos.slice(0, 20).join(" ")}` : "" });
                  }}>Adicionar à lista</Button>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Badge tone={r.ceps.length ? "ok" : "neutral"}>{r.ceps.length} CEPs</Badge>
                  {r.ceps.length > 0 && <CopyButton text={lista} label="Copiar lista (1 por linha)" />}
                  {r.ceps.length > 0 && status?.meta.ok && <Button size="sm" disabled={c?.loading} onClick={() => verificar(r)}>{c?.loading ? "Verificando…" : "Verificar na Meta"}</Button>}
                  {r.ceps.length > 0 && <Button size="sm" variant="danger" onClick={() => confirm("Limpar CEPs?") && setR(r.id, { ceps: [] })}>Limpar</Button>}
                  <Button size="sm" variant="danger" aria-label="Excluir região" onClick={() => confirm("Excluir região?") && update((x) => ({ ...x, regions: x.regions.filter((y) => y.id !== r.id) }))}><Trash2 size={13} /></Button>
                </div>
                {r.ceps.length > 0 && <p className="mt-2 break-words font-mono text-xs text-muted">{r.ceps.join(", ")}</p>}
                {c?.msg && <div className="mt-2"><Notice tone={c.tone}>{c.msg}</Notice></div>}
                <p className="mt-3 text-xs text-muted">No Gerenciador: Localizações → Editar → Adicionar localizações em massa → Tipo: Códigos postais · País: Brasil → cole a lista → Fazer correspondência → marque “Salve essa lista” → nomeie como “{r.nome || "nome da região"}”.</p>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
