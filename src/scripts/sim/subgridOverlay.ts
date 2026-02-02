import * as THREE from 'three';
import { SUB_TILES_PER_TILE } from './subgrid';

const VALID_COLOR = 0x44ff44;   // Green for placeable
const INVALID_COLOR = 0xff4444; // Red for occupied
const GRID_LINE_COLOR = 0xffffff;
const GRID_LINE_OPACITY = 0.3;
const CELL_OPACITY = 0.4;
const CELL_HEIGHT = 0.05; // Slightly above ground

/**
 * Visual overlay showing sub-grid cells and placement validity
 */
export class SubGridOverlay extends THREE.Group {
  private cellMeshes: THREE.Mesh[][] = [];
  private gridLines: THREE.LineSegments | null = null;
  private cellGeometry: THREE.PlaneGeometry;
  private validMaterial: THREE.MeshBasicMaterial;
  private invalidMaterial: THREE.MeshBasicMaterial;
  private neutralMaterial: THREE.MeshBasicMaterial;

  // How many tiles to show the overlay for (around the cursor)
  private viewRadius = 2;

  constructor() {
    super();
    this.name = 'SubGridOverlay';

    // Create shared geometry and materials
    const cellSize = 1 / SUB_TILES_PER_TILE;
    this.cellGeometry = new THREE.PlaneGeometry(cellSize * 0.9, cellSize * 0.9);
    this.cellGeometry.rotateX(-Math.PI / 2); // Lay flat

    this.validMaterial = new THREE.MeshBasicMaterial({
      color: VALID_COLOR,
      transparent: true,
      opacity: CELL_OPACITY,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.invalidMaterial = new THREE.MeshBasicMaterial({
      color: INVALID_COLOR,
      transparent: true,
      opacity: CELL_OPACITY,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.neutralMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Create grid lines
    this.createGridLines();

    // Create cell meshes for a local area
    this.createCellMeshes();

    // Start hidden
    this.visible = false;
  }

  private createGridLines(): void {
    const tilesShown = this.viewRadius * 2 + 1;
    const totalSize = tilesShown; // In tile units
    const points: THREE.Vector3[] = [];

    // Create grid lines for the viewing area
    for (let i = 0; i <= tilesShown * SUB_TILES_PER_TILE; i++) {
      const pos = i / SUB_TILES_PER_TILE;
      // Horizontal lines
      points.push(new THREE.Vector3(0, CELL_HEIGHT, pos));
      points.push(new THREE.Vector3(totalSize, CELL_HEIGHT, pos));
      // Vertical lines
      points.push(new THREE.Vector3(pos, CELL_HEIGHT, 0));
      points.push(new THREE.Vector3(pos, CELL_HEIGHT, totalSize));
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: GRID_LINE_COLOR,
      transparent: true,
      opacity: GRID_LINE_OPACITY,
      depthWrite: false,
    });

    this.gridLines = new THREE.LineSegments(geometry, material);
    this.gridLines.position.set(-this.viewRadius, 0, -this.viewRadius);
    this.add(this.gridLines);
  }

  private createCellMeshes(): void {
    const tilesShown = this.viewRadius * 2 + 1;
    const cellsPerSide = tilesShown * SUB_TILES_PER_TILE;
    const cellSize = 1 / SUB_TILES_PER_TILE;

    for (let x = 0; x < cellsPerSide; x++) {
      this.cellMeshes[x] = [];
      for (let y = 0; y < cellsPerSide; y++) {
        const mesh = new THREE.Mesh(this.cellGeometry, this.neutralMaterial);
        mesh.position.set(
          (x + 0.5) * cellSize - this.viewRadius,
          CELL_HEIGHT,
          (y + 0.5) * cellSize - this.viewRadius
        );
        mesh.visible = false;
        this.add(mesh);
        this.cellMeshes[x][y] = mesh;
      }
    }
  }

  /**
   * Update the overlay position and show footprint
   * @param centerX World X position to center on (tile coords)
   * @param centerZ World Z position to center on (tile coords)
   * @param footprint Array of sub-tiles with their validity
   * @param originSubX The origin sub-tile X of the footprint
   * @param originSubY The origin sub-tile Y of the footprint
   */
  update(
    centerX: number,
    centerZ: number,
    footprint: { subX: number; subY: number; canPlace: boolean }[]
  ): void {
    // Position overlay centered on the hovered tile
    const tileX = Math.floor(centerX);
    const tileZ = Math.floor(centerZ);
    this.position.set(tileX, 0, tileZ);

    // Reset all cells to hidden
    const tilesShown = this.viewRadius * 2 + 1;
    const cellsPerSide = tilesShown * SUB_TILES_PER_TILE;
    for (let x = 0; x < cellsPerSide; x++) {
      for (let y = 0; y < cellsPerSide; y++) {
        this.cellMeshes[x][y].visible = false;
      }
    }

    // Calculate the sub-tile offset for centering
    const centerSubX = tileX * SUB_TILES_PER_TILE;
    const centerSubZ = tileZ * SUB_TILES_PER_TILE;
    const offsetSubX = centerSubX - this.viewRadius * SUB_TILES_PER_TILE;
    const offsetSubZ = centerSubZ - this.viewRadius * SUB_TILES_PER_TILE;

    // Highlight footprint cells
    for (const cell of footprint) {
      const localX = cell.subX - offsetSubX;
      const localY = cell.subY - offsetSubZ;

      if (localX >= 0 && localX < cellsPerSide && localY >= 0 && localY < cellsPerSide) {
        const mesh = this.cellMeshes[localX][localY];
        mesh.visible = true;
        mesh.material = cell.canPlace ? this.validMaterial : this.invalidMaterial;
      }
    }

    this.visible = true;
  }

  /**
   * Hide the overlay
   */
  hide(): void {
    this.visible = false;
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.cellGeometry.dispose();
    this.validMaterial.dispose();
    this.invalidMaterial.dispose();
    this.neutralMaterial.dispose();
    if (this.gridLines) {
      (this.gridLines.geometry as THREE.BufferGeometry).dispose();
      (this.gridLines.material as THREE.Material).dispose();
    }
  }
}
