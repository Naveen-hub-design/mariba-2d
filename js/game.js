// Marimba Archimedes — Unified Game Controller & Physics Integration (Phase 13)

import { GAME_CONFIG, PALETTE } from "./config.js";
import { GAME_STATES } from "./engine.js";
import { NodeNetwork } from "./entities/network.js";
import { WaterParcelManager } from "./entities/waterParcel.js";
import { RailCollisionRules } from "./entities/railRules.js";
import { DampenerSystem } from "./entities/dampener.js";

const MAX_PARTICLES = 120;

export class GameController {
  constructor({ engine, renderer, ui, audio, input, levels }) {
    this.engine = engine;
    this.renderer = renderer;
    this.ui = ui;
    this.audio = audio;
    this.input = input;
    this.levels = Array.isArray(levels) ? levels.slice(0, GAME_CONFIG.TOTAL_LEVELS) : [];

    this.currentLevelIndex = 0;
    this.currentLevel = null;

    this.network = null;
    this.parcels = new WaterParcelManager(14);
    this.railRules = new RailCollisionRules();
    this.dampeners = new DampenerSystem(84, []);

    this.integrity = 3;
    this.maxIntegrity = 3;
    this.targetDelivered = 6;
    this.lastBeat = false;
    this.beatPulse = 0;
    this.shake = 0;
    this.particles = [];
    this.statusBanner = "";
    this.statusTimer = 0;

    this.progress = this._loadProgress();
    this._syncLevelSelect();
  }

