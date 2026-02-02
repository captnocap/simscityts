import * as THREE from 'three';
import { BuildingType } from './buildings/buildingType';
import { createBuilding } from './buildings/buildingFactory';
import { Tile } from './tile';
import { VehicleGraph } from './vehicles/vehicleGraph';
import { PowerService } from './services/power';
import type { SimService } from './services/simService';
import { getModelSize } from '../assets/models';
import { Prop, EdgeDirection, SLOTS_PER_EDGE } from './props/prop';
import { CitySubGrid } from './citySubGrid';
import { worldToSubTile, subTileToTile, getModelSubTileSize, subTileToWorld, SUB_TILES_PER_TILE } from './subgrid';

export class City extends THREE.Group {
  debugMeshes = new THREE.Group();
  root = new THREE.Group();
  services: SimService[] = [];
  size: number;
  simTime = 0;
  tiles: Tile[][] = [];
  vehicleGraph: VehicleGraph;
  subGrid: CitySubGrid;

  constructor(size: number, name = 'My City') {
    super();

    this.name = name;
    this.size = size;

    this.add(this.debugMeshes);
    this.add(this.root);

    this.tiles = [];
    for (let x = 0; x < this.size; x++) {
      const column: Tile[] = [];
      for (let y = 0; y < this.size; y++) {
        const tile = new Tile(x, y);
        tile.refreshView(this);
        this.root.add(tile);
        column.push(tile);
      }
      this.tiles.push(column);
    }

    this.services = [];
    this.services.push(new PowerService());

    this.vehicleGraph = new VehicleGraph(this.size);
    this.debugMeshes.add(this.vehicleGraph);

    // Sub-grid for precise placement
    this.subGrid = new CitySubGrid(this.size);
  }

  get population(): number {
    let population = 0;
    for (let x = 0; x < this.size; x++) {
      for (let y = 0; y < this.size; y++) {
        const tile = this.getTile(x, y);
        // Only count on origin tiles to avoid double-counting multi-tile buildings
        if (tile?.isOriginTile) {
          const building = tile?.building as { residents?: { count: number } };
          population += building?.residents?.count ?? 0;
        }
      }
    }
    return population;
  }

  getTile(x: number, y: number): Tile | null {
    if (
      x === undefined ||
      y === undefined ||
      x < 0 ||
      y < 0 ||
      x >= this.size ||
      y >= this.size
    ) {
      return null;
    } else {
      return this.tiles[x][y];
    }
  }

  simulate(steps = 1): void {
    let count = 0;
    while (count++ < steps) {
      this.services.forEach((service) => service.simulate(this));

      for (let x = 0; x < this.size; x++) {
        for (let y = 0; y < this.size; y++) {
          this.getTile(x, y)?.simulate(this);
        }
      }
    }
    this.simTime++;
  }

