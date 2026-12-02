"use client";
import { CONCEPTS, FAQ, TRIAD, RULES } from "@/lib/method";
import { Card, PageHeader, Button } from "@/components/ui";
import { update, useData } from "@/lib/store";

export default function Metodo() {
  const d = useData();
  return (
    <>
      <PageHeader title="O método em uma página" desc="Resumo de bolso para consulta rápida enquanto você executa. Para entender de verdade, leia o playbook inteiro.">
        <Button variant={d.stepsDone.conceito ? "ghost" : "primary"} onClick={() => update((x) => ({ ...x, stepsDone: { ...x.stepsDone, conceito: !x.stepsDone.conceito } }))}>
          {d.stepsDone.conceito ? "Marcado como entendido" : "Entendi o conceito"}
        </Button>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-2">
        {CONCEPTS.map((c) => (
          <Card key={c.titulo} title={c.titulo}>
            <ul className="list-disc space-y-1.5 pl-5 text-sm">{c.pontos.map((p) => <li key={p}>{p}</li>)}</ul>
          </Card>
        ))}
      </div>

      <Card title="Teoria dos Degraus: três campanhas fixas, ao mesmo tempo" className="mt-4">
        <div className="grid gap-3 md:grid-cols-3">
          {Object.values(TRIAD).map((t) => (
            <div key={t.nome} className="rounded-lg bg-surface-2 p-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand">Degrau · {t.degrau}</p>
              <p className="font-semibold">{t.nome}</p>
              <p className="text-xs text-muted">Objetivo: {t.objetivo} · {t.volume}</p>
              <p className="mt-2">{t.papel}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">
          Mesma região, mesma oferta-semente, a partir de R$ {RULES.orcamentoMinimoDia},00/dia cada, sem data de término.
        </p>
      </Card>

      <Card title="Regras de ouro da análise" className="mt-4">
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>TPS (conversas ÷ alcance × 100) de cada oferta, a cada {RULES.rodizioDias} dias: a boa fica, a fraca sai, uma nova entra num conjunto novo.</li>
          <li>CTR abaixo de {RULES.ctrMinimo}% nos últimos {RULES.diasParaAvaliar} dias → semente precisa melhorar (referência geral; varia por segmento).</li>
          <li>Só 3 campanhas, sempre ligadas. Nada de 4ª campanha nem de recomeçar do zero. Destino sempre em mensagem, nunca em link.</li>
          <li>Desative sementes ruins após {RULES.diasParaAvaliar} dias e ponha novas no lugar — nunca fique sem anúncio ativo.</li>
          <li>Mantenha {RULES.sementesAtivasMin} a {RULES.sementesAtivasMax} sementes ativas por campanha; adicione novas a cada 2–4 semanas.</li>
          <li>Não edite semente rodando (reinicia o aprendizado). Não crie campanha separada por semente.</li>
          <li>Primeiro mês = verba de guerra. Os resultados crescem do 2º mês em diante com consistência, bom atendimento e fidelização.</li>
        </ul>
      </Card>

      <Card title="Dúvidas frequentes" className="mt-4">
        <dl className="space-y-3 text-sm">
          {FAQ.map((f) => (
            <div key={f.q}>
              <dt className="font-medium">{f.q}</dt>
              <dd className="text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}
