"use client";
// Armazenamento local (no navegador). Simples e privado: nada sai do seu aparelho
// a não ser as chamadas que você faz para a IA e para a Meta.
// Use Configurações → Backup para exportar/importar um arquivo JSON.
import { useSyncExternalStore } from "react";
import type { AppData } from "./types";

const KEY = "semeador:data:v1";

export function emptyData(): AppData {
  return {
    version: 1,
    business: { nome: "", segmento: "", cidade: "", bairros: "", publico: "", diferencial: "", whatsapp: "", instagram: "", tom: "próximo e direto" },
    profile: { answers: {}, username: "", nomePerfil: "", bio: "", notes: "" },
    competitors: [],
    seeds: [],
    posts: [],
    regions: [],
    triad: {
      regionId: "",
      seedId: "",
      igMediaId: "",
      orcamentoReconhecimento: 6,
      orcamentoEngajamento: 6,
      orcamentoVendas: 6,
      idadeMin: 18,
      idadeMax: 65,
      destinos: { instagram: true, messenger: true, whatsapp: true },
      mensagens: { saudacao: "", afirmacao: "", resposta: "", acompanhamento: "" },
    },
    campaigns: [],
    metrics: [],
    stepsDone: {},
    journal: [],
    rodizios: [],
    auditoria: { data: null, saude: null, fonte: "manual", marcados: {} },
  };
}

let cache: AppData | null = null;
const listeners = new Set<() => void>();

// Momento da última gravação (para mostrar “✓ Salvo” na tela).
let lastSave = 0;
const saveListeners = new Set<() => void>();
export function useLastSave(): number {
  return useSyncExternalStore(
    (cb) => {
      saveListeners.add(cb);
      return () => saveListeners.delete(cb);
    },
    () => lastSave,
    () => 0,
  );
}
const SERVER_SNAPSHOT = emptyData();

function read(): AppData {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    cache = raw ? migrate(JSON.parse(raw)) : emptyData();
  } catch {
    cache = emptyData();
  }
  return cache;
}

function migrate(d: Partial<AppData>): AppData {
  const e = emptyData();
  return {
    ...e,
    ...d,
    business: { ...e.business, ...d.business },
    profile: { ...e.profile, ...d.profile },
    auditoria: { ...e.auditoria, ...d.auditoria },
    triad: { ...e.triad, ...d.triad, destinos: { ...e.triad.destinos, ...d.triad?.destinos }, mensagens: { ...e.triad.mensagens, ...d.triad?.mensagens } },
    version: 1,
  };
}

function write(next: AppData) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    lastSave = Date.now();
  } catch {
    // armazenamento cheio ou bloqueado: mantém em memória nesta sessão
    lastSave = -Date.now();
  }
  listeners.forEach((l) => l());
  saveListeners.forEach((l) => l());
}

export function update(fn: (d: AppData) => AppData) {
  write(fn(read()));
}

export function replaceAll(d: unknown) {
  write(migrate(d as Partial<AppData>));
}

export function useData(): AppData {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          cache = null;
          cb();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    read,
    () => SERVER_SNAPSHOT,
  );
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function nowIso(): string {
  return new Date().toISOString();
}
