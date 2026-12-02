"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Download, Plus, Send, Trash2, ArrowLeft } from "lucide-react";
import { nowIso, uid, update, useData } from "@/lib/store";
import { isoDate, weekDays } from "@/lib/analysis";
import type { Post, Slide } from "@/lib/types";
import { AiButton, AiUnavailable, Badge, Button, Card, CopyButton, Empty, Field, Input, Notice, PageHeader, Select, Textarea, useAi, useStatus } from "@/components/ui";
import { SlidePreview, THEMES, downloadSlides } from "@/components/slide-canvas";

const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export default function PostsPage() {
  return (
    <Suspense>
      <Posts />
    </Suspense>
  );
}

function Posts() {
  const d = useData();
  const params = useSearchParams();
  const router = useRouter();
  const [offset, setOffset] = useState(0);
  const id = params.get("id");
  const post = d.posts.find((p) => p.id === id);
  if (id && post) return <Editor post={post} onBack={() => router.push("/posts")} />;

  const ref = new Date();
  ref.setDate(ref.getDate() + offset * 7);
  const week = weekDays(ref);
  const today = isoDate(new Date());
  const add = (data: string, tipo: Post["tipo"] = "carrossel") => {
    const nid = uid();
    update((x) => ({ ...x, posts: [{ id: nid, tipo, tema: "", data, slides: [], legenda: "", roteiro: "", seedId: null, status: "ideia", imageUrls: "", igMediaId: "", publicadoEm: null }, ...x.posts] }));
    router.push(`/posts?id=${nid}`);
  };

  return (
    <>
      <PageHeader title="Posts e calendário" desc="Regra: feed toda semana (carrossel ou reels) e stories quase todo dia útil. Planeje aqui, gere com IA, exporte as imagens e publique.">
        <Button variant="primary" onClick={() => add(today)}><Plus size={15} /> Novo post</Button>
      </PageHeader>
      <Card
        title={`Semana de ${new Date(week[0] + "T12:00").toLocaleDateString("pt-BR")}`}
        actions={
          <>
            <Button size="sm" aria-label="Semana anterior" onClick={() => setOffset(offset - 1)}><ChevronLeft size={15} /></Button>
            <Button size="sm" onClick={() => setOffset(0)}>Hoje</Button>
            <Button size="sm" aria-label="Próxima semana" onClick={() => setOffset(offset + 1)}><ChevronRight size={15} /></Button>
          </>
        }
      >
        <div className="grid gap-2 sm:grid-cols-7">
          {week.map((day, i) => {
            const items = d.posts.filter((p) => p.data === day);
            return (
              <div key={day} className={`min-h-28 rounded-lg border p-2 ${day === today ? "border-brand" : "border-line"}`}>
                <div className="mb-1 flex items-center justify-between text-xs text-muted">
                  <span>{DIAS[i]} {day.slice(8)}</span>
                  <button aria-label={`Adicionar post em ${day}`} onClick={() => add(day)} className="rounded p-0.5 hover:bg-surface-2"><Plus size={13} /></button>
                </div>
                <ul className="space-y-1">
                  {items.map((p) => (
                    <li key={p.id}>
                      <button onClick={() => router.push(`/posts?id=${p.id}`)} className={`w-full truncate rounded px-1.5 py-1 text-left text-xs ${p.status === "publicado" ? "bg-ok-bg text-ok-ink" : p.seedId ? "bg-warn-bg text-warn-ink" : "bg-surface-2"}`}>
                        {p.tipo === "story" ? "◌ " : "▣ "}{p.tema || "(sem tema)"}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted">Amarelo = oferta-semente · verde = publicado</p>
      </Card>

      <Card title="Todos os posts" className="mt-4">
        {d.posts.length === 0 ? <Empty>Sem posts ainda.</Empty> : (
          <ul className="divide-y divide-line">
            {[...d.posts].sort((a, b) => b.data.localeCompare(a.data)).map((p) => (
              <li key={p.id}>
                <button className="flex w-full items-center justify-between gap-2 py-2 text-left text-sm hover:opacity-80" onClick={() => router.push(`/posts?id=${p.id}`)}>
                  <span className="min-w-0 truncate">{new Date(p.data + "T12:00").toLocaleDateString("pt-BR")} · {p.tema || "(sem tema)"}</span>
                  <span className="flex shrink-0 gap-1"><Badge>{p.tipo}</Badge><Badge tone={p.status === "publicado" ? "ok" : p.status === "pronto" ? "brand" : "neutral"}>{p.status}</Badge></span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

type Carrossel = { slides: Slide[]; legenda: string; sugestaoVisual: string };
type Reels = { gancho: string; roteiro: { cena: string; fala: string }[]; legenda: string };

function Editor({ post, onBack }: { post: Post; onBack: () => void }) {
  const d = useData();
  const status = useStatus();
  const seed = d.seeds.find((s) => s.id === post.seedId);
  const aiCar = useAi<Carrossel>("carrossel");
  const aiReels = useAi<Reels>("reels");
  const aiLeg = useAi<{ legendas: string[] }>("legenda");
  const [legendas, setLegendas] = useState<string[]>([]);
  const [dica, setDica] = useState("");
  const [themeName, setThemeName] = useState("Verde");
  const [pub, setPub] = useState<{ loading: boolean; msg: string; tone: "ok" | "err" }>({ loading: false, msg: "", tone: "ok" });
  const theme = THEMES[themeName];
  const set = (patch: Partial<Post>) => update((x) => ({ ...x, posts: x.posts.map((p) => (p.id === post.id ? { ...p, ...patch } : p)) }));
  const setSlide = (i: number, patch: Partial<Slide>) => set({ slides: post.slides.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const seedBrief = seed
    ? `Este post É uma oferta-semente que vai rodar nos anúncios.\nOferta: ${seed.oferta}\nBenefício: ${seed.beneficio}\nChamada para comentar: ${seed.gatilhoComentario}\nChamada para mensagem: ${seed.cta}`
    : "";
  const pedido = `Tema do post: ${post.tema || "(livre)"}\n${seedBrief}`;
  const handle = d.business.instagram || d.profile.username;

  const gerar = async () => {
    if (post.tipo === "reels") {
      const r = await aiReels.run(d.business, pedido);
      if (r) set({ roteiro: `GANCHO: ${r.gancho}\n\n${r.roteiro.map((c, i) => `${i + 1}. [${c.cena}] ${c.fala}`).join("\n")}`, legenda: r.legenda });
    } else {
      const r = await aiCar.run(d.business, pedido);
      if (r) {
        set({ slides: r.slides, legenda: r.legenda });
        setDica(r.sugestaoVisual);
      }
    }
  };

  const publicar = async () => {
    setPub({ loading: true, msg: "", tone: "ok" });
    try {
      const res = await fetch("/api/meta/publish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ imageUrls: post.imageUrls.split("\n"), caption: post.legenda }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      set({ status: "publicado", igMediaId: j.id, publicadoEm: nowIso() });
      if (seed) update((x) => ({ ...x, seeds: x.seeds.map((s) => (s.id === seed.id ? { ...s, status: "publicada", igMediaId: j.id, igPermalink: j.permalink } : s)) }));
      setPub({ loading: false, msg: `Publicado! ${j.permalink || ""}`, tone: "ok" });
    } catch (e) {
      setPub({ loading: false, msg: e instanceof Error ? e.message : String(e), tone: "err" });
    }
  };

  const loading = aiCar.loading || aiReels.loading;
  const err = aiCar.error || aiReels.error;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Button onClick={onBack}><ArrowLeft size={15} /> Calendário</Button>
        <Button variant="danger" onClick={() => { if (confirm("Excluir este post?")) { update((x) => ({ ...x, posts: x.posts.filter((p) => p.id !== post.id) })); onBack(); } }}><Trash2 size={14} /> Excluir</Button>
      </div>
      {seed && <div className="mb-4"><Notice tone="warn">Este post é a oferta-semente <b>{seed.titulo}</b>. Ao publicar, ele vira o “post existente” usado nas 3 campanhas.</Notice></div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Planejamento">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Tema / ideia"><Input value={post.tema} onChange={(e) => set({ tema: e.target.value })} placeholder="Ex.: bastidores da massa de fermentação natural" /></Field></div>
            <Field label="Tipo">
              <Select value={post.tipo} onChange={(e) => set({ tipo: e.target.value as Post["tipo"] })}>
                <option value="carrossel">Carrossel</option><option value="reels">Reels</option><option value="imagem">Imagem única</option><option value="story">Story</option>
              </Select>
            </Field>
            <Field label="Data"><Input type="date" value={post.data} onChange={(e) => set({ data: e.target.value })} /></Field>
            <Field label="Status">
              <Select value={post.status} onChange={(e) => set({ status: e.target.value as Post["status"], publicadoEm: e.target.value === "publicado" ? (post.publicadoEm ?? nowIso()) : post.publicadoEm })}>
                <option value="ideia">Ideia</option><option value="pronto">Pronto</option><option value="publicado">Publicado</option>
              </Select>
            </Field>
          </div>
          {post.tipo === "imagem" && <div className="mt-3"><Notice tone="warn">Imagem única segura pouco a atenção. Para sementes, prefira carrossel ou reels.</Notice></div>}
          <div className="mt-4">
            {status && !status.ai ? <AiUnavailable /> : (
              <AiButton loading={loading} onClick={gerar} disabled={post.tipo === "story"}>
                {post.tipo === "reels" ? "Gerar roteiro de reels" : "Gerar carrossel e legenda"}
              </AiButton>
            )}
            {post.tipo === "story" && <p className="mt-2 text-xs text-muted">Para stories use a tela Stories.</p>}
            {err && <div className="mt-2"><Notice tone="err">{err}</Notice></div>}
            {dica && <div className="mt-2"><Notice>Sugestão visual: {dica}</Notice></div>}
          </div>
        </Card>

        <Card title="Legenda" actions={post.legenda ? <CopyButton text={post.legenda} /> : null}>
          <Textarea rows={9} value={post.legenda} onChange={(e) => set({ legenda: e.target.value })} placeholder="Escreva ou gere com IA. Termine com a chamada para mensagem e para comentar." />
          <div className="mt-2 flex items-center justify-between text-xs text-muted">
            <span>{post.legenda.length}/2200</span>
            {status?.ai && (
              <Button size="sm" disabled={aiLeg.loading} onClick={async () => setLegendas((await aiLeg.run(d.business, `${pedido}\nRascunho atual: ${post.legenda}`))?.legendas ?? [])}>
                {aiLeg.loading ? "Gerando…" : "3 opções de legenda"}
              </Button>
            )}
          </div>
          {legendas.map((l) => (
            <div key={l} className="mt-2 rounded-lg bg-surface-2 p-2 text-sm">
              <p className="whitespace-pre-wrap">{l}</p>
              <button className="mt-1 text-xs font-medium text-brand" onClick={() => set({ legenda: l })}>Usar esta</button>
            </div>
          ))}
        </Card>
      </div>

      {post.tipo === "reels" && (
        <Card title="Roteiro do reels" className="mt-4" actions={post.roteiro ? <CopyButton text={post.roteiro} /> : null}>
          <Textarea rows={10} value={post.roteiro} onChange={(e) => set({ roteiro: e.target.value })} />
        </Card>
      )}

      {(post.tipo === "carrossel" || post.tipo === "imagem") && (
        <Card
          title="Slides (1080×1350)"
          className="mt-4"
          actions={
            <>
              <Select value={themeName} onChange={(e) => setThemeName(e.target.value)} aria-label="Tema de cores" className="!w-auto !py-1.5">
                {Object.keys(THEMES).map((t) => <option key={t}>{t}</option>)}
              </Select>
              <Button size="sm" onClick={() => set({ slides: [...post.slides, { titulo: "Novo slide", texto: "" }] })}><Plus size={13} /> Slide</Button>
              {post.slides.length > 0 && <Button size="sm" variant="primary" onClick={() => downloadSlides(post.slides, theme, handle, (post.tema || "post").slice(0, 30).replace(/\W+/g, "-"))}><Download size={13} /> Baixar PNGs</Button>}
            </>
          }
        >
          {post.slides.length === 0 ? <Empty>Gere com IA ou adicione slides. Os slides com texto servem como capa e páginas de texto; misture com suas fotos reais.</Empty> : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {post.slides.map((s, i) => (
                <div key={i} className="space-y-2">
                  <SlidePreview slide={s} idx={i} total={post.slides.length} theme={theme} handle={handle} />
                  <Input value={s.titulo} onChange={(e) => setSlide(i, { titulo: e.target.value })} aria-label={`Título do slide ${i + 1}`} />
                  <Textarea value={s.texto} onChange={(e) => setSlide(i, { texto: e.target.value })} aria-label={`Texto do slide ${i + 1}`} />
                  <div className="flex gap-1">
                    <Button size="sm" disabled={i === 0} onClick={() => { const a = [...post.slides]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set({ slides: a }); }}>←</Button>
                    <Button size="sm" disabled={i === post.slides.length - 1} onClick={() => { const a = [...post.slides]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; set({ slides: a }); }}>→</Button>
                    <Button size="sm" variant="danger" onClick={() => set({ slides: post.slides.filter((_, j) => j !== i) })}><Trash2 size={13} /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {post.tipo !== "story" && (
        <Card title="Publicar" className="mt-4">
          {status?.meta.ok ? (
            <>
              <Field label="URLs públicas das imagens (uma por linha, na ordem)" hint="A API do Instagram só aceita imagens hospedadas em https. Suba os PNGs (ex.: no seu site, Google Drive público não funciona) e cole os links. Vídeo/reels: publique pelo app do Instagram.">
                <Textarea rows={4} value={post.imageUrls} onChange={(e) => set({ imageUrls: e.target.value })} placeholder="https://…/slide-01.png" />
              </Field>
              <Button variant="primary" className="mt-3" disabled={pub.loading || !post.imageUrls.trim()} onClick={publicar}><Send size={15} /> {pub.loading ? "Publicando…" : "Publicar no Instagram agora"}</Button>
              {pub.msg && <div className="mt-2"><Notice tone={pub.tone}>{pub.msg}</Notice></div>}
            </>
          ) : (
            <Notice>
              Sem a Meta conectada: baixe os PNGs, publique pelo app do Instagram e marque o status como <b>Publicado</b>. {seed && "Depois cole o link do post na semente."}
            </Notice>
          )}
        </Card>
      )}
    </>
  );
}
