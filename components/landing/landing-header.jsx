"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import LandingLogo from "./landing-logo";

const linkClass =
  "inline-flex min-h-11 items-center font-medium underline-offset-8 hover:underline";

// Cabeçalho da página inicial. No celular os links ficam num menu que abre
// embaixo da logo.
export default function LandingHeader({ links }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="mx-auto max-w-7xl px-5 py-4 md:px-8">
      <div className="flex items-center justify-between gap-8">
        <LandingLogo />

        <div className="hidden items-center gap-7 lg:flex">
          <nav aria-label="Principal" className="flex items-center gap-7">
            {links.map((link) => (
              <a key={link.href} href={link.href} className={linkClass}>
                {link.label}
              </a>
            ))}
          </nav>
          <Link href="/sign-in" className={linkClass}>
            Entrar
          </Link>
          <Link
            href="/sign-up"
            className="bg-ink-900 hover:bg-ink-600 inline-flex min-h-11 items-center rounded-[10px] px-5 font-semibold text-white transition-colors"
          >
            Cadastre-se
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="menu-celular"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          className="-mr-2.5 flex size-11 items-center justify-center lg:hidden"
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      <div
        id="menu-celular"
        className={open ? "flex flex-col pt-4 lg:hidden" : "hidden"}
      >
        <nav aria-label="Principal" className="flex flex-col">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={close}
              className={linkClass}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <Link href="/sign-in" className={linkClass}>
          Entrar
        </Link>
        <Link
          href="/sign-up"
          className="bg-ink-900 mt-2 inline-flex min-h-13 items-center justify-center rounded-[10px] px-5 font-semibold text-white"
        >
          Cadastre-se
        </Link>
      </div>
    </header>
  );
}
