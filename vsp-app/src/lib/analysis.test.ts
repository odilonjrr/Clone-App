import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCeps, minBudgetForAds, judgeAd, operationAlerts, weekDays, profileScore, adLibraryUrl } from "./analysis.ts";
import type { AdMetric } from "./types.ts";

const base: AdMetric = {
  id: "1", adId: "", nome: "Semente A", campanha: "engajamento", status: "ACTIVE",
  noArDesde: "2026-11-01", impressoes: 1000, alcance: 800, frequencia: 1.25, cliques: 10,
  ctr: 1, gasto: 42, conversas: 6, atualizadoEm: "2026-11-20", fonte: "manual",
};

test("parseCeps normaliza formatos e remove duplicados", () => {
  const r = parseCeps("04102-000, 04115\n04116;04102 abc 1234");
  assert.deepEqual(r.ceps, ["04102", "04115", "04116"]);
  assert.deepEqual(r.invalidos, ["abc", "1234"]);
});

test("orçamento mínimo: R$6 até 2 anúncios, +R$6 por anúncio extra", () => {
  assert.equal(minBudgetForAds(1), 6);
  assert.equal(minBudgetForAds(2), 6);
  assert.equal(minBudgetForAds(3), 12);
  assert.equal(minBudgetForAds(5), 24);
});

test("judgeAd: aguarda antes de 7 dias, troca com CTR baixo, mantém com CTR bom", () => {
  const now = new Date("2026-11-05T12:00:00");
  assert.equal(judgeAd(base, now).acao, "aguardar");
  const later = new Date("2026-11-10T12:00:00");
  assert.equal(judgeAd(base, later).acao, "trocar");
  assert.equal(judgeAd({ ...base, ctr: 2.1 }, later).acao, "manter");
  assert.equal(judgeAd({ ...base, impressoes: 0 }, later).acao, "sem_dados");
});

test("operationAlerts avisa sobre poucas sementes e nenhum anúncio ativo", () => {
  const now = new Date("2026-11-20");
  const a = operationAlerts({ metrics: [base], seeds: [], posts: [], now });
  assert.ok(a.some((x) => x.texto.includes("1 semente")));
  const b = operationAlerts({ metrics: [{ ...base, status: "PAUSED" }], seeds: [], posts: [], now });
  assert.ok(b.some((x) => x.nivel === "erro"));
});

test("weekDays começa na segunda", () => {
  const w = weekDays(new Date(2026, 11, 2)); // quarta, 2/dez/2026
  assert.equal(w[0], "2026-11-30");
  assert.equal(w[6], "2026-12-06");
});

test("profileScore conta itens marcados", () => {
  assert.equal(profileScore({}), 0);
  assert.ok(profileScore({ username: true, nome: true }) > 0);
});

test("adLibraryUrl monta busca no Brasil", () => {
  const u = new URL(adLibraryUrl("Pizzaria do Zé"));
  assert.equal(u.searchParams.get("country"), "BR");
  assert.equal(u.searchParams.get("q"), "Pizzaria do Zé");
});

test("TPS: conversas ÷ alcance × 100 e faixas", async () => {
  const { tps, tpsNivel } = await import("./analysis.ts");
  assert.equal(tps(6, 800), 0.75);
  assert.equal(tps(1, 0), null);
  assert.equal(tpsNivel(1.24), "bom");
  assert.equal(tpsNivel(0.62), "aceitavel");
  assert.equal(tpsNivel(0.38), "trocar");
});

test("rodízio: agrupa por oferta nas 3 campanhas, troca a fraca, aguarda a nova", async () => {
  const { weeklyRotation } = await import("./analysis.ts");
  const now = new Date("2026-11-20T12:00:00");
  const ad = (nome: string, alcance: number, conversas: number, noArDesde = "2026-11-01"): AdMetric => ({ ...base, id: nome, nome, alcance, conversas, noArDesde });
  const r = weeklyRotation(
    [
      ad("Promoção · reconhecimento", 1000, 8), ad("Promoção · engajamento", 500, 10),
      ad("Bastidor · engajamento", 1000, 3),
      ad("Nova · engajamento", 400, 0, "2026-11-18"),
      { ...ad("Pausada · vendas", 10, 5), status: "PAUSED" },
    ],
    now,
  );
  assert.equal(r.ofertas.length, 3);
  assert.deepEqual(r.ficam.map((o) => o.oferta), ["Promoção"]);
  assert.deepEqual(r.saem.map((o) => o.oferta), ["Bastidor"]);
  assert.deepEqual(r.aguardam.map((o) => o.oferta), ["Nova"]);
  assert.equal(r.precisaNovaAntes, false);
  const so = weeklyRotation([ad("Bastidor · engajamento", 1000, 3)], now);
  assert.equal(so.precisaNovaAntes, true);
});

test("nível sobe com os pontos", async () => {
  const { level } = await import("./analysis.ts");
  assert.equal(level(0).nome, "Semente");
  assert.equal(level(60).nome, "Broto");
  assert.equal(level(330).proximo, null);
});
