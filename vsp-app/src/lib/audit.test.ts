import { test } from "node:test";
import assert from "node:assert/strict";
import { auditTriad, type AuditSnapshot, type AuditAdset } from "./audit.ts";

const set = (id: string, campaignId: string, extra: Partial<AuditAdset> = {}): AuditAdset => ({
  id, campaignId, name: id, status: "ACTIVE", optimizationGoal: "CONVERSATIONS", destinationType: "MESSAGING_INSTAGRAM_DIRECT_MESSENGER_WHATSAPP",
  frequency: null, hasZips: true, hasCityOrRadius: false, platforms: ["facebook", "instagram", "messenger"], endTime: null, ...extra,
});

const good: AuditSnapshot = {
  campaigns: [
    { id: "c1", name: "[1] SER MAIS CONHECIDO · Centro", objective: "OUTCOME_AWARENESS", status: "ACTIVE", dailyBudget: 6, lifetimeBudget: null, stopTime: null },
    { id: "c2", name: "[2] SER DESEJADO · Centro", objective: "OUTCOME_ENGAGEMENT", status: "ACTIVE", dailyBudget: 12, lifetimeBudget: null, stopTime: null },
    { id: "c3", name: "⚡ [3] Ser Lucrativo", objective: "OUTCOME_SALES", status: "ACTIVE", dailyBudget: 6, lifetimeBudget: null, stopTime: null },
  ],
  adsets: [
    set("s1", "c1", { optimizationGoal: "REACH", destinationType: null, frequency: { max: 3, days: 7 } }),
    set("s2", "c2"), set("s3", "c3"),
  ],
  ads: [
    { id: "a1", campaignId: "c1", adsetId: "s1", status: "ACTIVE" },
    { id: "a2", campaignId: "c2", adsetId: "s2", status: "ACTIVE" },
    { id: "a3", campaignId: "c2", adsetId: "s2", status: "ACTIVE" },
    { id: "a4", campaignId: "c3", adsetId: "s3", status: "ACTIVE" },
  ],
};

test("auditoria: estrutura certa = 100%", () => {
  const r = auditTriad(good);
  assert.deepEqual(r.itens.filter((i) => !i.ok).map((i) => i.id), []);
  assert.equal(r.saude, 100);
});

test("auditoria: aponta quarta campanha, frequência, link e Audience Network", () => {
  const bad: AuditSnapshot = {
    ...good,
    campaigns: [...good.campaigns, { id: "c4", name: "Promo Black Friday", objective: "OUTCOME_TRAFFIC", status: "ACTIVE", dailyBudget: 20, lifetimeBudget: null, stopTime: null }],
    adsets: [
      set("s1", "c1", { optimizationGoal: "REACH", destinationType: null, frequency: { max: 5, days: 7 } }),
      set("s2", "c2", { destinationType: "WEBSITE", optimizationGoal: "LINK_CLICKS" }),
      set("s3", "c3", { platforms: null }),
    ],
  };
  const r = auditTriad(bad);
  const falhas = r.itens.filter((i) => !i.ok).map((i) => i.id).sort();
  assert.deepEqual(falhas, ["destino_mensagem", "frequencia", "sem_audience_network", "sem_quarta"]);
  assert.ok(r.saude < 100);
});

test("auditoria: sem campanhas", () => {
  const r = auditTriad({ campaigns: [], adsets: [], ads: [] });
  assert.equal(r.saude, 0);
});
