// Marimba Archimedes — Unified Keyboard & Mouse Input Manager (Phase 7)

const FORWARD_KEYS = new Set(["KeyD", "ArrowRight", "KeyW", "ArrowUp"]);
const REVERSE_KEYS = new Set(["KeyA", "ArrowLeft", "KeyS", "ArrowDown"]);
const BLOCK_SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"]);

export class InputManager {
  constructor(canvas, toVirtual, handlers = {}) {
    this.canvas = canvas;
    this.toVirtual = typeof toVirtual === "function" ? toVirtual : (x, y) => ({ x, y });
    this.handlers = handlers;

    this.heldKeys = new Set();
    this.pointer = {
      x: 0,
      y: 0,
      down: false,
      button: 0,
      lastY: 0,
      dragDeltaY: 0,
    };
    this.wheelDelta = 0;

    this._boundKeyDown = (e) => this._onKeyDown(e);
    this._boundKeyUp = (e) => this._onKeyUp(e);
    this._boundBlur = () => this.clear();
    this._boundPointerDown = (e) => this._onPointerDown(e);
    this._boundPointerMove = (e) => this._onPointerMove(e);
    this._boundPointerUp = (e) => this._onPointerUp(e);
    this._boundWheel = (e) => this._onWheel(e);
    this._boundContextMenu = (e) => e.preventDefault();

    this._attach();
  }

  _attach() {
    window.addEventListener("keydown", this._boundKeyDown);
    window.addEventListener("keyup", this._boundKeyUp);
    window.addEventListener("blur", this._boundBlur);

    this.canvas.addEventListener("pointerdown", this._boundPointerDown);
    window.addEventListener("pointermove", this._boundPointerMove);
    window.addEventListener("pointerup", this._boundPointerUp);
    this.canvas.addEventListener("wheel", this._boundWheel, { passive: false });
    this.canvas.addEventListener("contextmenu", this._boundContextMenu);
  }

  destroy() {
    window.removeEventListener("keydown", this._boundKeyDown);
    window.removeEventListener("keyup", this._boundKeyUp);
    window.removeEventListener("blur", this._boundBlur);

    this.canvas.removeEventListener("pointerdown", this._boundPointerDown);
    window.removeEventListener("pointermove", this._boundPointerMove);
    window.removeEventListener("pointerup", this._boundPointerUp);
    this.canvas.removeEventListener("wheel", this._boundWheel);
    this.canvas.removeEventListener("contextmenu", this._boundContextMenu);
    this.clear();
  }

  clear() {
    this.heldKeys.clear();
    this.pointer.down = false;
    this.pointer.dragDeltaY = 0;
    this.wheelDelta = 0;
  }

  getRotateInput() {
    let dir = 0;
    for (const code of FORWARD_KEYS) {
      if (this.heldKeys.has(code)) {
        dir += 1;
        break;
      }
    }
    for (const code of REVERSE_KEYS) {
      if (this.heldKeys.has(code)) {
        dir -= 1;
        break;
      }
    }

    // Consume accumulated drag/wheel impulses smoothly per tick
    const dragImpulse = this.pointer.down ? -this.pointer.dragDeltaY * 0.045 : 0;
    const wheelImpulse = this.wheelDelta;
    this.pointer.dragDeltaY = 0;
    this.wheelDelta = 0;

    return {
      direction: Math.max(-1, Math.min(1, dir)),
      dragImpulse,
      wheelImpulse,
      pointerHolding: this.pointer.down && this.pointer.button === 0,
      pointerX: this.pointer.x,
      pointerY: this.pointer.y,
    };
  }

  _onKeyDown(e) {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;

    const isPlaying = this.handlers.isPlaying ? this.handlers.isPlaying() : true;
    if (isPlaying && BLOCK_SCROLL_KEYS.has(e.code)) {
      e.preventDefault();
    }

    const isRepeat = e.repeat;
    this.heldKeys.add(e.code);

    if (isRepeat) return;

    if (e.code === "KeyP" || e.code === "Escape") {
      this.handlers.onTogglePause?.();
      return;
    }
    if (e.code === "KeyM") {
      this.handlers.onToggleMute?.();
      return;
    }
    if (e.code === "KeyR") {
      this.handlers.onRestart?.();
      return;
    }
    if (e.code === "Tab" && isPlaying) {
      this.handlers.onCycleSelection?.(e.shiftKey ? -1 : 1);
      return;
    }
    if ((e.code === "Space" || e.code === "KeyE") && isPlaying) {
      this.handlers.onToggleCharge?.();
      return;
    }
    if (isPlaying && e.code.startsWith("Digit")) {
      const num = parseInt(e.code.replace("Digit", ""), 10);
      if (num >= 1 && num <= 5) {
        this.handlers.onSelectIndex?.(num - 1);
      }
    }
  }

  _onKeyUp(e) {
    this.heldKeys.delete(e.code);
  }

  _onPointerDown(e) {
    const pos = this.toVirtual(e.clientX, e.clientY);
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
    this.pointer.down = true;
    this.pointer.button = e.button;
    this.pointer.lastY = pos.y;
    this.pointer.dragDeltaY = 0;

    if (e.button === 2) {
      this.handlers.onPointerRightClick?.(pos.x, pos.y);
    } else if (e.button === 0) {
      this.handlers.onPointerSelect?.(pos.x, pos.y);
    }
  }

  _onPointerMove(e) {
    const pos = this.toVirtual(e.clientX, e.clientY);
    if (this.pointer.down) {
      this.pointer.dragDeltaY += pos.y - this.pointer.lastY;
    }
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
    this.pointer.lastY = pos.y;
  }

  _onPointerUp() {
    this.pointer.down = false;
    this.pointer.dragDeltaY = 0;
  }

  _onWheel(e) {
    const isPlaying = this.handlers.isPlaying ? this.handlers.isPlaying() : false;
    if (!isPlaying) return;
    e.preventDefault();
    this.wheelDelta += e.deltaY < 0 ? 1 : -1;
  }
}
