// Marimba Archimedes — UI Screen & HUD Manager (Phase 6)

import { GAME_CONFIG } from "./config.js";
import { GAME_STATES } from "./engine.js";

const DEFAULT_LEVEL_META = [
  { id: 1, name: "First Resonance" },
  { id: 2, name: "Brass Counterpoint" },
  { id: 3, name: "Twin Arches" },
  { id: 4, name: "Harmonic Vault" },
  { id: 5, name: "Grand Amphitheater" },
];

export class UIManager {
  constructor(handlers = {}) {
    this.handlers = handlers;

    this.screens = {
      [GAME_STATES.MENU]: document.getElementById("screen-menu"),
      [GAME_STATES.LEVEL_SELECT]: document.getElementById("screen-levels"),
      [GAME_STATES.PAUSED]: document.getElementById("screen-pause"),
      [GAME_STATES.VICTORY]: document.getElementById("screen-victory"),
      [GAME_STATES.FAILED]: document.getElementById("screen-failed"),
    };

    this.hud = document.getElementById("hud");
    this.hudLevel = document.getElementById("hud-level");
    this.hudDelivered = document.getElementById("hud-delivered");
    this.hudIntegrity = document.getElementById("hud-integrity");
    this.hudStageName = document.getElementById("hud-stage-name");
    this.hudBeatDot = document.getElementById("hud-beat-dot");
    this.btnMute = document.getElementById("btn-hud-mute");
    this.btnNextLevel = document.getElementById("btn-next-level");
    this.victoryTitle = document.getElementById("victory-title");
    this.victorySub = document.getElementById("victory-sub");
    this.failedSub = document.getElementById("failed-sub");
    this.levelGrid = document.getElementById("level-grid");

    this._lastHud = {
      levelId: -1,
      stageName: "",
      delivered: -1,
      target: -1,
      integrity: -1,
      maxIntegrity: -1,
      isBeat: null,
    };

    this._bindButtons();
    this.renderLevelSelect(DEFAULT_LEVEL_META, GAME_CONFIG.TOTAL_LEVELS, []);
  }

  _bind(id, fn) {
    const el = document.getElementById(id);
    if (el && typeof fn === "function") {
      el.addEventListener("click", fn);
    }
  }

  _bindButtons() {
    this._bind("btn-play", () => this.handlers.onPlay?.());
    this._bind("btn-levels", () => this.handlers.onOpenLevels?.());
    this._bind("btn-levels-back", () => this.handlers.onOpenMenu?.());

    this._bind("btn-hud-mute", () => this.handlers.onToggleMute?.());
    this._bind("btn-hud-restart", () => this.handlers.onRestart?.());
    this._bind("btn-hud-pause", () => this.handlers.onTogglePause?.());

    this._bind("btn-resume", () => this.handlers.onTogglePause?.());
    this._bind("btn-pause-restart", () => this.handlers.onRestart?.());
    this._bind("btn-pause-levels", () => this.handlers.onOpenLevels?.());
    this._bind("btn-pause-menu", () => this.handlers.onOpenMenu?.());

    this._bind("btn-next-level", () => this.handlers.onNextLevel?.());
    this._bind("btn-victory-replay", () => this.handlers.onRestart?.());
    this._bind("btn-victory-levels", () => this.handlers.onOpenLevels?.());

    this._bind("btn-retry", () => this.handlers.onRestart?.());
    this._bind("btn-failed-levels", () => this.handlers.onOpenLevels?.());
    this._bind("btn-failed-menu", () => this.handlers.onOpenMenu?.());
  }

