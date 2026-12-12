// Pure class and colour helpers, usable from server and client components alike.

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

const BTN_BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap select-none " +
  "transition-[background-color,color,border-color,transform,box-shadow,opacity] duration-150 ease-out " +
  "active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none";
const BTN_VARIANT = {
  primary: "bg-ink text-white hover:bg-black/80 shadow-[0_1px_0_rgb(255_255_255/0.18)_inset]",
  secondary: "bg-white text-ink border border-line-strong hover:bg-fog",
  ghost: "text-ink hover:bg-fog",
  danger: "bg-danger text-white hover:bg-danger/85",
};
const BTN_SIZE = { sm: "h-8 px-3.5 text-[13px]", md: "h-10 px-5 text-sm", lg: "h-12 px-7 text-base" };

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return cx(BTN_BASE, BTN_VARIANT[variant], BTN_SIZE[size]);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** Stable soft colour per member id, drawn from a small hand-picked set. */
const AVATAR_TINTS = ["#e7f7f5", "#eef0ff", "#fff1e6", "#f3ecff", "#e9f5e4", "#ffeaf0", "#e8f3ff", "#f6f1e3"];
const AVATAR_INKS = ["#087f77", "#3b46b8", "#a8560f", "#6b3fb5", "#3d7a2b", "#b4325e", "#1f66b3", "#7a6316"];
export function tint(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const i = h % AVATAR_TINTS.length;
  return { bg: AVATAR_TINTS[i], fg: AVATAR_INKS[i] };
}


/** Dataset company ids such as "(E093)" mean nothing to a reader: drop them for display. */
export function plain(text: string | undefined | null): string {
  return (text ?? "").replace(/\s*\(E\d{3}\)/g, "");
}
