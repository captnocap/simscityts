import models from '../assets/models';
import { modelDimensions } from '../assets/assetManager';

/**
 * Sub-grid system for precise placement
 *
 * Each tile (30×30 model units) is divided into 9×9 sub-tiles
 * Sub-tile = ~3.33 model units = 1/9 of a tile
 */

export const SUB_TILES_PER_TILE = 9;
export const MODEL_UNITS_PER_TILE = 30;
export const MODEL_UNITS_PER_SUBTILE = MODEL_UNITS_PER_TILE / SUB_TILES_PER_TILE; // ~3.33

/**
 * Calculate the sub-tile footprint for a model
 * Returns width and depth in sub-tiles (rounded up)
 */
export function getModelSubTileSize(modelName: string): { width: number; depth: number } {
  const meta = models[modelName];
  if (!meta) {
    return { width: SUB_TILES_PER_TILE, depth: SUB_TILES_PER_TILE }; // Default to 1 tile
  }

  const scale = meta.scale ?? 1;

  // Get actual raw dimensions from loaded GLB (if available)
  const dims = modelDimensions[modelName];
  if (dims) {
    // Use real dimensions: apply scale and convert to sub-tiles
    // finalSize = rawSize * (scale / 30), then convert to sub-tiles
    const scaledWidth = dims.width * scale / MODEL_UNITS_PER_TILE; // In tiles
    const scaledDepth = dims.depth * scale / MODEL_UNITS_PER_TILE; // In tiles

    const subTileWidth = Math.ceil(scaledWidth * SUB_TILES_PER_TILE);
    const subTileDepth = Math.ceil(scaledDepth * SUB_TILES_PER_TILE);

    return {
      width: Math.max(1, subTileWidth),
      depth: Math.max(1, subTileDepth),
    };
  }

  // Fallback: use metadata width/depth (in tiles) if no raw dimensions available
  const tileWidth = meta.width ?? 1;
  const tileDepth = meta.depth ?? 1;

  return {
    width: tileWidth * SUB_TILES_PER_TILE,
    depth: tileDepth * SUB_TILES_PER_TILE,
  };
}

/**
 * Convert sub-tile coordinates to tile coordinates
 */
export function subTileToTile(subX: number, subY: number): { tileX: number; tileY: number; localX: number; localY: number } {
  const tileX = Math.floor(subX / SUB_TILES_PER_TILE);
  const tileY = Math.floor(subY / SUB_TILES_PER_TILE);
  const localX = subX % SUB_TILES_PER_TILE;
  const localY = subY % SUB_TILES_PER_TILE;

  return { tileX, tileY, localX, localY };
}

/**
 * Convert tile + local coordinates to global sub-tile coordinates
 */
export function tileToSubTile(tileX: number, tileY: number, localX: number = 0, localY: number = 0): { subX: number; subY: number } {
  return {
    subX: tileX * SUB_TILES_PER_TILE + localX,
    subY: tileY * SUB_TILES_PER_TILE + localY,
  };
}

/**
 * Convert world position to sub-tile coordinates
 */
export function worldToSubTile(worldX: number, worldZ: number): { subX: number; subY: number } {
  // World coords are in tiles (0-48), convert to sub-tiles
  const subX = Math.floor(worldX * SUB_TILES_PER_TILE);
  const subY = Math.floor(worldZ * SUB_TILES_PER_TILE);

  return { subX, subY };
}

/**
 * Convert sub-tile to world position (center of sub-tile)
 */
export function subTileToWorld(subX: number, subY: number): { worldX: number; worldZ: number } {
  return {
    worldX: (subX + 0.5) / SUB_TILES_PER_TILE,
    worldZ: (subY + 0.5) / SUB_TILES_PER_TILE,
  };
}

/**
 * Manages sub-tile occupancy for a single tile (9×9 grid)
 */
export class TileSubGrid {
  // 9×9 grid, each cell stores the ID of what occupies it (or null)
  private grid: (string | null)[][] = [];

  constructor() {
    this.clear();
  }

  clear(): void {
    this.grid = [];
    for (let x = 0; x < SUB_TILES_PER_TILE; x++) {
      this.grid[x] = new Array(SUB_TILES_PER_TILE).fill(null);
    }
  }

  /**
   * Check if a footprint is available
   */
  canPlace(localX: number, localY: number, width: number, depth: number): boolean {
    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < depth; dy++) {
        const x = localX + dx;
        const y = localY + dy;

        // Out of bounds for this tile
        if (x < 0 || x >= SUB_TILES_PER_TILE || y < 0 || y >= SUB_TILES_PER_TILE) {
          return false; // Would need to check adjacent tiles
        }

        if (this.grid[x][y] !== null) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Check if a single sub-tile is occupied
   */
  isOccupied(localX: number, localY: number): boolean {
    if (localX < 0 || localX >= SUB_TILES_PER_TILE || localY < 0 || localY >= SUB_TILES_PER_TILE) {
      return true; // Treat out of bounds as occupied
    }
    return this.grid[localX][localY] !== null;
  }

  /**
   * Get what occupies a sub-tile
   */
  getOccupant(localX: number, localY: number): string | null {
    if (localX < 0 || localX >= SUB_TILES_PER_TILE || localY < 0 || localY >= SUB_TILES_PER_TILE) {
      return null;
    }
    return this.grid[localX][localY];
  }

  /**
   * Mark sub-tiles as occupied
   */
  occupy(localX: number, localY: number, width: number, depth: number, occupantId: string): boolean {
    if (!this.canPlace(localX, localY, width, depth)) {
      return false;
    }

    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < depth; dy++) {
        this.grid[localX + dx][localY + dy] = occupantId;
      }
    }
    return true;
  }

  /**
   * Clear sub-tiles occupied by a specific occupant
   */
  vacate(occupantId: string): void {
    for (let x = 0; x < SUB_TILES_PER_TILE; x++) {
      for (let y = 0; y < SUB_TILES_PER_TILE; y++) {
        if (this.grid[x][y] === occupantId) {
          this.grid[x][y] = null;
        }
      }
    }
  }

  /**
   * Check if the entire tile is empty
   */
  isEmpty(): boolean {
    for (let x = 0; x < SUB_TILES_PER_TILE; x++) {
      for (let y = 0; y < SUB_TILES_PER_TILE; y++) {
        if (this.grid[x][y] !== null) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Get occupancy as a flat array (for debugging/visualization)
   */
  getOccupancy(): (string | null)[][] {
    return this.grid.map(row => [...row]);
  }
}
