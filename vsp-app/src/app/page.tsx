"use client";
import Link from "next/link";
import { ArrowRight, CircleCheck, Circle, Trophy, ShieldCheck, Thermometer } from "lucide-react";
import { useData, update } from "@/lib/store";
import { STEPS, RULES } from "@/lib/method";
import { operationAlerts, profileNota, weekDays, isoDate, missions, level, weeklyRotation, tpsNivel } from "@/lib/analysis";
import { Card, PageHeader, Progress, Notice, Badge, useStatus } from "@/components/ui";

export default function Painel() {
  const d = useData();
  const status = useStatus();
  const now = new Date();
  const alerts = operationAlerts({ metrics: d.metrics, seeds: d.seeds, posts: d.posts, now });
  const doneCount = STEPS.filter((s) => d.stepsDone[s.id]).length;
  const next = STEPS.find((s) => !d.stepsDone[s.id]);
  const week = weekDays(now);
  const postsWeek = d.posts.filter((p) => week.includes(p.data));
  const feedWeek = postsWeek.filter((p) => p.tipo !== "story");
  const storiesWeek = postsWeek.filter((p) => p.tipo === "story");
  const sementesNoAr = d.seeds.filter((s) => s.status === "no_ar").length;
  const today = isoDate(now);
  const ms = missions(d, now);
  const pontos = ms.filter((m) => m.feito).reduce((a, m) => a + m.pontos, 0);
  const lv = level(pontos);
  const proxima = ms.find((m) => !m.feito);
  const rot = weeklyRotation(d.metrics, now);
  const NIVEL = { bom: "Bom", aceitavel: "Aceitável", trocar: "Trocar" } as const;

  return (
    <>
      <PageHeader
        title={d.business.nome ? `Olá, ${d.business.nome}` : "Painel"}
        desc="Aplique o método passo a passo: perfil, sementes, região e a tríade de campanhas rodando sem parar."
      />

      {!d.business.nome && (
        <div className="mb-4">
          <Notice tone="warn">
            Comece cadastrando seu negócio em <Link className="underline" href="/configuracoes">Configurações</Link>. A IA usa esses dados para escrever posts e ofertas.
          </Notice>
        </div>
      )}

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="flex items-center gap-2 text-sm text-muted"><Trophy size={16} /> Nível</p>
          <p className="mt-1 text-2xl font-bold">{lv.nome}</p>
          <p className="text-sm text-muted">{pontos} pontos{lv.proximo ? ` · faltam ${lv.proximo.faltam} para ${lv.proximo.nome}` : " · nível máximo"}</p>
        </Card>
        <Link href="/analise" className="block">
          <Card className="h-full hover:opacity-90">
            <p className="flex items-center gap-2 text-sm text-muted"><Thermometer size={16} /> Temperatura · TPS da semana</p>
            <p className="mt-1 text-2xl font-bold">{rot.tpsSemana === null ? "—" : rot.tpsSemana.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
            <p className="text-sm text-muted">{rot.tpsSemana === null ? "Sem métricas ainda" : NIVEL[tpsNivel(rot.tpsSemana)]}{rot.saem.length ? ` · ${rot.saem.length} oferta(s) para trocar` : ""}</p>
          </Card>
        </Link>
        <Link href="/auditoria" className="block">
          <Card className="h-full hover:opacity-90">
            <p className="flex items-center gap-2 text-sm text-muted"><ShieldCheck size={16} /> Saúde do tráfego</p>
            <p className="mt-1 text-2xl font-bold">{d.auditoria.saude === null ? "—" : `${d.auditoria.saude}%`}</p>
            <p className="text-sm text-muted">{d.auditoria.saude === null ? "Ainda não conferida" : d.auditoria.saude >= 90 ? "Do jeito do método" : "Tem item para ajustar"}</p>
          </Card>
        </Link>
      </div>

      <Card title="Missões" className="mb-4" actions={proxima && <Link href={proxima.href} className="inline-flex items-center gap-1 text-sm font-medium text-brand">Próxima: {proxima.titulo} <ArrowRight size={14} /></Link>}>
        <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {ms.map((m) => (
            <li key={m.id}>
              <Link href={m.href} className="flex items-start gap-2 rounded-lg p-2 text-sm hover:bg-surface-2">
                {m.feito ? <CircleCheck size={18} className="mt-0.5 shrink-0 text-brand" /> : <Circle size={18} className="mt-0.5 shrink-0 text-muted" />}
                <span className="min-w-0">
                  <span className={m.feito ? "text-muted line-through" : "font-medium"}>{m.titulo}</span>
                  <span className="block text-xs text-muted">+{m.pontos} pts{m.semanal ? " · toda semana" : ""} · {m.desc}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Próximo passo" className="md:col-span-2">
          <Progress value={Math.round((doneCount / STEPS.length) * 100)} label={`${doneCount} de ${STEPS.length} etapas`} />
          {next ? (
            <Link href={next.href} className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-surface-2 p-3 hover:opacity-90">
              <span>
                <span className="block font-medium">{next.titulo}</span>
                <span className="block text-sm text-muted">{next.desc}</span>
              </span>
              <ArrowRight size={18} className="shrink-0" />
            </Link>
          ) : (
            <p className="mt-4 text-sm">Estrutura completa. Agora é manter o ritmo: novas sementes a cada 2–4 semanas e análise semanal.</p>
          )}
          <ul className="mt-4 grid gap-1 sm:grid-cols-2">
            {STEPS.map((s) => (
              <li key={s.id} className="flex items-center gap-2 text-sm">
                <button
                  aria-label={d.stepsDone[s.id] ? `Desmarcar ${s.titulo}` : `Marcar ${s.titulo} como feito`}
                  onClick={() => update((x) => ({ ...x, stepsDone: { ...x.stepsDone, [s.id]: !x.stepsDone[s.id] } }))}
                >
                  {d.stepsDone[s.id] ? <CircleCheck size={18} className="text-brand" /> : <Circle size={18} className="text-muted" />}
                </button>
                <Link href={s.href} className="hover:underline">{s.titulo}</Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Esta semana">
          <dl className="space-y-3 text-sm">
            <Row k="Posts no feed (planejados)" v={`${feedWeek.length} / ${RULES.postsFeedPorSemana}+`} ok={feedWeek.length >= RULES.postsFeedPorSemana} />
            <Row k="Dias com stories (planejados)" v={`${new Set(storiesWeek.map((s) => s.data)).size} / ${RULES.storiesPorSemana}`} ok={new Set(storiesWeek.map((s) => s.data)).size >= RULES.storiesPorSemana} />
            <Row k="Sementes no ar" v={`${sementesNoAr}`} ok={sementesNoAr >= RULES.sementesAtivasMin} />
            <Row k="Nota do perfil" v={`${profileNota(d.profile.answers).toLocaleString("pt-BR")}/10`} ok={profileNota(d.profile.answers) >= 8} />
          </dl>
          <Link href="/posts" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand">Abrir calendário <ArrowRight size={14} /></Link>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title="Alertas">
          {alerts.length === 0 ? (
            <p className="text-sm text-muted">Nada pendente. 👌</p>
          ) : (
            <div className="space-y-2">
              {alerts.map((a, i) => (
                <Notice key={i} tone={a.nivel === "erro" ? "err" : a.nivel === "aviso" ? "warn" : "info"}>{a.texto}</Notice>
              ))}
            </div>
          )}
        </Card>
        <Card title="Hoje">
          <ul className="space-y-2 text-sm">
            {d.posts.filter((p) => p.data === today).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2">
                <span className="truncate">{p.tema || "(sem tema)"}</span>
                <Badge tone={p.status === "publicado" ? "ok" : "neutral"}>{p.tipo}</Badge>
              </li>
            ))}
            {d.posts.filter((p) => p.data === today).length === 0 && <li className="text-muted">Nada planejado para hoje. Que tal uma sequência de stories?</li>}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <Badge tone={status?.ai ? "ok" : "neutral"}>IA {status?.ai ? "ligada" : "desligada"}</Badge>
            <Badge tone={status?.meta.ok ? "ok" : status?.metaConfigurada ? "err" : "neutral"}>
              Meta {status?.meta.ok ? "conectada" : status?.metaConfigurada ? "com erro" : "modo manual"}
            </Badge>
          </div>
        </Card>
      </div>
    </>
  );
}

function Row({ k, v, ok }: { k: string; v: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted">{k}</dt>
      <dd><Badge tone={ok ? "ok" : "warn"}>{v}</Badge></dd>
    </div>
  );
}
