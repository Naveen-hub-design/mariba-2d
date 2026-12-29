// Marimba Archimedes — Amphitheater Graphics & Canvas Renderer (Phase 5)

import { GAME_CONFIG, PALETTE } from "./config.js";

export class AmphitheaterRenderer {
  constructor() {
    this.width = GAME_CONFIG.VIRTUAL_WIDTH;
    this.height = GAME_CONFIG.VIRTUAL_HEIGHT;
    this._bgCache = null;
    this._motes = this._createMotes(34);
    this._buildBackgroundCache();
  }

  _createMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i += 1) {
      // Deterministic pseudo-random distribution for consistent ambience
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + 13) % 233280) / 233280;
      const r3 = ((seed * 19 + 31) % 233280) / 233280;
      motes.push({
        x: r1 * this.width,
        y: r2 * (this.height - 130),
        radius: 1.2 + r3 * 2.2,
        speedY: 4 + r3 * 9,
        drift: 8 + r1 * 12,
        phase: r2 * Math.PI * 2,
      });
    }
    return motes;
  }

  _buildBackgroundCache() {
    const offscreen = document.createElement("canvas");
    offscreen.width = this.width;
    offscreen.height = this.height;
    const c = offscreen.getContext("2d");

    // 1. Deep vaulted night-amphitheater sky gradient
    const sky = c.createRadialGradient(
      this.width * 0.5,
      this.height * 0.22,
      60,
      this.width * 0.5,
      this.height * 0.48,
      this.width * 0.78
    );
    sky.addColorStop(0, "#38244a");
    sky.addColorStop(0.42, PALETTE.bgVault);
    sky.addColorStop(1, PALETTE.bgDeep);
    c.fillStyle = sky;
    c.fillRect(0, 0, this.width, this.height);

    // 2. Curved acoustic ceiling ribs
    c.save();
    c.strokeStyle = "rgba(216, 184, 136, 0.08)";
    c.lineWidth = 3;
    for (let i = 1; i <= 5; i += 1) {
      c.beginPath();
      c.ellipse(this.width * 0.5, this.height * 0.76, 190 * i, 128 * i, 0, Math.PI, 0);
      c.stroke();
    }
    c.restore();

    // 3. Distant tiered amphitheater sandstone arches
    const archPositions = [110, 310, 510, 770, 970, 1170];
    for (let i = 0; i < archPositions.length; i += 1) {
      const cx = archPositions[i];
      const topY = 185 + Math.abs(i - 2.5) * 14;
      const w = 132;
      const h = 390;

      // Arch recess shadow
      c.fillStyle = "rgba(18, 12, 26, 0.52)";
      c.beginPath();
      c.arc(cx, topY, w * 0.5, Math.PI, 0);
      c.lineTo(cx + w * 0.5, topY + h);
      c.lineTo(cx - w * 0.5, topY + h);
      c.closePath();
      c.fill();

      // Arch stone rim
      c.strokeStyle = "rgba(201, 154, 73, 0.2)";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(cx, topY, w * 0.5, Math.PI, 0);
      c.stroke();
    }

    // 4. Midground resonance pillars with subtle brass collars
    const pillarXs = [40, 210, 410, 640, 870, 1070, 1240];
    for (let i = 0; i < pillarXs.length; i += 1) {
      const px = pillarXs[i];
      const isCenter = i === 3;
      const pw = isCenter ? 30 : 22;

      const colGrad = c.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0);
      colGrad.addColorStop(0, "#24192e");
      colGrad.addColorStop(0.45, "#4a3854");
      colGrad.addColorStop(1, "#1e1428");
      c.fillStyle = colGrad;
      c.fillRect(px - pw / 2, 130, pw, this.height - 230);

      // Brass rings
      c.fillStyle = "rgba(201, 154, 73, 0.55)";
      c.fillRect(px - pw / 2 - 4, 156, pw + 8, 6);
      c.fillRect(px - pw / 2 - 4, 340, pw + 8, 5);
      c.fillRect(px - pw / 2 - 4, 520, pw + 8, 6);
    }

    // 5. Lower stone stage floor ledge
    const stageY = this.height - 118;
    const floorGrad = c.createLinearGradient(0, stageY, 0, this.height);
    floorGrad.addColorStop(0, "#3b293b");
    floorGrad.addColorStop(0.18, "#251829");
    floorGrad.addColorStop(1, "#140d1a");
    c.fillStyle = floorGrad;
    c.fillRect(0, stageY, this.width, this.height - stageY);

    c.strokeStyle = PALETTE.brass;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, stageY);
    c.lineTo(this.width, stageY);
    c.stroke();

    // 6. Grand Marimba bar foundation along the bottom stage edge
    const barCount = 16;
    const marginX = 76;
    const totalW = this.width - marginX * 2;
    const gap = 8;
    const barW = (totalW - gap * (barCount - 1)) / barCount;

    for (let i = 0; i < barCount; i += 1) {
      const bx = marginX + i * (barW + gap);
      const t = i / (barCount - 1);
      const barH = 38 + (1 - t) * 26;
      const by = stageY + 18;

      // Brass resonator tube beneath bar
      const tubeGrad = c.createLinearGradient(bx + barW * 0.25, 0, bx + barW * 0.75, 0);
      tubeGrad.addColorStop(0, "#5e4320");
      tubeGrad.addColorStop(0.5, PALETTE.brassBright);
      tubeGrad.addColorStop(1, "#4f3718");
      c.fillStyle = tubeGrad;
      c.fillRect(bx + barW * 0.28, by + 16, barW * 0.44, barH + 14);

      // Rosewood bar cap
      const woodGrad = c.createLinearGradient(bx, by, bx, by + 22);
      woodGrad.addColorStop(0, PALETTE.rosewoodLight);
      woodGrad.addColorStop(1, PALETTE.rosewood);
      c.fillStyle = woodGrad;
      this._roundRect(c, bx, by, barW, 22, 4);
      c.fill();

      c.strokeStyle = "rgba(240, 202, 114, 0.35)";
      c.lineWidth = 1;
      c.stroke();

      // Cord pins
      c.fillStyle = PALETTE.sandstone;
      c.beginPath();
      c.arc(bx + barW * 0.25, by + 11, 2.2, 0, Math.PI * 2);
      c.arc(bx + barW * 0.75, by + 11, 2.2, 0, Math.PI * 2);
      c.fill();
    }

    this._bgCache = offscreen;
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  renderBackground(ctx, time, beatPulse = 0) {
    if (this._bgCache) {
      ctx.drawImage(this._bgCache, 0, 0);
    }

    // Subtle warm sconce glows flickering gently
    const sconces = [210, 410, 640, 870, 1070];
    for (let i = 0; i < sconces.length; i += 1) {
      const sx = sconces[i];
      const sy = i === 2 ? 156 : 166;
      const flicker = 0.85 + 0.15 * Math.sin(time * 5.2 + i * 1.9);
      const radius = (42 + beatPulse * 14) * flicker;

      const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, radius);
      glow.addColorStop(0, "rgba(255, 224, 150, 0.52)");
      glow.addColorStop(0.45, "rgba(240, 168, 72, 0.16)");
      glow.addColorStop(1, "rgba(240, 168, 72, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating golden dust motes
    ctx.save();
    for (let i = 0; i < this._motes.length; i += 1) {
      const m = this._motes[i];
      const y = (m.y - time * m.speedY) % (this.height - 140);
      const wrappedY = y < 0 ? y + (this.height - 140) : y;
      const x = m.x + Math.sin(time * 0.9 + m.phase) * m.drift;
      const alpha = 0.16 + 0.24 * (0.5 + 0.5 * Math.sin(time * 2.1 + m.phase));

      ctx.fillStyle = `rgba(240, 202, 114, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, wrappedY, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderFrame(ctx, time, options = {}) {
    const { beatPulse = 0, shakeX = 0, shakeY = 0, drawEntities = null } = options;

    ctx.save();
    ctx.translate(shakeX, shakeY);
    this.renderBackground(ctx, time, beatPulse);

    if (typeof drawEntities === "function") {
      drawEntities(ctx);
    }

    ctx.restore();
  }

  renderRail(ctx, rail, fromNode, toNode, isMismatch = false, time = 0) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(fromNode.x, fromNode.y);
    ctx.lineTo(toNode.x, toNode.y);

    if (rail.charged) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 6);
      ctx.strokeStyle = isMismatch
        ? PALETTE.dampenerActive
        : rail.requiredCharge
          ? `rgba(255, 209, 102, ${pulse})`
          : "rgba(148, 235, 255, 0.72)";
      ctx.lineWidth = isMismatch ? 7 : 5;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -time * 28;
    } else {
      ctx.strokeStyle = "rgba(201, 154, 73, 0.48)";
      ctx.lineWidth = 4;
    }

    ctx.stroke();
    ctx.restore();
  }

  renderScrewPump(ctx, pump, fromNode, toNode, isSelected = false, time = 0) {
    const dx = toNode.x - fromNode.x;
    const dy = toNode.y - fromNode.y;
    const length = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const radius = 19;

    ctx.save();
    ctx.translate(fromNode.x, fromNode.y);
    ctx.rotate(angle);

    // Selection aura
    if (isSelected) {
      const glow = 0.45 + 0.25 * Math.sin(time * 5);
      ctx.strokeStyle = `rgba(240, 202, 114, ${glow})`;
      ctx.lineWidth = 10;
      this._roundRect(ctx, 18, -radius - 6, length - 36, (radius + 6) * 2, 12);
      ctx.stroke();
    }

    // Outer bronze housing
    const housing = ctx.createLinearGradient(0, -radius, 0, radius);
    housing.addColorStop(0, "#4c3520");
    housing.addColorStop(0.5, "#231926");
    housing.addColorStop(1, "#3f2c1b");
    ctx.fillStyle = housing;
    this._roundRect(ctx, 16, -radius, length - 32, radius * 2, 8);
    ctx.fill();

    ctx.strokeStyle = isSelected ? PALETTE.brassBright : PALETTE.brass;
    ctx.lineWidth = isSelected ? 3 : 2;
    ctx.stroke();

    // Rotating Archimedes helix vanes clipped inside housing
    ctx.save();
    this._roundRect(ctx, 20, -radius + 3, length - 40, (radius - 3) * 2, 6);
    ctx.clip();

    const spacing = 26;
    const offset = ((pump.phase || 0) * 14) % spacing;
    ctx.strokeStyle = isSelected ? PALETTE.brassBright : "#b98a42";
    ctx.lineWidth = 4;

    for (let x = 20 - spacing; x < length - 12; x += spacing) {
      const px = x + offset;
      ctx.beginPath();
      ctx.moveTo(px - 8, radius - 2);
      ctx.lineTo(px + 8, -radius + 2);
      ctx.stroke();
    }
    ctx.restore();

    // Central axle rod
    ctx.strokeStyle = PALETTE.sandstone;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(length - 16, 0);
    ctx.stroke();

    // Pitch badge at midpoint
    if (pump.pitch) {
      ctx.save();
      ctx.translate(length * 0.5, -radius - 16);
      ctx.rotate(-angle);
      ctx.fillStyle = isSelected ? PALETTE.brassBright : PALETTE.sandstone;
      ctx.font = "bold 12px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pump.pitch, 0, 4);
      ctx.restore();
    }

    ctx.restore();
  }

  renderNode(ctx, node, isSelected = false, time = 0) {
    const r = node.type === "cistern" ? 36 : node.type === "source" ? 34 : 28;
    ctx.save();
    ctx.translate(node.x, node.y);

    // Charged halo ring
    if (node.charged) {
      const pulse = 0.6 + 0.4 * Math.sin(time * 6);
      ctx.strokeStyle = `rgba(255, 209, 102, ${pulse})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Selected outline
    if (isSelected) {
      ctx.strokeStyle = PALETTE.brassBright;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Stone basin circle
    const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 4, 0, 0, r);
    if (node.type === "cistern") {
      grad.addColorStop(0, "#3b4c63");
      grad.addColorStop(1, "#1e2736");
    } else if (node.type === "source") {
      grad.addColorStop(0, "#245773");
      grad.addColorStop(1, "#112838");
    } else {
      grad.addColorStop(0, "#503f5c");
      grad.addColorStop(1, "#2a1f33");
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Water fill preview inside cistern/source
    const fillRatio =
      node.type === "cistern" && node.target
        ? Math.min(1, (node.delivered || 0) / node.target)
        : node.type === "source"
          ? 0.72
          : 0;

    if (fillRatio > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
      ctx.clip();
      const fillTop = r - fillRatio * (r * 1.9);
      ctx.fillStyle = "rgba(56, 198, 232, 0.72)";
      ctx.fillRect(-r, fillTop, r * 2, r * 2);
      ctx.restore();
    }

    ctx.strokeStyle = node.charged ? PALETTE.chargeGlow : PALETTE.brass;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Label
    ctx.fillStyle = PALETTE.textLight;
    ctx.font = "bold 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (node.type === "cistern") {
      ctx.fillText(`${node.delivered || 0}/${node.target || 0}`, 0, 0);
    } else if (node.label) {
      ctx.fillText(node.label, 0, 0);
    }

    ctx.restore();
  }

  renderWaterParcel(ctx, parcel, time = 0) {
    const r = parcel.radius || 9;
    const pulse = 0.92 + 0.08 * Math.sin(time * 8 + (parcel.id || 0));

    ctx.save();
    ctx.translate(parcel.x, parcel.y);

    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.1);
    glow.addColorStop(0, "rgba(148, 235, 255, 0.85)");
    glow.addColorStop(0.5, "rgba(56, 198, 232, 0.25)");
    glow.addColorStop(1, "rgba(56, 198, 232, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.waterBright;
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.3, r * 0.32, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  renderDampener(ctx, dampener, time = 0) {
    ctx.save();
    ctx.translate(dampener.x, dampener.y);

    const state = dampener.state || "idle";
    const liftY = state === "active" ? 0 : state === "telegraph" ? -16 : -32;
    const color =
      state === "active"
        ? PALETTE.dampenerActive
        : state === "telegraph"
          ? PALETTE.dampenerTelegraph
          : PALETTE.dampenerIdle;

    // Danger zone ring
    if (state === "telegraph" || state === "active") {
      const r = dampener.radius || 28;
      ctx.strokeStyle =
        state === "active"
          ? `rgba(239, 68, 68, ${0.7 + 0.3 * Math.sin(time * 20)})`
          : "rgba(245, 158, 11, 0.65)";
      ctx.lineWidth = state === "active" ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Felt acoustic dampener mallet head
    ctx.fillStyle = color;
    this._roundRect(ctx, -18, liftY - 12, 36, 18, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Mallet stem
    ctx.strokeStyle = PALETTE.sandstone;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, liftY - 12);
    ctx.lineTo(0, liftY - 38);
    ctx.stroke();

    ctx.restore();
  }

  renderParticles(ctx, particles) {
    if (!particles || particles.length === 0) return;
    ctx.save();
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
