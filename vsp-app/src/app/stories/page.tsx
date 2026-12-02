"use client";
import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { uid, update, useData } from "@/lib/store";
import { weekDays } from "@/lib/analysis";
import { AiButton, AiUnavailable, Button, Card, CopyButton, Input, Notice, PageHeader, useAi, useStatus } from "@/components/ui";

type Dia = { dia: string; sequencia: { tipo: string; texto: string }[] };

const IDEIAS = [
  "Bastidores: abrindo a loja / preparando o primeiro pedido do dia",
  "Prova social: print de mensagem ou avaliação de cliente (com permissão)",
  "Enquete: “Qual você prefere?” entre dois produtos",
  "Caixinha de perguntas: “O que você quer saber sobre…?”",
  "Antes e depois / processo em 3 stories",
  "Lembrete da oferta-semente com figurinha de link para o WhatsApp",
  "Rosto do dono: por que começou o negócio (15s)",
  "Contagem regressiva para uma data especial / evento",
];

export default function Stories() {
  const d = useData();
  const status = useStatus();
  const ai = useAi<{ dias: Dia[] }>("stories");
  const [foco, setFoco] = useState("");
  const [dias, setDias] = useState<Dia[]>([]);

  const agendar = () => {
    const semana = weekDays(new Date()).slice(0, 5);
    update((x) => ({
      ...x,
      posts: [
        ...dias.slice(0, 5).map((dd, i) => ({
          id: uid(), tipo: "story" as const, tema: `Stories: ${dd.dia}`, data: semana[i], slides: [], legenda: "",
          roteiro: dd.sequencia.map((s, j) => `${j + 1}. [${s.tipo}] ${s.texto}`).join("\n"),
          seedId: null, status: "ideia" as const, imageUrls: "", igMediaId: "", publicadoEm: null,
        })),
        ...x.posts,
      ],
    }));
    alert("Sequências adicionadas ao calendário desta semana (seg a sex).");
  };

  return (
    <>
      <PageHeader title="Stories" desc="Stories quase todos os dias úteis mantêm você no campo de visão de quem já te segue — e de quem chegou pelo anúncio." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Roteiro da semana com IA" className="lg:col-span-2">
          {status && !status.ai ? <AiUnavailable /> : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input value={foco} onChange={(e) => setFoco(e.target.value)} placeholder="Foco da semana (ex.: lançamento do combo, semente X, Dia das Mães)" />
              <AiButton loading={ai.loading} onClick={async () => setDias((await ai.run(d.business, `${foco}\nSementes ativas: ${d.seeds.filter((s) => s.status === "no_ar" || s.status === "publicada").map((s) => s.titulo).join(", ") || "nenhuma"}`))?.dias ?? [])}>Gerar 5 dias</AiButton>
            </div>
          )}
          {ai.error && <div className="mt-2"><Notice tone="err">{ai.error}</Notice></div>}
          {dias.length > 0 && (
            <>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {dias.map((dd) => {
                  const txt = dd.sequencia.map((s, j) => `${j + 1}. [${s.tipo}] ${s.texto}`).join("\n");
                  return (
                    <div key={dd.dia} className="rounded-lg bg-surface-2 p-3 text-sm">
                      <div className="mb-1 flex items-center justify-between"><p className="font-semibold">{dd.dia}</p><CopyButton text={txt} /></div>
                      <ol className="list-decimal space-y-1 pl-5">{dd.sequencia.map((s, j) => <li key={j}><span className="text-muted">[{s.tipo}]</span> {s.texto}</li>)}</ol>
                    </div>
                  );
                })}
              </div>
              <Button variant="primary" className="mt-3" onClick={agendar}><CalendarPlus size={15} /> Colocar no calendário</Button>
            </>
          )}
        </Card>
        <Card title="Banco de ideias">
          <ul className="list-disc space-y-1.5 pl-5 text-sm">{IDEIAS.map((i) => <li key={i}>{i}</li>)}</ul>
        </Card>
      </div>
    </>
  );
}
