"use client";

// EN / ES. The choice is kept in a cookie so server-rendered pages follow it.
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LANG_COOKIE, LANGS, type Lang } from "@/lib/types";
import { cx } from "./style";

export function LangSwitch({ lang, label = "Language", className }: { lang: Lang; label?: string; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const choose = (next: Lang) => {
    if (next === lang) return;
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    start(() => router.refresh());
  };
  return (
    <div role="group" aria-label={label} className={cx("flex items-center gap-0.5 text-[13px] font-medium", pending && "opacity-60", className)}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === lang}
          onClick={() => choose(l)}
          className={cx("rounded-md px-1.5 py-1 uppercase transition-colors duration-150", l === lang ? "text-ink" : "text-faint hover:text-dim")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
