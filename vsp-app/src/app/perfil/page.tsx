"use client";
import { useState } from "react";
import { update, useData } from "@/lib/store";
import { PROFILE_CHECKS } from "@/lib/method";
import { profileNota, profileScore } from "@/lib/analysis";
import { AiButton, AiUnavailable, Card, CheckItem, CopyButton, Field, Input, Notice, PageHeader, Progress, Textarea, useAi, useStatus } from "@/components/ui";

type Sug = { username: string[]; nomePerfil: string[]; bio: string[]; destaques: string[]; postFixado: string };

export default function Perfil() {
  const d = useData();
  const status = useStatus();
  const ai = useAi<Sug>("perfil");
  const [sug, setSug] = useState<Sug | null>(null);
  const p = d.profile;
  const sc = profileScore(p.answers);
  const grupos = [...new Set(PROFILE_CHECKS.map((c) => c.grupo))];
  const setP = (patch: Partial<typeof p>) =>
    update((x) => {
      const profile = { ...x.profile, ...patch };
      return { ...x, profile, stepsDone: { ...x.stepsDone, perfil: profileScore(profile.answers) === 100 } };
    });

  return (
    <>
      <PageHeader title="Plano 1 · Otimização do perfil" desc="Quem vê o anúncio entra no perfil para saber onde fica, se é confiável, quem já comprou, como funciona, o WhatsApp e quanto custa. O perfil é seu primeiro vendedor." />
      <div className="grid gap-4 lg:grid-cols-5">
        <Card title="Diagnóstico do Instagram" className="lg:col-span-3" actions={<span className="text-sm">Nota <b className="text-lg">{profileNota(p.answers).toLocaleString("pt-BR", { minimumFractionDigits: 1 })}</b>/10</span>}>
          <Progress value={sc} label={`${PROFILE_CHECKS.filter((c) => p.answers[c.id]).length} de ${PROFILE_CHECKS.length} pontos certos`} />
          {PROFILE_CHECKS.some((c) => !p.answers[c.id]) && (
            <p className="mt-3 text-sm"><b>Arrume primeiro:</b> {PROFILE_CHECKS.filter((c) => !p.answers[c.id]).slice(0, 3).map((c) => c.texto).join(" · ")}</p>
          )}
          {grupos.map((g) => (
            <div key={g} className="mt-4">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{g}</p>
              {PROFILE_CHECKS.filter((c) => c.grupo === g).map((c) => (
                <CheckItem key={c.id} checked={Boolean(p.answers[c.id])} onChange={(v) => setP({ answers: { ...p.answers, [c.id]: v } })} label={c.texto} hint={c.dica} />
              ))}
            </div>
          ))}
        </Card>
        <div className="space-y-4 lg:col-span-2">
          <Card title="Rascunho do perfil">
            <div className="space-y-3">
              <Field label="@"><Input value={p.username} onChange={(e) => setP({ username: e.target.value })} placeholder="@pizzariadoze" /></Field>
              <Field label="Nome do perfil" hint="Aparece em negrito e conta na busca."><Input value={p.nomePerfil} onChange={(e) => setP({ nomePerfil: e.target.value })} placeholder="Pizzaria do Zé | Pizza artesanal em Moema" /></Field>
              <Field label="Bio" hint={`${p.bio.length}/150 caracteres · o quê, pra quem, onde, chamada para ação`}>
                <Textarea value={p.bio} maxLength={150} onChange={(e) => setP({ bio: e.target.value })} />
              </Field>
              {p.bio && <CopyButton text={p.bio} label="Copiar bio" />}
            </div>
          </Card>
          <Card title="Sugestões com IA">
            {status && !status.ai ? <AiUnavailable /> : (
              <AiButton loading={ai.loading} onClick={async () => setSug(await ai.run(d.business, `Perfil atual: @${p.username} · nome "${p.nomePerfil}" · bio "${p.bio}"`))}>Sugerir @, nome, bio e destaques</AiButton>
            )}
            {ai.error && <div className="mt-2"><Notice tone="err">{ai.error}</Notice></div>}
            {sug && (
              <div className="mt-3 space-y-3 text-sm">
                <SugList title="@" items={sug.username} onUse={(v) => setP({ username: v })} />
                <SugList title="Nome do perfil" items={sug.nomePerfil} onUse={(v) => setP({ nomePerfil: v })} />
                <SugList title="Bio" items={sug.bio} onUse={(v) => setP({ bio: v.slice(0, 150) })} />
                <div><p className="font-medium">Destaques</p><p className="text-muted">{sug.destaques.join(" · ")}</p></div>
                <div><p className="font-medium">Post fixado</p><p className="whitespace-pre-wrap text-muted">{sug.postFixado}</p></div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

function SugList({ title, items, onUse }: { title: string; items: string[]; onUse: (v: string) => void }) {
  return (
    <div>
      <p className="font-medium">{title}</p>
      <ul className="mt-1 space-y-1">
        {items.map((it) => (
          <li key={it} className="flex items-start justify-between gap-2 rounded-lg bg-surface-2 px-2 py-1.5">
            <span className="min-w-0 break-words">{it}</span>
            <button className="shrink-0 text-xs font-medium text-brand" onClick={() => onUse(it)}>Usar</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
