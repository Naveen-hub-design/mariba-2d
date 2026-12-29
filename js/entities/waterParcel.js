// Marimba Archimedes — Water Parcel Movement & Cistern Delivery (Phase 10)

export class WaterParcelManager {
  constructor(maxActive = 12) {
    this.maxActive = maxActive;
    this.parcels = [];
    this._nextId = 1;
    this._routeCursor = new Map();
  }

  reset() {
    this.parcels = [];
    this._nextId = 1;
    this._routeCursor.clear();
  }

  update(dt, network, callbacks = {}) {
    const { onDeliver, onRailCollision, gravitySlip = 0.085 } = callbacks;

    // 1. Spawn parcels at source nodes on cadence
    for (let i = 0; i < network.nodes.length; i += 1) {
      const node = network.nodes[i];
      if (node.type !== "source") continue;
      if (this.parcels.length >= this.maxActive) continue;

      node.spawnTimer -= dt;
      if (node.spawnTimer <= 0) {
        const outPumps = network.getOutgoingPumps(node.id);
        if (outPumps.length > 0) {
          const cursor = this._routeCursor.get(node.id) || 0;
          const pump = outPumps[cursor % outPumps.length];
          this._routeCursor.set(node.id, cursor + 1);

          // Avoid piling parcels directly on top of each other at spawn
          const crowded = this.parcels.some(
            (p) => p.mode === "pump" && p.carrierId === pump.id && p.progress < 0.14
          );
          if (!crowded) {
            this.parcels.push({
              id: this._nextId++,
              mode: "pump", // 'pump' | 'rail'
              carrierId: pump.id,
              progress: 0.02,
              x: node.x,
              y: node.y,
              radius: 9,
            });
            node.spawnTimer = node.spawnInterval;
          } else {
            node.spawnTimer = 0.35;
          }
        }
      }
    }

    // 2. Move parcels along pumps & rails
    for (let i = this.parcels.length - 1; i >= 0; i -= 1) {
      const parcel = this.parcels[i];

      if (parcel.mode === "pump") {
        const pump = network.pumps.find((p) => p.id === parcel.carrierId);
        if (!pump) {
          this.parcels.splice(i, 1);
          continue;
        }
        const fromNode = network.getNode(pump.fromNodeId);
        const toNode = network.getNode(pump.toNodeId);
        if (!fromNode || !toNode) {
          this.parcels.splice(i, 1);
          continue;
        }

        const lift = pump.getLiftRate();
        if (lift > 0) {
          parcel.progress += lift * dt;
        } else {
          // Gentle gravity slip when pump is idle or reversing
          parcel.progress += (lift - gravitySlip) * dt;
        }

        if (parcel.progress <= 0) {
          // Returns safely into lower basin
          this.parcels.splice(i, 1);
          continue;
        }

        if (parcel.progress >= 1) {
          this._handleArrival(parcel, i, toNode, network, onDeliver, onRailCollision);
          continue;
        }

        parcel.x = fromNode.x + (toNode.x - fromNode.x) * parcel.progress;
        parcel.y = fromNode.y + (toNode.y - fromNode.y) * parcel.progress;
      } else if (parcel.mode === "rail") {
        const rail = network.rails.find((r) => r.id === parcel.carrierId);
        if (!rail) {
          this.parcels.splice(i, 1);
          continue;
        }
        const fromNode = network.getNode(rail.fromNodeId);
        const toNode = network.getNode(rail.toNodeId);
        if (!fromNode || !toNode) {
          this.parcels.splice(i, 1);
          continue;
        }

        parcel.progress += rail.speed * dt;
        if (parcel.progress >= 1) {
          this._handleArrival(parcel, i, toNode, network, onDeliver, onRailCollision);
          continue;
        }

        parcel.x = fromNode.x + (toNode.x - fromNode.x) * parcel.progress;
        parcel.y = fromNode.y + (toNode.y - fromNode.y) * parcel.progress;
      }
    }
  }

  _handleArrival(parcel, index, node, network, onDeliver, onRailCollision) {
    if (node.type === "cistern") {
      node.delivered += 1;
      this.parcels.splice(index, 1);
      if (typeof onDeliver === "function") {
        onDeliver(node);
      }
      return;
    }

    // Relay node: prioritize outgoing charged/standard rail transfer first, then pump
    const outRails = network.getOutgoingRails(node.id);
    if (outRails.length > 0) {
      const cursor = this._routeCursor.get(node.id) || 0;
      const rail = outRails[cursor % outRails.length];
      this._routeCursor.set(node.id, cursor + 1);

      if (!network.isRailValid(rail, node)) {
        rail.mismatchFlash = 1;
        this.parcels.splice(index, 1);
        if (typeof onRailCollision === "function") {
          onRailCollision(rail, node, parcel.x, parcel.y);
        }
        return;
      }

      parcel.mode = "rail";
      parcel.carrierId = rail.id;
      parcel.progress = 0;
      parcel.x = node.x;
      parcel.y = node.y;
      return;
    }

    const outPumps = network.getOutgoingPumps(node.id);
    if (outPumps.length > 0) {
      const cursor = this._routeCursor.get(node.id) || 0;
      const pump = outPumps[cursor % outPumps.length];
      this._routeCursor.set(node.id, cursor + 1);

      parcel.mode = "pump";
      parcel.carrierId = pump.id;
      parcel.progress = 0.02;
      parcel.x = node.x;
      parcel.y = node.y;
      return;
    }

    // No outgoing route; discard cleanly
    this.parcels.splice(index, 1);
  }
}
