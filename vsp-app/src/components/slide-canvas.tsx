"use client";
import { useEffect, useRef } from "react";
import type { Slide } from "@/lib/types";

export type SlideTheme = { bg: string; fg: string; accent: string };

export const THEMES: Record<string, SlideTheme> = {
  Verde: { bg: "#1f6f4a", fg: "#ffffff", accent: "#ffd166" },
  Creme: { bg: "#f6f1e7", fg: "#1c2430", accent: "#d9452b" },
  Noite: { bg: "#141a24", fg: "#f3f5f8", accent: "#5ee0a0" },
  Coral: { bg: "#e4572e", fg: "#ffffff", accent: "#1c2430" },
};

export const W = 1080;
export const H = 1350;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = w;
      } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

/** Desenha um slide 1080×1350 (formato retrato do feed). */
export function drawSlide(canvas: HTMLCanvasElement, slide: Slide, idx: number, total: number, theme: SlideTheme, handle: string) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const pad = 96;
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = theme.accent;
  ctx.fillRect(pad, pad, 120, 14);

  const font = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  // Título: diminui a fonte até caber em até 5 linhas
  let size = idx === 0 ? 104 : 80;
  let titleLines: string[] = [];
  for (; size >= 48; size -= 4) {
    ctx.font = `800 ${size}px ${font}`;
    titleLines = wrap(ctx, slide.titulo, W - pad * 2);
    if (titleLines.length <= 5) break;
  }
  ctx.fillStyle = theme.fg;
  ctx.textBaseline = "top";
  let y = pad + 70;
  for (const l of titleLines) {
    ctx.fillText(l, pad, y);
    y += size * 1.12;
  }

  y += 40;
  let bodySize = 46;
  let bodyLines: string[] = [];
  for (; bodySize >= 28; bodySize -= 2) {
    ctx.font = `400 ${bodySize}px ${font}`;
    bodyLines = wrap(ctx, slide.texto, W - pad * 2);
    if (y + bodyLines.length * bodySize * 1.35 < H - pad - 80) break;
  }
  ctx.globalAlpha = 0.92;
  for (const l of bodyLines) {
    ctx.fillText(l, pad, y);
    y += bodySize * 1.35;
  }
  ctx.globalAlpha = 1;

  ctx.font = `600 32px ${font}`;
  ctx.fillStyle = theme.fg;
  ctx.globalAlpha = 0.7;
  ctx.fillText(handle ? (handle.startsWith("@") ? handle : `@${handle}`) : "", pad, H - pad - 20);
  const pg = `${idx + 1}/${total}`;
  ctx.fillText(pg, W - pad - ctx.measureText(pg).width, H - pad - 20);
  if (idx < total - 1) {
    ctx.fillStyle = theme.accent;
    ctx.globalAlpha = 1;
    const arrow = "arraste →";
    ctx.fillText(arrow, W / 2 - ctx.measureText(arrow).width / 2, H - pad - 20);
  }
  ctx.globalAlpha = 1;
}

export function SlidePreview({ slide, idx, total, theme, handle }: { slide: Slide; idx: number; total: number; theme: SlideTheme; handle: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawSlide(ref.current, slide, idx, total, theme, handle);
  }, [slide, idx, total, theme, handle]);
  return <canvas ref={ref} className="aspect-[4/5] w-full rounded-lg border border-line" aria-label={`Slide ${idx + 1}: ${slide.titulo}`} />;
}

export async function downloadSlides(slides: Slide[], theme: SlideTheme, handle: string, base: string) {
  const canvas = document.createElement("canvas");
  for (let i = 0; i < slides.length; i++) {
    drawSlide(canvas, slides[i], i, slides.length, theme, handle);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) continue;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${base}-${String(i + 1).padStart(2, "0")}.png`;
    a.click();
    URL.revokeObjectURL(a.href);
    await new Promise((r) => setTimeout(r, 250));
  }
}