  placeBuilding(x: number, y: number, buildingType: string): void {
    // Get building size from model metadata
    const { width, depth } = getModelSize(buildingType);

    // Check if ALL tiles in footprint are available
    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < depth; dy++) {
        const tile = this.getTile(x + dx, y + dy);
        if (!tile || tile.building) {
          return; // Can't place - tile unavailable or occupied
        }
      }
    }

    // Create the building
    const building = createBuilding(x, y, buildingType);
    if (!building) return;

    // Set building size and origin
    building.width = width;
    building.depth = depth;
    building.originX = x;
    building.originY = y;

    // Place building on all tiles in footprint
    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < depth; dy++) {
        const tile = this.getTile(x + dx, y + dy)!;
        tile.setBuilding(building, dx === 0 && dy === 0); // Only origin tile "owns" the mesh
        tile.refreshView(this);
      }
    }

    // Refresh neighboring tiles (around the entire footprint)
    for (let dx = -1; dx <= width; dx++) {
      this.getTile(x + dx, y - 1)?.refreshView(this);
      this.getTile(x + dx, y + depth)?.refreshView(this);
    }
    for (let dy = 0; dy < depth; dy++) {
      this.getTile(x - 1, y + dy)?.refreshView(this);
      this.getTile(x + width, y + dy)?.refreshView(this);
    }

    // Handle roads
    if (building.type === BuildingType.road || building.type === BuildingType.mainRoad) {
      this.vehicleGraph.updateTile(x, y, building as any);
    }
  }

  // ============================================
  // Sub-grid placement system
  // ============================================

  /**
   * Convert world coordinates to sub-tile coordinates
   */
  worldToSubTile(worldX: number, worldZ: number): { subX: number; subY: number } {
    return worldToSubTile(worldX, worldZ);
  }

  /**
   * Get the sub-tile footprint for a model at given sub-tile coordinates
   * Returns array of sub-tiles with their placement validity
   */
  getModelFootprint(subX: number, subY: number, modelName: string): { subX: number; subY: number; canPlace: boolean }[] {
    const { width: subWidth, depth: subDepth } = getModelSubTileSize(modelName);

    // Snap placement to prevent unnecessary tile boundary straddling (same as placeAtSubTile)
    const isFullTileBuilding = subWidth >= SUB_TILES_PER_TILE && subDepth >= SUB_TILES_PER_TILE;
    let placementSubX = subX;
    let placementSubY = subY;
    const { tileX: cursorTileX, tileY: cursorTileY } = subTileToTile(subX, subY);

    if (isFullTileBuilding) {
      placementSubX = cursorTileX * SUB_TILES_PER_TILE;
      placementSubY = cursorTileY * SUB_TILES_PER_TILE;
    } else {
      // Clamp within cursor's tile to avoid straddling
      const tileStartX = cursorTileX * SUB_TILES_PER_TILE;
      const tileStartY = cursorTileY * SUB_TILES_PER_TILE;
      const maxSubX = tileStartX + SUB_TILES_PER_TILE - subWidth;
      const maxSubY = tileStartY + SUB_TILES_PER_TILE - subDepth;
      placementSubX = Math.max(tileStartX, Math.min(subX, maxSubX));
      placementSubY = Math.max(tileStartY, Math.min(subY, maxSubY));
    }

    // Get footprint from sub-grid, also checking tile occupancy
    const footprint: { subX: number; subY: number; canPlace: boolean }[] = [];
    for (let dx = 0; dx < subWidth; dx++) {
      for (let dy = 0; dy < subDepth; dy++) {
        const sx = placementSubX + dx;
        const sy = placementSubY + dy;

        // Check both sub-grid and tile occupancy
        const subGridFree = !this.subGrid.isOccupied(sx, sy);
        const { tileX, tileY } = subTileToTile(sx, sy);
        const tile = this.getTile(tileX, tileY);
        const tileFree = tile && !tile.building;

        footprint.push({
          subX: sx,
          subY: sy,
          canPlace: subGridFree && tileFree,
        });
      }
    }

    return footprint;
  }

  /**
   * Get the actual tile placement info for a model (snapped position and tile dimensions)
   * This is used for consistent tile highlighting in preview
   */
  getPlacementTiles(subX: number, subY: number, modelName: string): {
    originTileX: number;
    originTileY: number;
    tilesWide: number;
    tilesDeep: number;
    canPlace: boolean;
  } {
    const { width: subWidth, depth: subDepth } = getModelSubTileSize(modelName);

    // Snap placement to prevent unnecessary tile boundary straddling (same as placeAtSubTile)
    const isFullTileBuilding = subWidth >= SUB_TILES_PER_TILE && subDepth >= SUB_TILES_PER_TILE;
    let placementSubX = subX;
    let placementSubY = subY;
    const { tileX: cursorTileX, tileY: cursorTileY } = subTileToTile(subX, subY);

    if (isFullTileBuilding) {
      placementSubX = cursorTileX * SUB_TILES_PER_TILE;
      placementSubY = cursorTileY * SUB_TILES_PER_TILE;
    } else {
      // Clamp within cursor's tile to avoid straddling
      const tileStartX = cursorTileX * SUB_TILES_PER_TILE;
      const tileStartY = cursorTileY * SUB_TILES_PER_TILE;
      const maxSubX = tileStartX + SUB_TILES_PER_TILE - subWidth;
      const maxSubY = tileStartY + SUB_TILES_PER_TILE - subDepth;
      placementSubX = Math.max(tileStartX, Math.min(subX, maxSubX));
      placementSubY = Math.max(tileStartY, Math.min(subY, maxSubY));
    }

    const { tileX, tileY } = subTileToTile(placementSubX, placementSubY);

    // For clamped buildings, they stay within one tile
    // For full-tile buildings, calculate tiles spanned
    const tilesWide = isFullTileBuilding
      ? Math.ceil(subWidth / SUB_TILES_PER_TILE)
      : 1; // Clamped buildings stay in one tile
    const tilesDeep = isFullTileBuilding
      ? Math.ceil(subDepth / SUB_TILES_PER_TILE)
      : 1;

    // Check if placement is valid
    let canPlace = this.subGrid.canPlace(placementSubX, placementSubY, subWidth, subDepth);
    if (canPlace) {
      for (let dx = 0; dx < tilesWide && canPlace; dx++) {
        for (let dy = 0; dy < tilesDeep && canPlace; dy++) {
          const tile = this.getTile(tileX + dx, tileY + dy);
          if (!tile || tile.building) {
            canPlace = false;
          }
        }
      }
    }

    return { originTileX: tileX, originTileY: tileY, tilesWide, tilesDeep, canPlace };
  }

  /**
   * Check if a model can be placed at sub-tile coordinates
   */
  canPlaceAtSubTile(subX: number, subY: number, modelName: string): boolean {
    return this.subGrid.canPlaceModel(subX, subY, modelName);
  }

  /**
   * Place a building/prop at sub-tile coordinates
   */
  placeAtSubTile(subX: number, subY: number, modelName: string): boolean {
    const { width: subWidth, depth: subDepth } = getModelSubTileSize(modelName);

    // Check if this is a full-tile building (9x9+ sub-tiles = 1+ tiles)
    const isFullTileBuilding = subWidth >= SUB_TILES_PER_TILE && subDepth >= SUB_TILES_PER_TILE;

    // Snap placement to prevent unnecessary tile boundary straddling
    let placementSubX = subX;
    let placementSubY = subY;
    const { tileX: cursorTileX, tileY: cursorTileY } = subTileToTile(subX, subY);

    if (isFullTileBuilding) {
      // Full-tile buildings snap to tile boundaries
      placementSubX = cursorTileX * SUB_TILES_PER_TILE;
      placementSubY = cursorTileY * SUB_TILES_PER_TILE;
    } else {
      // Smaller buildings: clamp within the cursor's tile to avoid straddling
      // Calculate the max sub-tile position that keeps the building within this tile
      const tileStartX = cursorTileX * SUB_TILES_PER_TILE;
      const tileStartY = cursorTileY * SUB_TILES_PER_TILE;
      const maxSubX = tileStartX + SUB_TILES_PER_TILE - subWidth;
      const maxSubY = tileStartY + SUB_TILES_PER_TILE - subDepth;

      // Clamp to keep within tile (but not below tile start)
      placementSubX = Math.max(tileStartX, Math.min(subX, maxSubX));
      placementSubY = Math.max(tileStartY, Math.min(subY, maxSubY));
    }

    // Check if we can place at the (possibly snapped) position (sub-grid check)
    if (!this.subGrid.canPlace(placementSubX, placementSubY, subWidth, subDepth)) {
      return false;
    }

    // Find the origin tile
    const { tileX, tileY } = subTileToTile(placementSubX, placementSubY);
    const originTile = this.getTile(tileX, tileY);
    if (!originTile) return false;

    // Calculate which tiles this building spans
    // Clamped buildings stay within one tile, full-tile buildings may span multiple
    const tilesWide = isFullTileBuilding
      ? Math.ceil(subWidth / SUB_TILES_PER_TILE)
      : 1; // Clamped to single tile
    const tilesDeep = isFullTileBuilding
      ? Math.ceil(subDepth / SUB_TILES_PER_TILE)
      : 1; // Clamped to single tile

    // Check tile-based occupancy using the ACTUAL tiles that will be occupied
    for (let dx = 0; dx < tilesWide; dx++) {
      for (let dy = 0; dy < tilesDeep; dy++) {
        const tile = this.getTile(tileX + dx, tileY + dy);
        if (!tile || tile.building) {
          return false; // Tile occupied or out of bounds
        }
      }
    }

    // Generate unique ID for this placement
    const placementId = `${modelName}-${placementSubX}-${placementSubY}-${Date.now()}`;

    // Mark sub-tiles as occupied
    this.subGrid.place(placementSubX, placementSubY, subWidth, subDepth, placementId);

    // Create the building/prop
    const building = createBuilding(tileX, tileY, modelName);
    if (!building) {
      // Rollback sub-grid occupation
      this.subGrid.vacate(placementId);
      return false;
    }

    // Store placement info
    building.placementId = placementId;
    building.subTileX = placementSubX;
    building.subTileY = placementSubY;
    building.subTileWidth = subWidth;
    building.subTileDepth = subDepth;

    building.width = tilesWide;
    building.depth = tilesDeep;
    building.originX = tileX;
    building.originY = tileY;

    // Position the building
    // Full-tile buildings stay centered at (0,0), props get offset to sub-tile position
    if (isFullTileBuilding) {
      building.position.x = 0;
      building.position.z = 0;
    } else {
      const localOffsetX = (placementSubX % SUB_TILES_PER_TILE) / SUB_TILES_PER_TILE;
      const localOffsetY = (placementSubY % SUB_TILES_PER_TILE) / SUB_TILES_PER_TILE;
      building.position.x = localOffsetX;
      building.position.z = localOffsetY;
    }

    // Place building on origin tile
    originTile.setBuilding(building, true);
    originTile.refreshView(this);

    // Mark other tiles that this building spans
    for (let tx = tileX; tx < tileX + tilesWide; tx++) {
      for (let ty = tileY; ty < tileY + tilesDeep; ty++) {
        if (tx === tileX && ty === tileY) continue; // Skip origin
        const tile = this.getTile(tx, ty);
        if (tile) {
          tile.setBuilding(building, false);
          tile.refreshView(this);
        }
      }
    }

    // Refresh neighboring tiles
    for (let dx = -1; dx <= tilesWide; dx++) {
      this.getTile(tileX + dx, tileY - 1)?.refreshView(this);
      this.getTile(tileX + dx, tileY + tilesDeep)?.refreshView(this);
    }
    for (let dy = 0; dy < tilesDeep; dy++) {
      this.getTile(tileX - 1, tileY + dy)?.refreshView(this);
      this.getTile(tileX + tilesWide, tileY + dy)?.refreshView(this);
    }

    // Handle roads
    if (building.type === BuildingType.road || building.type === BuildingType.mainRoad) {
      this.vehicleGraph.updateTile(tileX, tileY, building as any);
    }

    return true;
  }

  /**
   * Get sub-tile size for a model
   */
  getModelSubTileSize(modelName: string): { width: number; depth: number } {
    return getModelSubTileSize(modelName);
  }

  /**
   * Place a prop on a tile's edge at a specific slot
   * @param x Tile X coordinate
   * @param y Tile Y coordinate
   * @param edge Which edge of the tile to attach to
   * @param slotStart Which slot on the edge (0-8)
   * @param modelName The prop model name
   * @param userRotation Additional rotation (0-3 for 0/90/180/270 degrees)
   * @returns The placed prop, or null if placement failed
   */
  placeProp(
    x: number,
    y: number,
    edge: EdgeDirection,
    slotStart: number,
    modelName: string,
    userRotation: number = 0
  ): Prop | null {
    const tile = this.getTile(x, y);
    if (!tile) return null;

    // Create the prop
    const prop = new Prop(modelName);
    prop.setUserRotation(userRotation);

    // Find available slot (snaps to nearest if preferred is taken)
    const availableSlot = tile.findAvailableSlot(edge, slotStart, prop.slotsRequired);
    if (availableSlot === -1) {
      return null; // No space available
    }

    // Attach to tile
    if (!tile.attachProp(prop, edge, availableSlot)) {
      return null;
    }

    return prop;
  }

  /**
   * Calculate which edge and slot a world position corresponds to
   */
  getEdgeAndSlotFromPosition(
    tileX: number,
    tileY: number,
    worldX: number,
    worldZ: number
  ): { edge: EdgeDirection; slot: number } | null {
    const tile = this.getTile(tileX, tileY);
    if (!tile) return null;

    // Position within the tile (0 to 1)
    const localX = worldX - tileX;
    const localZ = worldZ - tileY;

    // Determine which edge is closest
    const distToNorth = localZ;
    const distToSouth = 1 - localZ;
    const distToWest = localX;
    const distToEast = 1 - localX;

    const minDist = Math.min(distToNorth, distToSouth, distToWest, distToEast);

    let edge: EdgeDirection;
    let slotPosition: number;

    if (minDist === distToNorth) {
      edge = 'north';
      slotPosition = localX; // 0 to 1 along the edge
    } else if (minDist === distToSouth) {
      edge = 'south';
      slotPosition = localX;
    } else if (minDist === distToWest) {
      edge = 'west';
      slotPosition = localZ;
    } else {
      edge = 'east';
      slotPosition = localZ;
    }

    // Convert position (0-1) to slot index (0-8)
    const slot = Math.floor(slotPosition * SLOTS_PER_EDGE);
    return { edge, slot: Math.min(slot, SLOTS_PER_EDGE - 1) };
  }

  // Bulk placement - defers all refreshes until the end
  async placeBuildingsBulk(
    placements: { x: number; y: number; type: string }[],
    onProgress?: (percent: number, phase: string) => void
  ): Promise<void> {
    const roads: { x: number; y: number; building: any }[] = [];
    const totalWork = placements.length + this.size * this.size;
    let workDone = 0;

    const yieldToUI = () => new Promise(resolve => requestAnimationFrame(resolve));

    // Phase 1: Create all buildings without any refreshes
    onProgress?.(0, 'Creating buildings...');
    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      const { width, depth } = getModelSize(p.type);

      // Check if ALL tiles in footprint are available
      let canPlace = true;
      for (let dx = 0; dx < width && canPlace; dx++) {
        for (let dy = 0; dy < depth && canPlace; dy++) {
          const tile = this.getTile(p.x + dx, p.y + dy);
          if (!tile || tile.building) {
            canPlace = false;
          }
        }
      }

      if (canPlace) {
        const building = createBuilding(p.x, p.y, p.type);
        if (building) {
          building.width = width;
          building.depth = depth;
          building.originX = p.x;
          building.originY = p.y;

          // Place building on all tiles in footprint
          for (let dx = 0; dx < width; dx++) {
            for (let dy = 0; dy < depth; dy++) {
              const tile = this.getTile(p.x + dx, p.y + dy)!;
              tile.setBuilding(building, dx === 0 && dy === 0);
            }
          }

          if (building.type === BuildingType.road || building.type === BuildingType.mainRoad) {
            roads.push({ x: p.x, y: p.y, building });
          }
        }
      }
      workDone++;

      // Yield every 200 items
      if (i % 200 === 0) {
        onProgress?.((workDone / totalWork) * 100, 'Creating buildings...');
        await yieldToUI();
      }
    }

    // Phase 2: Single refresh pass for all tiles
    onProgress?.(50, 'Rendering tiles...');
    let tileCount = 0;
    for (let x = 0; x < this.size; x++) {
      for (let y = 0; y < this.size; y++) {
        this.tiles[x][y].refreshView(this);
        workDone++;
        tileCount++;

        // Yield every 100 tiles
        if (tileCount % 100 === 0) {
          onProgress?.((workDone / totalWork) * 100, 'Rendering tiles...');
          await yieldToUI();
        }
      }
    }

    // Phase 3: Build vehicle graph for all roads at once
    onProgress?.(95, 'Building roads...');
    await yieldToUI();
    for (const road of roads) {
      this.vehicleGraph.updateTile(road.x, road.y, road.building);
    }

    onProgress?.(100, 'Done!');
  }

  bulldoze(x: number, y: number): void {
    const tile = this.getTile(x, y);
    if (!tile?.building) return;

    const building = tile.building;
    const { originX, originY, width, depth } = building;

    // Handle roads
    if (building.type === BuildingType.road || building.type === BuildingType.mainRoad) {
      this.vehicleGraph.updateTile(originX, originY, null);
    }

    // Clear all tiles in the building footprint
    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < depth; dy++) {
        const t = this.getTile(originX + dx, originY + dy);
        if (t) {
          t.setBuilding(null);
          t.refreshView(this);
        }
      }
    }

    // Refresh neighboring tiles (around the entire footprint)
    for (let dx = -1; dx <= width; dx++) {
      this.getTile(originX + dx, originY - 1)?.refreshView(this);
      this.getTile(originX + dx, originY + depth)?.refreshView(this);
    }
    for (let dy = 0; dy < depth; dy++) {
      this.getTile(originX - 1, originY + dy)?.refreshView(this);
      this.getTile(originX + width, originY + dy)?.refreshView(this);
    }
  }

  draw(): void {
    this.vehicleGraph.updateVehicles();
  }

  findTile(
    start: { x: number; y: number },
    filter: (tile: Tile) => boolean,
    maxDistance: number
  ): Tile | null {
    const startTile = this.getTile(start.x, start.y);
    if (!startTile) return null;

    const visited = new Set<string>();
    const tilesToSearch: Tile[] = [];

    tilesToSearch.push(startTile);
    visited.add(startTile.tileId);

    let head = 0;
    while (head < tilesToSearch.length) {
      const tile = tilesToSearch[head++];

      const distance = startTile.distanceTo(tile);
      if (distance > maxDistance) continue;

      if (filter(tile)) {
        return tile;
      }

      for (const neighbor of this.getTileNeighbors(tile.x, tile.y)) {
        if (!visited.has(neighbor.tileId)) {
          visited.add(neighbor.tileId);
          tilesToSearch.push(neighbor);
        }
      }
    }

    return null;
  }

  getTileNeighbors(x: number, y: number): Tile[] {
    const neighbors: Tile[] = [];

    if (x > 0) {
      const tile = this.getTile(x - 1, y);
      if (tile) neighbors.push(tile);
    }
    if (x < this.size - 1) {
      const tile = this.getTile(x + 1, y);
      if (tile) neighbors.push(tile);
    }
    if (y > 0) {
      const tile = this.getTile(x, y - 1);
      if (tile) neighbors.push(tile);
    }
    if (y < this.size - 1) {
      const tile = this.getTile(x, y + 1);
      if (tile) neighbors.push(tile);
    }

    return neighbors;
  }
}