  setState(state, meta = null) {
    Object.values(this.screens).forEach((el) => {
      if (el) el.classList.remove("is-active");
    });

    if (this.screens[state]) {
      this.screens[state].classList.add("is-active");
    }

    const showHud =
      state === GAME_STATES.PLAYING ||
      state === GAME_STATES.PAUSED ||
      state === GAME_STATES.VICTORY ||
      state === GAME_STATES.FAILED;
    if (this.hud) {
      this.hud.classList.toggle("is-visible", showHud);
    }

    if (state === GAME_STATES.VICTORY && meta) {
      const isFinal = meta.levelId >= GAME_CONFIG.TOTAL_LEVELS;
      if (this.victoryTitle) {
        this.victoryTitle.textContent = isFinal
          ? "Amphitheater Mastered!"
          : `Stage ${meta.levelId} Cleared`;
      }
      if (this.victorySub) {
        this.victorySub.textContent = isFinal
          ? "All 5 cistern stages completed."
          : `Delivered ${meta.delivered}/${meta.target} water parcels.`;
      }
      if (this.btnNextLevel) {
        this.btnNextLevel.style.display = isFinal ? "none" : "inline-block";
      }
    }

    if (state === GAME_STATES.FAILED && meta && this.failedSub) {
      this.failedSub.textContent = meta.reason || "Resonance integrity depleted.";
    }
  }

  renderLevelSelect(levels = DEFAULT_LEVEL_META, unlockedUpTo = 1, clearedIds = []) {
    if (!this.levelGrid) return;
    this.levelGrid.innerHTML = "";
    const clearedSet = new Set(clearedIds);
    const fiveLevels = levels.slice(0, GAME_CONFIG.TOTAL_LEVELS);

    for (let i = 0; i < fiveLevels.length; i += 1) {
      const lvl = fiveLevels[i];
      const unlocked = lvl.id <= unlockedUpTo;
      const cleared = clearedSet.has(lvl.id);

      const card = document.createElement("button");
      card.type = "button";
      card.className = `level-card${cleared ? " is-cleared" : ""}`;
      card.disabled = !unlocked;
      card.setAttribute("role", "listitem");

      const num = document.createElement("span");
      num.className = "level-num";
      num.textContent = String(lvl.id);

      const name = document.createElement("span");
      name.className = "level-name";
      name.textContent = lvl.name;

      const status = document.createElement("span");
      status.className = "level-status";
      status.textContent = cleared ? "Cleared" : unlocked ? "Unlocked" : "Locked";

      card.append(num, name, status);
      card.addEventListener("click", () => {
        if (unlocked) {
          this.handlers.onSelectLevel?.(lvl.id);
        }
      });

      this.levelGrid.appendChild(card);
    }
  }

  updateHud({ levelId, stageName, delivered, target, integrity, maxIntegrity, isBeat }) {
    if (this.hudLevel && this._lastHud.levelId !== levelId) {
      this.hudLevel.textContent = `${levelId} / ${GAME_CONFIG.TOTAL_LEVELS}`;
      this._lastHud.levelId = levelId;
    }
    if (this.hudStageName && stageName && this._lastHud.stageName !== stageName) {
      this.hudStageName.textContent = stageName;
      this._lastHud.stageName = stageName;
    }
    if (
      this.hudDelivered &&
      (this._lastHud.delivered !== delivered || this._lastHud.target !== target)
    ) {
      this.hudDelivered.textContent = `${delivered} / ${target}`;
      this._lastHud.delivered = delivered;
      this._lastHud.target = target;
    }
    if (
      this.hudIntegrity &&
      typeof maxIntegrity === "number" &&
      (this._lastHud.integrity !== integrity || this._lastHud.maxIntegrity !== maxIntegrity)
    ) {
      this.hudIntegrity.innerHTML = "";
      for (let i = 0; i < maxIntegrity; i += 1) {
        const dot = document.createElement("span");
        dot.className = `integrity-ring${i >= integrity ? " is-lost" : ""}`;
        this.hudIntegrity.appendChild(dot);
      }
      this._lastHud.integrity = integrity;
      this._lastHud.maxIntegrity = maxIntegrity;
    }
    const beatBool = Boolean(isBeat);
    if (this.hudBeatDot && this._lastHud.isBeat !== beatBool) {
      this.hudBeatDot.classList.toggle("is-pulse", beatBool);
      this._lastHud.isBeat = beatBool;
    }
  }

  setMuted(muted) {
    if (!this.btnMute) return;
    this.btnMute.textContent = muted ? "Muted" : "Sound";
    this.btnMute.classList.toggle("is-muted", muted);
  }
}
