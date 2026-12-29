// Marimba Archimedes — Entry Point (Phase 5 Amphitheater Renderer Active)

import { GAME_CONFIG } from "./config.js";
import { GameEngine, GAME_STATES } from "./engine.js";
import { AmphitheaterRenderer } from "./renderer.js";

function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    console.error("Game canvas #game-canvas not found.");
    return;
  }

  const renderer = new AmphitheaterRenderer();
  let engine = null;

  try {
    engine = new GameEngine(canvas, {
      onUpdate(_dt, _state, _elapsed) {
        // Gameplay updates wired in Phases 8–13
      },
      onRender(ctx, info) {
        const { width, height, elapsedTime, state, fps, dpr } = info;
        const beatPulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3.1);

        renderer.renderFrame(ctx, elapsedTime, {
          beatPulse,
        });

        ctx.fillStyle = "rgba(246, 238, 220, 0.72)";
        ctx.font = "13px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`State: ${state}  |  ${fps} FPS  |  DPR ${dpr.toFixed(1)}`, width - 20, height - 14);
      },
      onStateChange(nextState, prevState) {
        console.info(`State changed: ${prevState} -> ${nextState}`);
      },
    });
  } catch (err) {
    console.error("Failed to initialize GameEngine:", err);
    return;
  }

  engine.start();

  window.__MARIMBA_ENGINE__ = {
    getState: () => engine.getState(),
    setState: (s) => engine.setState(s),
    states: GAME_STATES,
  };

  const bannerSub = document.querySelector(".boot-banner p");
  if (bannerSub) {
    bannerSub.textContent = "Amphitheater Graphics & Renderer active — Phase 5";
  }

  window.addEventListener(
    "beforeunload",
    () => {
      engine.destroy();
    },
    { once: true }
  );

  console.info(`${GAME_CONFIG.TITLE} amphitheater renderer initialized.`);
}

window.addEventListener("DOMContentLoaded", bootstrap, { once: true });
