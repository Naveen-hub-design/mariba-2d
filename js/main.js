// Marimba Archimedes — Main Entry Point (Phase 14: Level 1 Playable)

import { GAME_CONFIG } from "./config.js";
import { GameEngine, GAME_STATES } from "./engine.js";
import { AmphitheaterRenderer } from "./renderer.js";
import { UIManager } from "./ui.js";
import { InputManager } from "./input.js";
import { AudioEngine } from "./audio.js";
import { GameController } from "./game.js";
import { LEVELS } from "./levels.js";

function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    console.error("Game canvas #game-canvas not found.");
    return;
  }

  const renderer = new AmphitheaterRenderer();
  const audio = new AudioEngine();
  let engine = null;
  let input = null;
  let ui = null;
  let game = null;

  ui = new UIManager({
    onPlay: () => {
      audio.unlock();
      game.loadLevelByIndex(game.getContinueLevelIndex());
    },
    onOpenLevels: () => {
      audio.unlock();
      engine.setState(GAME_STATES.LEVEL_SELECT);
    },
    onOpenMenu: () => engine.setState(GAME_STATES.MENU),
    onSelectLevel: (id) => {
      audio.unlock();
      game.loadLevelById(id);
    },
    onTogglePause: () => {
      const s = engine.getState();
      if (s === GAME_STATES.PLAYING) engine.setState(GAME_STATES.PAUSED);
      else if (s === GAME_STATES.PAUSED) engine.setState(GAME_STATES.PLAYING);
    },
    onRestart: () => {
      audio.unlock();
      game.restartCurrentLevel();
    },
    onNextLevel: () => {
      audio.unlock();
      game.nextLevel();
    },
    onToggleMute: () => {
      const next = !audio.isMuted();
      audio.setMuted(next);
      ui.setMuted(next);
    },
  });

  engine = new GameEngine(canvas, {
    onUpdate(dt, state) {
      if (game) {
        game.update(dt, state);
      }
    },
    onRender(ctx, info) {
      if (game) {
        game.render(ctx, info.elapsedTime, info);
      }
      ctx.fillStyle = "rgba(246, 238, 220, 0.45)";
      ctx.font = "11px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`${info.fps} FPS`, info.width - 14, info.height - 10);
    },
    onStateChange(nextState, _prevState, meta) {
      if (input) input.clear();
      ui.setState(nextState, meta);
    },
  });

  input = new InputManager(canvas, (x, y) => engine.clientToVirtual(x, y), {
    isPlaying: () => engine.getState() === GAME_STATES.PLAYING,
    onTogglePause: () => {
      const s = engine.getState();
      if (s === GAME_STATES.PLAYING) engine.setState(GAME_STATES.PAUSED);
      else if (s === GAME_STATES.PAUSED) engine.setState(GAME_STATES.PLAYING);
    },
    onToggleMute: () => {
      const next = !audio.isMuted();
      audio.setMuted(next);
      ui.setMuted(next);
    },
    onRestart: () => {
      const s = engine.getState();
      if (
        s === GAME_STATES.PLAYING ||
        s === GAME_STATES.FAILED ||
        s === GAME_STATES.PAUSED ||
        s === GAME_STATES.VICTORY
      ) {
        game.restartCurrentLevel();
      }
    },
    onCycleSelection: (step) => game.cycleSelection(step),
    onSelectIndex: (idx) => game.selectPumpByIndex(idx),
    onToggleCharge: () => game.toggleChargeSelected(),
    onPointerSelect: (x, y) => game.selectAt(x, y),
    onPointerRightClick: (x, y) => game.toggleChargeAt(x, y),
  });

  game = new GameController({
    engine,
    renderer,
    ui,
    audio,
    input,
    levels: LEVELS,
  });

  ui.setState(GAME_STATES.MENU);
  engine.start();

  window.addEventListener(
    "beforeunload",
    () => {
      input.destroy();
      engine.destroy();
    },
    { once: true }
  );

  console.info(`${GAME_CONFIG.TITLE} ready — Phase 14 (Level 1 playable).`);
}

window.addEventListener("DOMContentLoaded", bootstrap, { once: true });
