import { Building } from './buildings/building';
import { SimObject } from './simObject';
import type { City } from './city';
import { getAssetManager } from '../assets/assetManager';
import { Prop, EdgeDirection, SLOTS_PER_EDGE } from './props/prop';
import { EdgeSlots } from './props/edgeSlots';

export class Tile extends SimObject {
  terrain = 'grass';
  #building: Building | null = null;
  #edgeSlots: EdgeSlots = new EdgeSlots();

  constructor(x: number, y: number) {
    super(x, y);
    this.name = `Tile-${this.x}-${this.y}`;
  }

  get building(): Building | null {
    return this.#building;
  }

  get props(): Prop[] {
    return this.#edgeSlots.getProps();
  }

  get edgeSlots(): EdgeSlots {
    return this.#edgeSlots;
  }

  get tileId(): string {
    return `${this.x}-${this.y}`;
  }

  setBuilding(value: Building | null, isOrigin = true): void {
    // Only dispose if we're the origin tile (we own the mesh)
    if (this.#building && this.isOriginTile) {
      this.#building.dispose();
      this.remove(this.#building);
    } else if (this.#building) {
      // Just remove reference, don't dispose
      this.remove(this.#building);
    }

    this.#building = value;
    this.isOriginTile = isOrigin;

    // Only the origin tile adds the building mesh
    if (value && isOrigin) {
      this.add(this.#building!);
    }
  }

  // Whether this tile is the origin (owns the mesh) for a multi-tile building
  isOriginTile = true;

  /**
   * Check if a prop can be attached at a specific edge and slot
   */
  canAttachProp(prop: Prop, edge: EdgeDirection, slotStart: number): boolean {
    return this.#edgeSlots.canAttach(edge, slotStart, prop.slotsRequired);
  }

  /**
   * Find the nearest available slot for a prop on an edge
   */
  findAvailableSlot(edge: EdgeDirection, preferredSlot: number, slotsNeeded: number): number {
    return this.#edgeSlots.findNearestAvailable(edge, preferredSlot, slotsNeeded);
  }

  /**
   * Attach a prop to this tile's edge at a specific slot
   */
  attachProp(prop: Prop, edge: EdgeDirection, slotStart: number): boolean {
    if (!this.#edgeSlots.attach(prop, edge, slotStart)) {
      return false;
    }

    // Set prop's placement and add to scene
    prop.attachToEdge(this.x, this.y, edge, slotStart);
    this.add(prop);
    prop.refreshView();
    return true;
  }

  /**
   * Remove a prop from this tile
   */
  removeProp(prop: Prop): void {
    if (this.#edgeSlots.detach(prop)) {
      prop.dispose();
      this.remove(prop);
    }
  }

  /**
   * Clear all props from this tile
   */
  clearProps(): void {
    const removed = this.#edgeSlots.clear();
    for (const prop of removed) {
      prop.dispose();
      this.remove(prop);
    }
  }

  /**
   * Get which slots are occupied on an edge
   */
  getOccupiedSlots(edge: EdgeDirection): boolean[] {
    return this.#edgeSlots.getOccupiedSlots(edge);
  }

  // ============================================
  // Free-placed props (for nature, decorations that don't need edge attachment)
  // ============================================
  #freeProps: Prop[] = [];

  /**
   * Add a freely-placed prop (not attached to edges)
   * Used for trees, shrubs, etc. that scatter on tiles
   */
  addFreeProp(prop: Prop, offsetX: number, offsetZ: number, rotationDeg: number = 0): void {
    this.#freeProps.push(prop);
    prop.position.set(this.x + 0.5 + offsetX, 0, this.y + 0.5 + offsetZ);
    prop.rotation.set(0, rotationDeg * Math.PI / 180, 0);
    this.add(prop);
    prop.refreshView();
  }

  /**
   * Get all free props on this tile
   */
  get freeProps(): Prop[] {
    return this.#freeProps;
  }

  /**
   * Remove a free prop
   */
  removeFreeProp(prop: Prop): void {
    const index = this.#freeProps.indexOf(prop);
    if (index > -1) {
      this.#freeProps.splice(index, 1);
      prop.dispose();
      this.remove(prop);
    }
  }

  /**
   * Clear all free props
   */
  clearFreeProps(): void {
    for (const prop of this.#freeProps) {
      prop.dispose();
      this.remove(prop);
    }
    this.#freeProps = [];
  }

  refreshView(city: City): void {
    // Only the origin tile refreshes the building view
    if (this.isOriginTile) {
      this.building?.refreshView(city);
    }

    // Hide terrain if building covers this tile
    if (this.building?.hideTerrain) {
      this.setMesh(null);
    } else {
      const mesh = getAssetManager().getModel(this.terrain, this);
      mesh.name = this.terrain;
      this.setMesh(mesh);
    }

    // Refresh props
    for (const prop of this.#edgeSlots.getProps()) {
      prop.refreshView();
    }
  }

  simulate(city: City): void {
    // Only simulate on origin tile to avoid duplicate simulation
    if (this.isOriginTile) {
      this.building?.simulate(city);
    }
  }

  distanceTo(tile: Tile): number {
    return Math.abs(this.x - tile.x) + Math.abs(this.y - tile.y);
  }

  toHTML(): string {
    let html = `
      <div class="info-heading">Tile</div>
      <span class="info-label">Coordinates </span>
      <span class="info-value">X: ${this.x}, Y: ${this.y}</span>
      <br>
      <span class="info-label">Terrain </span>
      <span class="info-value">${this.terrain}</span>
      <br>
    `;

    if (this.#edgeSlots.hasProps()) {
      html += `
        <span class="info-label">Props </span>
        <span class="info-value">${this.#edgeSlots.propCount()}</span>
        <br>
      `;
    }

    if (this.building) {
      html += this.building.toHTML();
    }

    return html;
  }
}
