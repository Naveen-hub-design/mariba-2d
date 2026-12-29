// Marimba Archimedes — Core Game Engine & Fixed-Timestep Loop (Phase 4)

import { GAME_CONFIG } from "./config.js";

export const GAME_STATES = Object.freeze({
  MENU: "menu",
  LEVEL_SELECT: "levelSelect",
  PLAYING: "playing",
  PAUSED: "paused",
  VICTORY: "victory",
  FAILED: "failed",
});

const VALID_TRANSITIONS = Object.freeze({
  [GAME_STATES.MENU]: new Set([GAME_STATES.LEVEL_SELECT, GAME_STATES.PLAYING]),
  [GAME_STATES.LEVEL_SELECT]: new Set([GAME_STATES.MENU, GAME_STATES.PLAYING]),
  [GAME_STATES.PLAYING]: new Set([
    GAME_STATES.PAUSED,
    GAME_STATES.VICTORY,
    GAME_STATES.FAILED,
    GAME_STATES.PLAYING,
    GAME_STATES.LEVEL_SELECT,
    GAME_STATES.MENU,
  ]),
  [GAME_STATES.PAUSED]: new Set([
    GAME_STATES.PLAYING,
    GAME_STATES.LEVEL_SELECT,
    GAME_STATES.MENU,
  ]),
  [GAME_STATES.VICTORY]: new Set([
    GAME_STATES.PLAYING,
    GAME_STATES.LEVEL_SELECT,
    GAME_STATES.MENU,
  ]),
  [GAME_STATES.FAILED]: new Set([
    GAME_STATES.PLAYING,
    GAME_STATES.LEVEL_SELECT,
    GAME_STATES.MENU,
  ]),
});

export class GameEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    if (!this.ctx) {
      throw new Error("Could not acquire Canvas 2D context.");
    }

    this.width = GAME_CONFIG.VIRTUAL_WIDTH;
    this.height = GAME_CONFIG.VIRTUAL_HEIGHT;
    this.dpr = 1;

    this.onUpdate = typeof callbacks.onUpdate === "function" ? callbacks.onUpdate : () => {};
    this.onRender = typeof callbacks.onRender === "function" ? callbacks.onRender : () => {};
    this.onStateChange =
      typeof callbacks.onStateChange === "function" ? callbacks.onStateChange : () => {};

    this.state = GAME_STATES.MENU;
    this.running = false;
    this.rafId = null;
    this.lastTimestamp = 0;
    this.accumulator = 0;
    this.elapsedTime = 0;
    this.fps = 60;
    this._fpsFrames = 0;
    this._fpsTimer = 0;

    this._boundLoop = (ts) => this._loop(ts);
    this._boundResize = () => this.resize();
    this._boundVisibility = () => {
      if (document.hidden) {
        this.lastTimestamp = 0;
        this.accumulator = 0;
      }
    };

    window.addEventListener("resize", this._boundResize);
    document.addEventListener("visibilitychange", this._boundVisibility);
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(1, rect.width || this.width);
    const cssHeight = Math.max(1, rect.height || this.height);
    const rawDpr = window.devicePixelRatio || 1;
    this.dpr = Math.min(2, Math.max(1, rawDpr));

    const targetW = Math.round(cssWidth * this.dpr);
    const targetH = Math.round(cssHeight * this.dpr);

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    this.scaleX = targetW / this.width;
    this.scaleY = targetH / this.height;
  }

  clientToVirtual(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const normX = (clientX - rect.left) / Math.max(1, rect.width);
    const normY = (clientY - rect.top) / Math.max(1, rect.height);
    return {
      x: normX * this.width,
      y: normY * this.height,
    };
  }

  getState() {
    return this.state;
  }

  setState(nextState, meta = null) {
    if (!Object.values(GAME_STATES).includes(nextState)) {
      console.warn(`Unknown game state: ${nextState}`);
      return false;
    }

    const allowed = VALID_TRANSITIONS[this.state];
    if (!allowed || !allowed.has(nextState)) {
      console.warn(`Invalid state transition: ${this.state} -> ${nextState}`);
      return false;
    }

    const prevState = this.state;
    this.state = nextState;
    this.onStateChange(nextState, prevState, meta);
    return true;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = 0;
    this.accumulator = 0;
    this.rafId = window.requestAnimationFrame(this._boundLoop);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  destroy() {
    this.stop();
    window.removeEventListener("resize", this._boundResize);
    document.removeEventListener("visibilitychange", this._boundVisibility);
  }

  _loop(timestamp) {
    if (!this.running) return;

    if (this.lastTimestamp === 0) {
      this.lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(GAME_CONFIG.MAX_DT, Math.max(0, rawDt));

    this._fpsFrames += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
    }

    this.accumulator += dt;
    const fixedDt = GAME_CONFIG.FIXED_DT;

    while (this.accumulator >= fixedDt) {
      this.elapsedTime += fixedDt;
      this.onUpdate(fixedDt, this.state, this.elapsedTime);
      this.accumulator -= fixedDt;
    }

    this.ctx.save();
    this.ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
    this.onRender(this.ctx, {
      width: this.width,
      height: this.height,
      state: this.state,
      elapsedTime: this.elapsedTime,
      fps: this.fps,
      dpr: this.dpr,
    });
    this.ctx.restore();

    this.rafId = window.requestAnimationFrame(this._boundLoop);
  }
}
