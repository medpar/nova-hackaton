// Keyboard and mouse for the playable house. Keys typed into a text field never move the player.
// Clicking the picture locks the pointer so the mouse turns the camera; dragging works too.

const GAME_KEYS = new Set(["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"]);

function typing(e: Event) {
  const el = e.target as HTMLElement | null;
  return Boolean(el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable));
}

export class Input {
  private keys = new Set<string>();
  private hit = new Set<string>();
  private dx = 0;
  private dy = 0;
  private wheel = 0;
  private dragging = false;
  /** False while a dialog has the keyboard. */
  enabled = true;
  private off: (() => void)[] = [];

  attach(el: HTMLElement) {
    const on = <K extends keyof WindowEventMap>(target: Window | HTMLElement, type: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      target.addEventListener(type, fn as EventListener, opts);
      this.off.push(() => target.removeEventListener(type, fn as EventListener, opts));
    };
    on(window, "keydown", (e) => {
      if (typing(e) || e.metaKey || e.ctrlKey) return;
      if (!this.enabled) return;
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) this.hit.add(e.code);
      this.keys.add(e.code);
    });
    on(window, "keyup", (e) => {
      this.keys.delete(e.code);
    });
    on(window, "blur", () => this.keys.clear());
    on(el, "mousedown", (e) => {
      if (!this.enabled) return;
      this.dragging = true;
      if (e.button === 0 && document.pointerLockElement !== el) el.requestPointerLock?.()?.catch?.(() => {});
    });
    on(window, "mouseup", () => (this.dragging = false));
    on(window, "mousemove", (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === el || this.dragging) {
        this.dx += e.movementX;
        this.dy += e.movementY;
      }
    });
    on(
      el,
      "wheel",
      (e) => {
        e.preventDefault();
        if (this.enabled) this.wheel += e.deltaY;
      },
      { passive: false },
    );
    // touch: drag to look
    let last: { x: number; y: number } | null = null;
    on(el, "touchstart", (e) => {
      const t = e.touches[0];
      last = t ? { x: t.clientX, y: t.clientY } : null;
    });
    on(el, "touchmove", (e) => {
      const t = e.touches[0];
      if (!t || !last || !this.enabled) return;
      this.dx += (t.clientX - last.x) * 2;
      this.dy += (t.clientY - last.y) * 2;
      last = { x: t.clientX, y: t.clientY };
    });
  }

  detach() {
    for (const f of this.off) f();
    this.off = [];
  }

  /** Is a key held down now. */
  down(code: string) {
    return this.enabled && this.keys.has(code);
  }

  /** Holds or lets go of a key from an on-screen control. */
  set(code: string, held: boolean) {
    if (held) {
      if (!this.keys.has(code)) this.hit.add(code);
      this.keys.add(code);
    } else this.keys.delete(code);
  }

  /** Taps a key once from an on-screen control. */
  tap(code: string) {
    this.hit.add(code);
  }

  /** What happened since the last frame: mouse travel, wheel, and keys newly pressed. */
  take() {
    const out = { dx: this.dx, dy: this.dy, wheel: this.wheel, pressed: this.enabled ? new Set(this.hit) : new Set<string>() };
    this.dx = this.dy = this.wheel = 0;
    this.hit.clear();
    return out;
  }

  /** Off while a dialog has the keyboard. */
  setEnabled(on: boolean) {
    this.enabled = on;
  }

  release() {
    this.keys.clear();
    this.hit.clear();
    if (document.pointerLockElement) document.exitPointerLock();
  }
}
