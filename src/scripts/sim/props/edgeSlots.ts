import { Prop, EdgeDirection, SLOTS_PER_EDGE } from './prop';

/**
 * Manages the 9 attachment slots on each edge of a tile.
 * Each tile has 4 edges (N, E, S, W) with 9 slots each.
 */
export class EdgeSlots {
  // Each edge has an array of 9 slots, each slot holds a Prop or null
  private slots: Record<EdgeDirection, (Prop | null)[]> = {
    north: new Array(SLOTS_PER_EDGE).fill(null),
    east: new Array(SLOTS_PER_EDGE).fill(null),
    south: new Array(SLOTS_PER_EDGE).fill(null),
    west: new Array(SLOTS_PER_EDGE).fill(null),
  };

  // All props attached to this tile
  private props: Prop[] = [];

  /**
   * Check if slots are available for a prop on a specific edge
   */
  canAttach(edge: EdgeDirection, slotStart: number, slotsNeeded: number): boolean {
    if (slotStart < 0 || slotStart + slotsNeeded > SLOTS_PER_EDGE) {
      return false;
    }

    for (let i = slotStart; i < slotStart + slotsNeeded; i++) {
      if (this.slots[edge][i] !== null) {
        return false;
      }
    }
    return true;
  }

  /**
   * Find the nearest available slot range for a prop on an edge
   * Returns the slot start index, or -1 if no space available
   */
  findNearestAvailable(edge: EdgeDirection, preferredSlot: number, slotsNeeded: number): number {
    // Try preferred position first
    if (this.canAttach(edge, preferredSlot, slotsNeeded)) {
      return preferredSlot;
    }

    // Search outward from preferred position
    for (let offset = 1; offset < SLOTS_PER_EDGE; offset++) {
      // Try to the right
      const rightSlot = preferredSlot + offset;
      if (this.canAttach(edge, rightSlot, slotsNeeded)) {
        return rightSlot;
      }

      // Try to the left
      const leftSlot = preferredSlot - offset;
      if (this.canAttach(edge, leftSlot, slotsNeeded)) {
        return leftSlot;
      }
    }

    return -1; // No space available
  }

  /**
   * Attach a prop to slots on an edge
   */
  attach(prop: Prop, edge: EdgeDirection, slotStart: number): boolean {
    if (!this.canAttach(edge, slotStart, prop.slotsRequired)) {
      return false;
    }

    // Mark slots as occupied
    for (let i = slotStart; i < slotStart + prop.slotsRequired; i++) {
      this.slots[edge][i] = prop;
    }

    this.props.push(prop);
    return true;
  }

  /**
   * Remove a prop from this tile
   */
  detach(prop: Prop): boolean {
    const index = this.props.indexOf(prop);
    if (index === -1) return false;

    // Clear slots
    for (const edge of Object.keys(this.slots) as EdgeDirection[]) {
      for (let i = 0; i < SLOTS_PER_EDGE; i++) {
        if (this.slots[edge][i] === prop) {
          this.slots[edge][i] = null;
        }
      }
    }

    this.props.splice(index, 1);
    return true;
  }

  /**
   * Get all props attached to this tile
   */
  getProps(): Prop[] {
    return [...this.props];
  }

  /**
   * Get prop at a specific slot (if any)
   */
  getPropAt(edge: EdgeDirection, slot: number): Prop | null {
    if (slot < 0 || slot >= SLOTS_PER_EDGE) return null;
    return this.slots[edge][slot];
  }

  /**
   * Get which slots are occupied on an edge (for UI visualization)
   */
  getOccupiedSlots(edge: EdgeDirection): boolean[] {
    return this.slots[edge].map(slot => slot !== null);
  }

  /**
   * Clear all props from this tile
   */
  clear(): Prop[] {
    const removed = [...this.props];
    this.props = [];
    for (const edge of Object.keys(this.slots) as EdgeDirection[]) {
      this.slots[edge].fill(null);
    }
    return removed;
  }

  /**
   * Check if this tile has any props
   */
  hasProps(): boolean {
    return this.props.length > 0;
  }

  /**
   * Get count of props on this tile
   */
  propCount(): number {
    return this.props.length;
  }
}
