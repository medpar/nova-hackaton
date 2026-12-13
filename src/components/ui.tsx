"use client";

// Small set of primitives shared by the landing page, the call and the admin.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { buttonClass, cx, initials, tint, type ButtonSize, type ButtonVariant } from "./style";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  busy?: boolean;
};

export function Button({ variant = "primary", size = "md", busy, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button {...rest} disabled={disabled || busy} className={cx(buttonClass(variant, size), className)}>
      {busy && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cx("inline-block size-3.5 rounded-full border-2 border-current border-r-transparent animate-spin keep-spinning", className)}
    />
  );
}

/** Round icon button with a tooltip, as in a call's control bar. */
export function IconButton({
  label,
  active,
  tone = "plain",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean; tone?: "plain" | "danger" | "off" }) {
  return (
    <button
      {...rest}
      aria-label={label}
      aria-pressed={active}
      className={cx(
        "group relative grid size-12 place-items-center rounded-full",
        "transition-[background-color,color,transform,box-shadow] duration-150 ease-out active:scale-[0.94]",
        tone === "danger" && "w-16 bg-danger text-white hover:bg-danger/85",
        tone === "off" && "bg-danger-wash text-danger hover:bg-danger/15",
        tone === "plain" && (active ? "bg-ink text-white hover:bg-black/80" : "bg-white text-ink border border-line hover:bg-fog"),
        className,
      )}
    >
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[13px] font-medium text-white opacity-0 transition-[opacity,transform] delay-0 duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-hover:delay-300 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
      >
        {label}
      </span>
    </button>
  );
}

const FIELD =
  "w-full rounded-xl border border-line-strong bg-white px-3.5 text-sm text-ink placeholder:text-faint " +
  "transition-[border-color,box-shadow] duration-150 hover:border-black/25 focus:border-black/30 focus:outline-none focus:ring-4 focus:ring-black/[0.04]";

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cx(FIELD, "h-10", className)} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cx(FIELD, "py-2.5 leading-relaxed", className)} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={cx(FIELD, "h-10 appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-9", className)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b6b70' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>
      {children}
    </select>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[13px] leading-snug text-dim">{hint}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200",
        checked ? "bg-ink" : "bg-black/15",
      )}
    >
      <span
        className={cx(
          "absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
          checked && "translate-x-4",
        )}
      />
    </button>
  );
}

/** Connected segmented control for choosing between modes. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  size?: "sm" | "md";
}) {
  return (
    <div role="radiogroup" className="inline-flex rounded-full bg-fog p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "rounded-full font-medium transition-[background-color,color,box-shadow] duration-150",
            size === "sm" ? "h-7 px-3 text-[13px]" : "h-8 px-4 text-sm",
            value === o.value ? "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.1)]" : "text-dim hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cx(
        "m-auto w-[calc(100%-2rem)] rounded-3xl bg-white p-0 text-ink shadow-pop backdrop:bg-black/30",
        wide ? "max-w-3xl" : "max-w-md",
      )}
    >
      <div className="p-7">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </dialog>
  );
}

// ---- toasts ----
type Toast = { id: number; text: string; tone: "ok" | "error" };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 6000 : 2600);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cx(
              "animate-rise rounded-full px-4 py-2.5 text-sm font-medium shadow-pop",
              t.tone === "error" ? "bg-danger text-white" : "bg-ink text-white",
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <svg viewBox="0 0 24 24" className="size-[1.15em]" aria-hidden>
        <circle cx="12" cy="12" r="9.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="3.5" fill="var(--color-nova)" />
        <circle cx="19.2" cy="6.2" r="2.1" fill="currentColor" />
      </svg>
      Orbit
    </span>
  );
}

export function Avatar({ id, name, size = 36, ring }: { id: string; name: string; size?: number; ring?: boolean }) {
  const t = tint(id);
  return (
    <span
      className={cx("inline-grid shrink-0 place-items-center rounded-full font-semibold", ring && "ring-2 ring-white")}
      style={{ width: size, height: size, background: t.bg, color: t.fg, fontSize: Math.max(11, size * 0.36) }}
    >
      {initials(name)}
    </span>
  );
}

export { buttonClass, cx, initials, tint };
