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
