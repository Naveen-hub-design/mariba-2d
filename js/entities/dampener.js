// Marimba Archimedes — Off-Beat Acoustic Dampener System (Phase 12)

export class DampenerSystem {
  constructor(bpm = 96, dampenerConfigs = []) {
    this.bpm = bpm;
    this.beatDuration = 60 / Math.max(30, bpm);
    this.clock = 0;
    this.lastBeatIndex = -1;

    this.dampeners = dampenerConfigs.map((cfg) => ({
      id: cfg.id,
      x: cfg.x,
      y: cfg.y,
      radius: cfg.radius ?? 30,
      beatPeriod: cfg.beatPeriod ?? 1, // Strike every N beats
      offBeatOffset: cfg.offBeatOffset ?? 0.5, // 0.5 = exact off-beat
      telegraphWindow: cfg.telegraphWindow ?? 0.16,
      activeWindow: cfg.activeWindow ?? 0.15,
      state: "idle", // 'idle' | 'telegraph' | 'active'
      cooldown: 0,
      _wasActive: false,
    }));
  }

  reset() {
    this.clock = 0;
    this.lastBeatIndex = -1;
    for (const d of this.dampeners) {
      d.state = "idle";
      d.cooldown = 0;
      d._wasActive = false;
    }
  }

  update(dt) {
    this.clock += dt;
    const totalBeats = this.clock / this.beatDuration;
    const currentBeatIndex = Math.floor(totalBeats);
    const beatPhase = totalBeats - currentBeatIndex;
    const isBeat = beatPhase < 0.18;

    let newlyActiveCount = 0;

    for (let i = 0; i < this.dampeners.length; i += 1) {
      const d = this.dampeners[i];
      if (d.cooldown > 0) {
        d.cooldown = Math.max(0, d.cooldown - dt);
      }

      const cyclePos = ((totalBeats / d.beatPeriod) % 1 + 1) % 1;
      const dist = Math.abs(cyclePos - d.offBeatOffset);
      const wrapDist = Math.min(dist, 1 - dist);

      const halfActive = d.activeWindow * 0.5;
      const telegraphStart = halfActive + d.telegraphWindow;

      if (wrapDist <= halfActive) {
        d.state = "active";
        if (!d._wasActive) {
          newlyActiveCount += 1;
        }
        d._wasActive = true;
      } else if (cyclePos < d.offBeatOffset && d.offBeatOffset - cyclePos <= telegraphStart) {
        d.state = "telegraph";
        d._wasActive = false;
      } else {
        d.state = "idle";
        d._wasActive = false;
      }
    }

    this.lastBeatIndex = currentBeatIndex;
    return {
      isBeat,
      beatPhase,
      newlyActiveCount,
    };
  }

  checkParcelCollisions(parcelManager, onHit) {
    if (this.dampeners.length === 0) return;

    const parcels = parcelManager.parcels;
    for (let i = parcels.length - 1; i >= 0; i -= 1) {
      const p = parcels[i];
      for (let j = 0; j < this.dampeners.length; j += 1) {
        const d = this.dampeners[j];
        if (d.state !== "active" || d.cooldown > 0) continue;

        const dist = Math.hypot(p.x - d.x, p.y - d.y);
        if (dist <= d.radius + (p.radius || 9)) {
          d.cooldown = 0.25;
          const hitX = p.x;
          const hitY = p.y;
          parcels.splice(i, 1);
          if (typeof onHit === "function") {
            onHit({
              dampener: d,
              x: hitX,
              y: hitY,
              reason: "Struck by off-beat acoustic dampener!",
            });
          }
          break;
        }
      }
    }
  }
}
