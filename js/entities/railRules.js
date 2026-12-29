// Marimba Archimedes — Charged-Node Rail Collision Rules (Phase 11)

export class RailCollisionRules {
  constructor() {
    this.collisionCount = 0;
  }

  reset() {
    this.collisionCount = 0;
  }

  /**
   * Validates whether a water parcel may enter or stay on a rail given the
   * linked source node's current harmonic charge state.
   */
  isRailSafe(rail, network) {
    if (!rail || !rail.charged) return true;
    const node = network.getNode(rail.fromNodeId);
    if (!node) return true;
    return Boolean(node.charged) === Boolean(rail.requiredCharge);
  }

  /**
   * Checks all parcels currently traveling on charged rails.
   * If a linked node's charge was toggled into mismatch mid-crossing,
   * triggers a collision penalty and removes the offending parcel cleanly.
   */
  enforceActiveRails(network, parcelManager, onCollision) {
    const parcels = parcelManager.parcels;
    for (let i = parcels.length - 1; i >= 0; i -= 1) {
      const parcel = parcels[i];
      if (parcel.mode !== "rail") continue;

      const rail = network.rails.find((r) => r.id === parcel.carrierId);
      if (!rail || !rail.charged) continue;

      if (!this.isRailSafe(rail, network)) {
        rail.mismatchFlash = 1;
        this.collisionCount += 1;
        const hitX = parcel.x;
        const hitY = parcel.y;
        parcels.splice(i, 1);

        if (typeof onCollision === "function") {
          onCollision({
            rail,
            node: network.getNode(rail.fromNodeId),
            x: hitX,
            y: hitY,
            reason: "Charged rail polarity mismatch!",
          });
        }
      }
    }
  }
}
