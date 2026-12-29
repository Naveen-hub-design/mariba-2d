// Marimba Archimedes — Entry Point Stub (Phase 3 Foundation)

import { GAME_CONFIG, PALETTE } from "./config.js";

function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    console.error("Game canvas #game-canvas not found.");
    return;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    console.error("Could not initialize 2D canvas context.");
    return;
  }

  ctx.fillStyle = PALETTE.bgVault;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  console.info(
    `${GAME_CONFIG.TITLE} foundation loaded (${GAME_CONFIG.VIRTUAL_WIDTH}x${GAME_CONFIG.VIRTUAL_HEIGHT}, ${GAME_CONFIG.TOTAL_LEVELS} levels planned).`
  );
}

window.addEventListener("DOMContentLoaded", bootstrap, { once: true });
