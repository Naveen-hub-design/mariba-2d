// Marimba Archimedes — Archimedes Screw-Pump Entity (Phase 8)

export class ScrewPump {
  constructor(config) {
    this.id = config.id;
    this.fromNodeId = config.fromNodeId;
    this.toNodeId = config.toNodeId;
    this.pitch = config.pitch || "C4";
    this.maxOmega = config.maxOmega ?? 8.5;
    this.minLiftOmega = config.minLiftOmega ?? 0.65;
    this.torquePower = config.torquePower ?? 20;
    this.damping = config.damping ?? 0.91;
    this.liftScale = config.liftScale ?? 0.088;

    this.angularVelocity = 0;
    this.phase = 0;
    this._strikeAccum = 0;
    this._strikeInterval = Math.PI * 0.95;
  }

  applyInput(direction = 0, dragImpulse = 0, wheelImpulse = 0, dt = 1 / 60) {
    if (direction !== 0) {
      this.angularVelocity += direction * this.torquePower * dt;
    }
    if (dragImpulse !== 0) {
      this.angularVelocity += dragImpulse * 2.4;
    }
    if (wheelImpulse !== 0) {
      this.angularVelocity += wheelImpulse * 2.1;
    }
  }

  update(dt) {
    // Smooth mechanical damping per 60Hz equivalent frame
    this.angularVelocity *= Math.pow(this.damping, dt * 60);

    if (Math.abs(this.angularVelocity) < 0.015) {
      this.angularVelocity = 0;
    } else if (this.angularVelocity > this.maxOmega) {
      this.angularVelocity = this.maxOmega;
    } else if (this.angularVelocity < -this.maxOmega) {
      this.angularVelocity = -this.maxOmega;
    }

    const deltaPhase = this.angularVelocity * dt;
    this.phase += deltaPhase;

    // Trigger mallet-pitch acoustic strike as helix vanes cycle forward
    if (this.angularVelocity >= this.minLiftOmega) {
      this._strikeAccum += Math.abs(deltaPhase);
      if (this._strikeAccum >= this._strikeInterval) {
        this._strikeAccum -= this._strikeInterval;
        return {
          struck: true,
          pitch: this.pitch,
          intensity: Math.min(1, this.angularVelocity / this.maxOmega),
        };
      }
    }

    return { struck: false };
  }

  getLiftRate() {
    if (this.angularVelocity >= this.minLiftOmega) {
      return this.angularVelocity * this.liftScale;
    }
    if (this.angularVelocity < -0.2) {
      return this.angularVelocity * this.liftScale * 0.65;
    }
    return 0;
  }

  isLifting() {
    return this.angularVelocity >= this.minLiftOmega;
  }

  reset() {
    this.angularVelocity = 0;
    this.phase = 0;
    this._strikeAccum = 0;
  }

  static distanceToSegment(px, py, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - a.x, py - a.y);
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq));
    return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
  }
}
