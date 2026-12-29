// Marimba Archimedes — Two-Node & Multi-Node Network System (Phase 9)

import { ScrewPump } from "./screwPump.js";

export class NodeNetwork {
  constructor(levelConfig) {
    this.levelConfig = levelConfig;
    this.nodes = [];
    this.nodeMap = new Map();
    this.rails = [];
    this.pumps = [];
    this.selectedPumpIndex = 0;
    this.buildFromConfig(levelConfig);
  }

  buildFromConfig(cfg) {
    this.nodes = [];
    this.nodeMap.clear();
    this.rails = [];
    this.pumps = [];

    for (const n of cfg.nodes || []) {
      const node = {
        id: n.id,
        type: n.type, // 'source' | 'relay' | 'cistern'
        x: n.x,
        y: n.y,
        label: n.label || "",
        charged: Boolean(n.charged),
        initialCharged: Boolean(n.charged),
        toggleable: Boolean(n.toggleable),
        delivered: 0,
        target: n.target ?? 0,
        spawnInterval: n.spawnInterval ?? 2.4,
        spawnTimer: 0.4, // First parcel arrives promptly
      };
      this.nodes.push(node);
      this.nodeMap.set(node.id, node);
    }

    for (const r of cfg.rails || []) {
      this.rails.push({
        id: r.id,
        fromNodeId: r.fromNodeId,
        toNodeId: r.toNodeId,
        charged: Boolean(r.charged),
        requiredCharge: Boolean(r.requiredCharge),
        speed: r.speed ?? 0.58,
        mismatchFlash: 0,
      });
    }

    for (const p of cfg.pumps || []) {
      this.pumps.push(new ScrewPump(p));
    }

    this.selectedPumpIndex = 0;
  }

  getNode(id) {
    return this.nodeMap.get(id) || null;
  }

  getSelectedPump() {
    if (this.pumps.length === 0) return null;
    return this.pumps[this.selectedPumpIndex] || this.pumps[0];
  }

  selectPumpIndex(index) {
    if (this.pumps.length === 0) return;
    const wrapped = ((index % this.pumps.length) + this.pumps.length) % this.pumps.length;
    this.selectedPumpIndex = wrapped;
  }

  cyclePump(step = 1) {
    this.selectPumpIndex(this.selectedPumpIndex + step);
  }

  findNodeAt(x, y, padding = 10) {
    for (let i = 0; i < this.nodes.length; i += 1) {
      const n = this.nodes[i];
      const baseR = n.type === "cistern" ? 36 : n.type === "source" ? 34 : 28;
      if (Math.hypot(x - n.x, y - n.y) <= baseR + padding) {
        return n;
      }
    }
    return null;
  }

  findPumpIndexAt(x, y, threshold = 28) {
    let bestIdx = -1;
    let bestDist = threshold;
    for (let i = 0; i < this.pumps.length; i += 1) {
      const p = this.pumps[i];
      const a = this.getNode(p.fromNodeId);
      const b = this.getNode(p.toNodeId);
      if (!a || !b) continue;
      const d = ScrewPump.distanceToSegment(x, y, a, b);
      if (d <= bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  toggleNodeCharge(node) {
    if (!node || !node.toggleable) return false;
    node.charged = !node.charged;
    return true;
  }

  toggleChargeNearSelectedPump() {
    const pump = this.getSelectedPump();
    if (!pump) return null;
    const upper = this.getNode(pump.toNodeId);
    const lower = this.getNode(pump.fromNodeId);
    if (upper && upper.toggleable) {
      upper.charged = !upper.charged;
      return upper;
    }
    if (lower && lower.toggleable) {
      lower.charged = !lower.charged;
      return lower;
    }
    // Fallback: toggle first toggleable node in network
    const anyToggle = this.nodes.find((n) => n.toggleable);
    if (anyToggle) {
      anyToggle.charged = !anyToggle.charged;
      return anyToggle;
    }
    return null;
  }

  getOutgoingPumps(nodeId) {
    return this.pumps.filter((p) => p.fromNodeId === nodeId);
  }

  getOutgoingRails(nodeId) {
    return this.rails.filter((r) => r.fromNodeId === nodeId);
  }

  isRailValid(rail, sourceNode) {
    if (!rail.charged) return true;
    const checkNode = sourceNode || this.getNode(rail.fromNodeId);
    if (!checkNode) return true;
    return Boolean(checkNode.charged) === Boolean(rail.requiredCharge);
  }

  updateEffects(dt) {
    for (let i = 0; i < this.rails.length; i += 1) {
      if (this.rails[i].mismatchFlash > 0) {
        this.rails[i].mismatchFlash = Math.max(0, this.rails[i].mismatchFlash - dt * 2.2);
      }
    }
  }

  getTotalDelivered() {
    let sum = 0;
    for (let i = 0; i < this.nodes.length; i += 1) {
      if (this.nodes[i].type === "cistern") {
        sum += this.nodes[i].delivered;
      }
    }
    return sum;
  }

  reset() {
    for (const n of this.nodes) {
      n.charged = n.initialCharged;
      n.delivered = 0;
      n.spawnTimer = 0.4;
    }
    for (const r of this.rails) {
      r.mismatchFlash = 0;
    }
    for (const p of this.pumps) {
      p.reset();
    }
    this.selectedPumpIndex = 0;
  }
}
