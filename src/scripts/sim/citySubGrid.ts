import {
  SUB_TILES_PER_TILE,
  TileSubGrid,
  subTileToTile,
  getModelSubTileSize,
  subTileToWorld,
} from './subgrid';

/**
 * City-wide sub-grid manager
 * Handles placement across multiple tiles
 */
export class CitySubGrid {
  private citySize: number; // In tiles
  private grids: TileSubGrid[][] = [];

  constructor(citySize: number) {
    this.citySize = citySize;

    // Create a TileSubGrid for each tile
    for (let x = 0; x < citySize; x++) {
      this.grids[x] = [];
      for (let y = 0; y < citySize; y++) {
        this.grids[x][y] = new TileSubGrid();
      }
    }
  }

  /**
   * Get the sub-grid for a specific tile
   */
  getTileGrid(tileX: number, tileY: number): TileSubGrid | null {
    if (tileX < 0 || tileX >= this.citySize || tileY < 0 || tileY >= this.citySize) {
      return null;
    }
    return this.grids[tileX][tileY];
  }

  /**
   * Check if a sub-tile is occupied (using global sub-tile coords)
   */
  isOccupied(subX: number, subY: number): boolean {
    const { tileX, tileY, localX, localY } = subTileToTile(subX, subY);
    const grid = this.getTileGrid(tileX, tileY);
    if (!grid) return true; // Out of city bounds = occupied
    return grid.isOccupied(localX, localY);
  }

  /**
   * Check if a footprint can be placed at global sub-tile coordinates
   */
  canPlace(subX: number, subY: number, widthSubTiles: number, depthSubTiles: number): boolean {
    for (let dx = 0; dx < widthSubTiles; dx++) {
      for (let dy = 0; dy < depthSubTiles; dy++) {
        if (this.isOccupied(subX + dx, subY + dy)) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Check if a model can be placed at global sub-tile coordinates
   */
  canPlaceModel(subX: number, subY: number, modelName: string): boolean {
    const { width, depth } = getModelSubTileSize(modelName);
    return this.canPlace(subX, subY, width, depth);
  }

  /**
   * Place an occupant at global sub-tile coordinates
   */
  place(subX: number, subY: number, widthSubTiles: number, depthSubTiles: number, occupantId: string): boolean {
    if (!this.canPlace(subX, subY, widthSubTiles, depthSubTiles)) {
      return false;
    }

    // Mark all sub-tiles as occupied
    for (let dx = 0; dx < widthSubTiles; dx++) {
      for (let dy = 0; dy < depthSubTiles; dy++) {
        const { tileX, tileY, localX, localY } = subTileToTile(subX + dx, subY + dy);
        const grid = this.getTileGrid(tileX, tileY);
        if (grid) {
          grid.occupy(localX, localY, 1, 1, occupantId);
        }
      }
    }
    return true;
  }

  /**
   * Place a model at global sub-tile coordinates
   */
  placeModel(subX: number, subY: number, modelName: string, occupantId: string): boolean {
    const { width, depth } = getModelSubTileSize(modelName);
    return this.place(subX, subY, width, depth, occupantId);
  }

  /**
   * Remove an occupant from all sub-tiles
   */
  vacate(occupantId: string): void {
    for (let x = 0; x < this.citySize; x++) {
      for (let y = 0; y < this.citySize; y++) {
        this.grids[x][y].vacate(occupantId);
      }
    }
  }

  /**
   * Get the footprint of a model in sub-tiles for preview highlighting
   */
  getFootprint(subX: number, subY: number, modelName: string): { subX: number; subY: number; canPlace: boolean }[] {
    const { width, depth } = getModelSubTileSize(modelName);
    const footprint: { subX: number; subY: number; canPlace: boolean }[] = [];

    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < depth; dy++) {
        const sx = subX + dx;
        const sy = subY + dy;
        footprint.push({
          subX: sx,
          subY: sy,
          canPlace: !this.isOccupied(sx, sy),
        });
      }
    }

    return footprint;
  }

  /**
   * Get world position for a sub-tile (center)
   */
  getWorldPosition(subX: number, subY: number): { x: number; z: number } {
    const { worldX, worldZ } = subTileToWorld(subX, subY);
    return { x: worldX, z: worldZ };
  }

  /**
   * Get the total sub-grid size
   */
  get totalSubTiles(): number {
    return this.citySize * SUB_TILES_PER_TILE;
  }
}