  _loadProgress() {
    try {
      const raw = window.localStorage.getItem(GAME_CONFIG.SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          return {
            unlockedUpTo: GAME_CONFIG.TOTAL_LEVELS,
            clearedIds: Array.isArray(parsed.clearedIds)
              ? parsed.clearedIds.filter((id) => id >= 1 && id <= GAME_CONFIG.TOTAL_LEVELS)
              : [],
          };
        }
      }
    } catch {
      // Safe fallback when storage is unavailable
    }
    return { unlockedUpTo: GAME_CONFIG.TOTAL_LEVELS, clearedIds: [] };
  }

  _saveProgress() {
    try {
      window.localStorage.setItem(GAME_CONFIG.SAVE_KEY, JSON.stringify(this.progress));
    } catch {
      // Ignore quota/security errors silently
    }
  }

  _syncLevelSelect() {
    if (!this.ui) return;
    this.ui.renderLevelSelect(
      this.levels,
      this.progress.unlockedUpTo,
      this.progress.clearedIds
    );
  }

  loadLevelById(levelId) {
    const idx = this.levels.findIndex((l) => l.id === levelId);
    if (idx === -1) return false;
    return this.loadLevelByIndex(idx);
  }

  loadLevelByIndex(index) {
    if (index < 0 || index >= this.levels.length) return false;
    this.currentLevelIndex = index;
    this.currentLevel = this.levels[index];

    this.network = new NodeNetwork(this.currentLevel);
    this.parcels.reset();
    this.railRules.reset();
    this.dampeners = new DampenerSystem(
      this.currentLevel.bpm || 96,
      this.currentLevel.dampeners || []
    );

    this.maxIntegrity = this.currentLevel.integrity ?? 3;
    this.integrity = this.maxIntegrity;
    this.targetDelivered = this.currentLevel.target ?? 6;
    this.lastBeat = false;
    this.beatPulse = 0;
    this.shake = 0;
    this.particles = [];
    this.statusBanner = this.currentLevel.hint || "";
    this.statusTimer = 4.0;

    if (this.input) this.input.clear();
    this.engine.setState(GAME_STATES.PLAYING);
    this._syncHud();
    return true;
  }

  restartCurrentLevel() {
    if (!this.currentLevel) {
      this.loadLevelByIndex(0);
      return;
    }
    this.network.reset();
    this.parcels.reset();
    this.railRules.reset();
    this.dampeners.reset();

    this.integrity = this.maxIntegrity;
    this.lastBeat = false;
    this.beatPulse = 0;
    this.shake = 0;
    this.particles = [];
    this.statusBanner = this.currentLevel.hint || "";
    this.statusTimer = 3.5;

    if (this.input) this.input.clear();
    this.engine.setState(GAME_STATES.PLAYING);
    this._syncHud();
  }

  getContinueLevelIndex() {
    const clearedSet = new Set(this.progress.clearedIds || []);
    const firstUnclearedIdx = this.levels.findIndex((l) => !clearedSet.has(l.id));
    return firstUnclearedIdx >= 0 ? firstUnclearedIdx : 0;
  }

  resetProgress() {
    this.progress = { unlockedUpTo: GAME_CONFIG.TOTAL_LEVELS, clearedIds: [] };
    this._saveProgress();
    this._syncLevelSelect();
  }

  nextLevel() {
    const nextIdx = Math.min(this.levels.length - 1, this.currentLevelIndex + 1);
    this.loadLevelByIndex(nextIdx);
  }

  selectAt(x, y) {
    if (!this.network || this.engine.getState() !== GAME_STATES.PLAYING) return;
    if (this.audio) this.audio.unlock();

    // Clicking directly on a toggleable node toggles its charge immediately
    const clickedNode = this.network.findNodeAt(x, y, 10);
    if (clickedNode && clickedNode.toggleable) {
      this.network.toggleNodeCharge(clickedNode);
      if (this.audio) this.audio.playChargeToggle(clickedNode.charged);
      this._spawnBurst(clickedNode.x, clickedNode.y, PALETTE.chargeGlow, 10);
      return;
    }

    const pumpIdx = this.network.findPumpIndexAt(x, y, 30);
    if (pumpIdx !== -1) {
      this.network.selectPumpIndex(pumpIdx);
      const pump = this.network.getSelectedPump();
      if (pump && this.audio) {
        this.audio.playMarimbaPitch(pump.pitch, 0.35);
      }
    }
  }

  toggleChargeAt(x, y) {
    if (!this.network || this.engine.getState() !== GAME_STATES.PLAYING) return;
    if (this.audio) this.audio.unlock();

    const node = this.network.findNodeAt(x, y, 16);
    if (node && node.toggleable) {
      this.network.toggleNodeCharge(node);
      if (this.audio) this.audio.playChargeToggle(node.charged);
      this._spawnBurst(node.x, node.y, PALETTE.chargeGlow, 10);
    }
  }

  toggleChargeSelected() {
    if (!this.network || this.engine.getState() !== GAME_STATES.PLAYING) return;
    if (this.audio) this.audio.unlock();

    const toggled = this.network.toggleChargeNearSelectedPump();
    if (toggled) {
      if (this.audio) this.audio.playChargeToggle(toggled.charged);
      this._spawnBurst(toggled.x, toggled.y, PALETTE.chargeGlow, 10);
    }
  }

  cycleSelection(step) {
    if (!this.network || this.engine.getState() !== GAME_STATES.PLAYING) return;
    this.network.cyclePump(step);
    const pump = this.network.getSelectedPump();
    if (pump && this.audio) {
      this.audio.unlock();
      this.audio.playMarimbaPitch(pump.pitch, 0.3);
    }
  }

  selectPumpByIndex(index) {
    if (!this.network || this.engine.getState() !== GAME_STATES.PLAYING) return;
    if (index >= 0 && index < this.network.pumps.length) {
      this.network.selectPumpIndex(index);
      const pump = this.network.getSelectedPump();
      if (pump && this.audio) {
        this.audio.unlock();
        this.audio.playMarimbaPitch(pump.pitch, 0.3);
      }
    }
  }

  update(dt, state) {
    if (state !== GAME_STATES.PLAYING || !this.network) {
      this._updateParticles(dt);
      this.shake = Math.max(0, this.shake - dt * 18);
      return;
    }

    // 1. Read buffered input actions & apply torque to selected pump
    const rot = this.input.getRotateInput();
    const selectedPump = this.network.getSelectedPump();
    if (selectedPump) {
      if (rot.direction !== 0 || rot.dragImpulse !== 0 || rot.wheelImpulse !== 0) {
        if (this.audio) this.audio.unlock();
      }
      selectedPump.applyInput(rot.direction, rot.dragImpulse, rot.wheelImpulse, dt);
    }

    // 2. Advance global beat clock and update all off-beat acoustic dampeners
    const beatInfo = this.dampeners.update(dt);
    this.lastBeat = beatInfo.isBeat;
    this.beatPulse = Math.max(this.beatPulse * Math.pow(0.86, dt * 60), beatInfo.isBeat ? 1 : 0);
    if (beatInfo.newlyActiveCount > 0 && this.audio) {
      this.audio.playDampenerThud();
    }

    // 3. Update all screw-pump angular velocities, phases, and mallet pitch strikes
    for (let i = 0; i < this.network.pumps.length; i += 1) {
      const pump = this.network.pumps[i];
      const strike = pump.update(dt);
      if (strike.struck && this.audio) {
        this.audio.playMarimbaPitch(strike.pitch, strike.intensity);
      }
    }

    // 4. Spawn & advance water parcels along pumps/rails
    let pendingFailReason = null;
    this.parcels.update(dt, this.network, {
      gravitySlip: this.currentLevel.gravitySlip ?? 0.085,
      onDeliver: (cisternNode) => {
        if (this.audio) this.audio.playDelivery();
        this._spawnBurst(cisternNode.x, cisternNode.y, PALETTE.waterBright, 14);
      },
      onRailCollision: (_rail, _node, x, y) => {
        this._onHazardHit(x, y, "Charged rail polarity mismatch!", "rail");
        if (this.integrity <= 0) pendingFailReason = "Charged rail polarity mismatch.";
      },
    });

    // 5. Enforce continuous charged-node rail collision rules mid-crossing
    this.railRules.enforceActiveRails(this.network, this.parcels, (hit) => {
      this._onHazardHit(hit.x, hit.y, hit.reason, "rail");
      if (this.integrity <= 0) pendingFailReason = hit.reason;
    });

    // 6. Resolve off-beat acoustic dampener active-window collisions
    this.dampeners.checkParcelCollisions(this.parcels, (hit) => {
      this._onHazardHit(hit.x, hit.y, hit.reason, "dampener");
      if (this.integrity <= 0) pendingFailReason = hit.reason;
    });

    // 7. Update network visual effects & banners
    this.network.updateEffects(dt);
    if (this.statusTimer > 0) {
      this.statusTimer = Math.max(0, this.statusTimer - dt);
    }

    // 8. Evaluate victory / failure transitions
    const delivered = this.network.getTotalDelivered();
    this._syncHud();

    if (pendingFailReason || this.integrity <= 0) {
      if (this.audio) this.audio.playFail();
      this.engine.setState(GAME_STATES.FAILED, {
        levelId: this.currentLevel.id,
        reason: pendingFailReason || "Resonance integrity depleted.",
      });
      return;
    }

    if (delivered >= this.targetDelivered) {
      const id = this.currentLevel.id;
      if (!this.progress.clearedIds.includes(id)) {
        this.progress.clearedIds.push(id);
      }
      if (id + 1 > this.progress.unlockedUpTo && id < GAME_CONFIG.TOTAL_LEVELS) {
        this.progress.unlockedUpTo = id + 1;
      }
      this._saveProgress();
      this._syncLevelSelect();

      if (this.audio) this.audio.playVictory();
      this.engine.setState(GAME_STATES.VICTORY, {
        levelId: id,
        delivered,
        target: this.targetDelivered,
      });
      return;
    }

    // 9. Update particles & screen shake
    this._updateParticles(dt);
    this.shake = Math.max(0, this.shake - dt * 22);
  }

  _onHazardHit(x, y, message, type) {
    this.integrity = Math.max(0, this.integrity - 1);
    this.shake = Math.min(10, this.shake + 6);
    this.statusBanner = message;
    this.statusTimer = 2.1;

    if (this.audio) {
      if (type === "rail") this.audio.playRailCollision();
      else this.audio.playDampenerThud();
    }

    this._spawnBurst(
      x,
      y,
      type === "rail" ? PALETTE.chargeGlow : PALETTE.dampenerActive,
      16
    );
  }

  _spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 55 + Math.random() * 115;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.5 + Math.random() * 3.5,
        color,
        alpha: 1,
        life: 0.45 + Math.random() * 0.25,
      });
    }
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      p.alpha = Math.max(0, p.life * 2);
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  _syncHud() {
    if (!this.ui || !this.currentLevel || !this.network) return;
    this.ui.updateHud({
      levelId: this.currentLevel.id,
      stageName: this.currentLevel.name,
      delivered: this.network.getTotalDelivered(),
      target: this.targetDelivered,
      integrity: this.integrity,
      maxIntegrity: this.maxIntegrity,
      isBeat: this.lastBeat,
    });
  }

  render(ctx, time, info) {
    const shakeX = this.shake > 0.1 ? (Math.random() - 0.5) * this.shake : 0;
    const shakeY = this.shake > 0.1 ? (Math.random() - 0.5) * this.shake : 0;

    this.renderer.renderFrame(ctx, time, {
      beatPulse: this.beatPulse,
      shakeX,
      shakeY,
      drawEntities: (c) => {
        if (!this.network) return;
        const showWorld =
          info.state === GAME_STATES.PLAYING ||
          info.state === GAME_STATES.PAUSED ||
          info.state === GAME_STATES.VICTORY ||
          info.state === GAME_STATES.FAILED;
        if (!showWorld) return;

        // Rails
        for (let i = 0; i < this.network.rails.length; i += 1) {
          const r = this.network.rails[i];
          const from = this.network.getNode(r.fromNodeId);
          const to = this.network.getNode(r.toNodeId);
          if (!from || !to) continue;
          const isMismatch = r.mismatchFlash > 0 || !this.railRules.isRailSafe(r, this.network);
          this.renderer.renderRail(c, r, from, to, isMismatch, time);
        }

        // Screw-pumps
        for (let i = 0; i < this.network.pumps.length; i += 1) {
          const p = this.network.pumps[i];
          const from = this.network.getNode(p.fromNodeId);
          const to = this.network.getNode(p.toNodeId);
          if (!from || !to) continue;
          const isSelected = i === this.network.selectedPumpIndex;
          this.renderer.renderScrewPump(c, p, from, to, isSelected, time);
        }

        // Nodes
        for (let i = 0; i < this.network.nodes.length; i += 1) {
          const n = this.network.nodes[i];
          const selectedPump = this.network.getSelectedPump();
          const isConnected =
            selectedPump && (selectedPump.fromNodeId === n.id || selectedPump.toNodeId === n.id);
          this.renderer.renderNode(c, n, isConnected, time);
        }

        // Water parcels
        for (let i = 0; i < this.parcels.parcels.length; i += 1) {
          this.renderer.renderWaterParcel(c, this.parcels.parcels[i], time);
        }

        // Off-beat acoustic dampeners
        for (let i = 0; i < this.dampeners.dampeners.length; i += 1) {
          this.renderer.renderDampener(c, this.dampeners.dampeners[i], time);
        }

        // Particles
        this.renderer.renderParticles(c, this.particles);

        // Transient in-world status/hint banner above marimba deck
        if (this.statusTimer > 0 && this.statusBanner && info.state === GAME_STATES.PLAYING) {
          const alpha = Math.min(1, this.statusTimer * 1.4);
          c.save();
          c.globalAlpha = alpha;
          c.fillStyle = "rgba(20, 14, 30, 0.78)";
          c.strokeStyle = "rgba(201, 154, 73, 0.55)";
          c.lineWidth = 1.5;
          const bx = info.width * 0.5 - 270;
          const by = info.height - 156;
          const bw = 540;
          const bh = 32;
          const br = 8;
          c.beginPath();
          c.moveTo(bx + br, by);
          c.lineTo(bx + bw - br, by);
          c.quadraticCurveTo(bx + bw, by, bx + bw, by + br);
          c.lineTo(bx + bw, by + bh - br);
          c.quadraticCurveTo(bx + bw, by + bh, bx + bw - br, by + bh);
          c.lineTo(bx + br, by + bh);
          c.quadraticCurveTo(bx, by + bh, bx, by + bh - br);
          c.lineTo(bx, by + br);
          c.quadraticCurveTo(bx, by, bx + br, by);
          c.closePath();
          c.fill();
          c.stroke();

          c.fillStyle = PALETTE.sandstone;
          c.font = "13px system-ui, -apple-system, sans-serif";
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(this.statusBanner, info.width * 0.5, info.height - 140);
          c.restore();
        }
      },
    });
  }
}
