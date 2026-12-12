import Link from "next/link";
import type { Lang } from "@/lib/types";
import { LangSwitch } from "./lang-switch";
import { buttonClass } from "./style";
import { Wordmark } from "./ui";

type Props = { links: { label: string; target: string }[]; cta: string; lang: Lang; languageLabel?: string };

export function SiteNav({ links, cta, lang, languageLabel }: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-white/80 backdrop-blur-md [@supports(animation-timeline:scroll())]:animate-[nav-line_linear_both] [@supports(animation-timeline:scroll())]:[animation-range:0_80px] [@supports(animation-timeline:scroll())]:[animation-timeline:scroll()]">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6">
        <Link href="/" className="text-lg" aria-label="Orbit">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-dim md:flex" aria-label="Sections">
          {links.map((l) => (
            <a key={l.target} href={`#${l.target}`} className="transition-colors duration-150 hover:text-ink">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <LangSwitch lang={lang} label={languageLabel} />
          <Link href="/interview" className={buttonClass("primary", "sm")}>
            {cta}
          </Link>
        </div>
      </div>
    </header>
  );
}
