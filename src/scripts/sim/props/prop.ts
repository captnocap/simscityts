import * as THREE from 'three';
import { SimObject } from '../simObject';
import { getAssetManager } from '../../assets/assetManager';
import models from '../../assets/models';

// 9 slots per edge, tile is 30 units in model space
export const TILE_SIZE = 30;
export const SLOTS_PER_EDGE = 9;
export const SLOT_SIZE = TILE_SIZE / SLOTS_PER_EDGE; // ~3.33 units

export type EdgeDirection = 'north' | 'east' | 'south' | 'west';

export interface PropPlacement {
  tileX: number;
  tileY: number;
  edge: EdgeDirection;
  slotStart: number;  // 0-8, which slot along the edge
  rotation: number;   // Additional 90 degree rotations (0, 1, 2, 3)
}

/**
 * A prop is a small decorative object that attaches to the edge of a tile.
 * Props don't occupy full tiles - multiple can attach to the same tile's edges.
 */
export class Prop extends SimObject {
  readonly modelName: string;
  readonly modelWidth: number;
  readonly modelDepth: number;
  readonly modelHeight: number;
  readonly slotsRequired: number;
  readonly objectType = 'prop'; // Distinguish from buildings

  placement: PropPlacement | null = null;
  private userRotation: number = 0; // Extra rotation from user (0-3)

  constructor(modelName: string) {
    super();
    this.modelName = modelName;
    this.name = this.formatName(modelName);

    // Get dimensions from model metadata
    // Note: metadata width/depth are raw GLB units, need to apply scale
    const meta = models[modelName];
    const scale = meta?.scale ?? 1;
    const scaleFactor = scale / TILE_SIZE; // Same formula as assetManager

    if (meta) {
      // Convert raw dimensions to tile units
      this.modelWidth = (meta.width ?? TILE_SIZE) * scaleFactor;
      this.modelDepth = (meta.depth ?? TILE_SIZE) * scaleFactor;
      this.modelHeight = 1; // Not tracked, default
    } else {
      this.modelWidth = 1;
      this.modelDepth = 1;
      this.modelHeight = 1;
    }

    // Calculate slots needed based on the longer dimension (now in tile units)
    // Each tile edge = 1 unit = 9 slots, so each slot = 1/9 tile units
    const alongEdge = Math.max(this.modelWidth, this.modelDepth);
    this.slotsRequired = Math.max(1, Math.ceil(alongEdge * SLOTS_PER_EDGE));
  }

  private formatName(modelName: string): string {
    return modelName
      .split('-')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  /**
   * Attach this prop to a tile edge at a specific slot
   */
  attachToEdge(tileX: number, tileY: number, edge: EdgeDirection, slotStart: number): void {
    this.placement = {
      tileX,
      tileY,
      edge,
      slotStart,
      rotation: this.userRotation
    };
    this.updateTransform();
  }

  /**
   * Calculate world position and rotation based on placement
   */
  private updateTransform(): void {
    if (!this.placement) return;

    const { tileX, tileY, edge, slotStart, rotation } = this.placement;

    // Calculate position along the edge (slot 4 = center)
    const slotPosition = slotStart + (this.slotsRequired - 1) / 2;
    const normalizedSlotOffset = (slotPosition - 4) / SLOTS_PER_EDGE;

    // Depth offset - prop sits just outside the tile edge
    // modelWidth/modelDepth are already in tile units, so use directly
    const propDepth = Math.min(this.modelWidth, this.modelDepth);
    const depthNormalized = propDepth / 2;

    // Calculate world position based on edge
    let worldX = tileX;
    let worldZ = tileY;
    let baseRotation = 0;

    switch (edge) {
      case 'north':
        worldX += 0.5 + normalizedSlotOffset;
        worldZ += depthNormalized; // Just north of tile's north edge
        baseRotation = Math.PI; // Face outward (north)
        break;
      case 'south':
        worldX += 0.5 + normalizedSlotOffset;
        worldZ += 1 - depthNormalized; // Just south of tile's south edge
        baseRotation = 0; // Face outward (south)
        break;
      case 'east':
        worldX += 1 - depthNormalized;
        worldZ += 0.5 + normalizedSlotOffset;
        baseRotation = -Math.PI / 2; // Face outward (east)
        break;
      case 'west':
        worldX += depthNormalized;
        worldZ += 0.5 + normalizedSlotOffset;
        baseRotation = Math.PI / 2; // Face outward (west)
        break;
    }

    // Apply user's extra rotation
    const totalRotation = baseRotation + (rotation * Math.PI / 2);

    this.position.set(worldX, 0, worldZ);
    this.rotation.set(0, totalRotation, 0);
  }

  /**
   * Rotate the prop by 90 degrees (user adjustment)
   */
  rotate90(): void {
    this.userRotation = (this.userRotation + 1) % 4;
    if (this.placement) {
      this.placement.rotation = this.userRotation;
      this.updateTransform();
    }
  }

  /**
   * Get the current user rotation (0-3, representing 0/90/180/270 degrees)
   */
  getUserRotation(): number {
    return this.userRotation;
  }

  /**
   * Set user rotation directly
   */
  setUserRotation(rot: number): void {
    this.userRotation = rot % 4;
    if (this.placement) {
      this.placement.rotation = this.userRotation;
      this.updateTransform();
    }
  }

  refreshView(): void {
    const mesh = getAssetManager().getModel(this.modelName, this);
    if (mesh) {
      this.setMesh(mesh);
    }
  }

  toHTML(): string {
    const widthStr = this.modelWidth.toFixed(1);
    const depthStr = this.modelDepth.toFixed(1);

    let html = '<div class="info-heading">Prop</div>';
    html += '<span class="info-label">Name </span>';
    html += '<span class="info-value">' + this.name + '</span><br>';
    html += '<span class="info-label">Model </span>';
    html += '<span class="info-value">' + this.modelName + '</span><br>';
    html += '<span class="info-label">Size </span>';
    html += '<span class="info-value">' + widthStr + ' x ' + depthStr + '</span><br>';
    html += '<span class="info-label">Slots </span>';
    html += '<span class="info-value">' + this.slotsRequired + '</span>';

    return html;
  }

  dispose(): void {
    super.dispose();
  }
}
