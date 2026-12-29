// Marimba Archimedes — Entry Point (Phase 6 UI & Screens Wired)

import { GAME_CONFIG } from "./config.js";
import { GameEngine, GAME_STATES } from "./engine.js";
import { AmphitheaterRenderer } from "./renderer.js";
import { UIManager } from "./ui.js";

function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    console.error("Game canvas #game-canvas not found.");
    return;
  }

  const renderer = new AmphitheaterRenderer();
  let engine = null;
  let currentLevel = 1;
  let muted = false;

  const ui = new UIManager({
    onPlay: () => {
      currentLevel = 1;
      engine.setState(GAME_STATES.PLAYING);
      ui.updateHud({
        levelId: currentLevel,
        stageName: "First Resonance",
        delivered: 0,
        target: 6,
        integrity: 3,
        maxIntegrity: 3,
        isBeat: false,
      });
    },
    onOpenLevels: () => engine.setState(GAME_STATES.LEVEL_SELECT),
    onOpenMenu: () => engine.setState(GAME_STATES.MENU),
    onSelectLevel: (id) => {
      currentLevel = id;
      engine.setState(GAME_STATES.PLAYING);
      ui.updateHud({
        levelId: currentLevel,
        stageName: `Stage ${id}`,
        delivered: 0,
        target: 6 + (id - 1) * 2,
        integrity: 3,
        maxIntegrity: 3,
        isBeat: false,
      });
    },
    onTogglePause: () => {
      const s = engine.getState();
      if (s === GAME_STATES.PLAYING) engine.setState(GAME_STATES.PAUSED);
      else if (s === GAME_STATES.PAUSED) engine.setState(GAME_STATES.PLAYING);
    },
    onRestart: () => {
      engine.setState(GAME_STATES.PLAYING);
    },
    onNextLevel: () => {
      currentLevel = Math.min(GAME_CONFIG.TOTAL_LEVELS, currentLevel + 1);
      engine.setState(GAME_STATES.PLAYING);
    },
    onToggleMute: () => {
      muted = !muted;
      ui.setMuted(muted);
    },
  });

  try {
    engine = new GameEngine(canvas, {
      onUpdate(_dt, _state, _elapsed) {
        // Gameplay updates arrive in Phases 8–13
      },
      onRender(ctx, info) {
        const { width, height, elapsedTime, state, fps, dpr } = info;
        const beatPulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3.1);

        renderer.renderFrame(ctx, elapsedTime, {
          beatPulse,
        });

        ctx.fillStyle = "rgba(246, 238, 220, 0.55)";
        ctx.font = "12px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`State: ${state}  |  ${fps} FPS  |  DPR ${dpr.toFixed(1)}`, width - 18, height - 12);
      },
      onStateChange(nextState, _prevState, meta) {
        ui.setState(nextState, meta);
      },
    });
  } catch (err) {
    console.error("Failed to initialize GameEngine:", err);
    return;
  }

  ui.setState(GAME_STATES.MENU);
  engine.start();

  window.__MARIMBA_ENGINE__ = {
    getState: () => engine.getState(),
    setState: (s, meta) => engine.setState(s, meta),
    states: GAME_STATES,
  };

  window.addEventListener(
    "beforeunload",
    () => {
      engine.destroy();
    },
    { once: true }
  );

  console.info(`${GAME_CONFIG.TITLE} UI & Menu active (Phase 6).`);
}

window.addEventListener("DOMContentLoaded", bootstrap, { once: true });
