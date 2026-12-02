"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen, CalendarDays, ChartLine, Home, Map, Megaphone, Menu, Settings, ShieldCheck, Sprout, Telescope, UserRound, X, Clapperboard,
} from "lucide-react";

export const NAV = [
  { href: "/", label: "Painel", icon: Home },
  { href: "/metodo", label: "O método", icon: BookOpen },
  { href: "/perfil", label: "Perfil", icon: UserRound },
  { href: "/concorrentes", label: "Concorrentes", icon: Telescope },
  { href: "/sementes", label: "Ofertas-semente", icon: Sprout },
  { href: "/posts", label: "Posts e calendário", icon: CalendarDays },
  { href: "/stories", label: "Stories", icon: Clapperboard },
  { href: "/regioes", label: "Regiões (CEPs)", icon: Map },
  { href: "/campanhas", label: "Campanhas", icon: Megaphone },
  { href: "/analise", label: "Análise e rodízio", icon: ChartLine },
  { href: "/auditoria", label: "Saúde do tráfego", icon: ShieldCheck },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
];

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links = (
    <ul className="space-y-0.5">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${active ? "bg-brand text-brand-ink font-medium" : "text-ink hover:bg-surface-2"}`}
            >
              <Icon size={17} aria-hidden />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
  return (
    <>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-surface px-4 py-3 md:hidden">
        <Brand />
        <button aria-label={open ? "Fechar menu" : "Abrir menu"} onClick={() => setOpen(!open)} className="rounded-lg p-2 hover:bg-surface-2">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>
      {open && <nav className="fixed inset-x-0 top-[57px] z-20 border-b border-line bg-surface p-3 shadow-lg md:hidden">{links}</nav>}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r border-line bg-surface p-4 md:flex">
        <Brand />
        <nav>{links}</nav>
      </aside>
    </>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold">
      <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-ink"><Sprout size={18} /></span>
      Semeador
    </Link>
  );
}
