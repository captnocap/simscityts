import type { City } from './city';
import type { GameUI } from '../ui';
import { NatureSpawner, type BiomeType } from './nature/natureSpawner';

// Use window.ui to ensure we use the same instance as the HTML onclick handlers
const getUI = (): GameUI => (window as any).ui;

interface BuildingPlacement {
  x: number;
  y: number;
  type: string;
}

export class CityGenerator {
  static async generate(city: City, onComplete?: () => void): Promise<void> {
    try {
      getUI().setProgress(0, 'Fetching city data...');
      const response = await fetch(`/api/generate?size=${city.size}`);
      const placements: BuildingPlacement[] = await response.json();

      console.log(`Received ${placements.length} placements from server`);

      await this.executePlacements(city, placements, onComplete);
    } catch (error) {
      console.error('Failed to fetch from API, falling back to local generation:', error);
      getUI().setProgress(0, 'Generating locally...');
      const placements = this.generateLocal(city.size);
      await this.executePlacements(city, placements, onComplete);
    }
  }

  private static async executePlacements(
    city: City,
    placements: BuildingPlacement[],
    onComplete?: () => void
  ): Promise<void> {
    // Use bulk placement with progress reporting
    await city.placeBuildingsBulk(placements, (percent, phase) => {
      // Scale progress to 0-80% for buildings
      getUI().setProgress(percent * 0.8, phase);
    });

    // Add nature to empty tiles (80-100%)
    await this.spawnNature(city);

    onComplete?.();
  }

  private static async spawnNature(city: City): Promise<void> {
    const yieldToUI = () => new Promise(resolve => requestAnimationFrame(resolve));
    const biome: BiomeType = 'temperate';
    const density = 0.15; // 15% chance of nature on empty tiles

    let processed = 0;
    const total = city.size * city.size;

    getUI().setProgress(80, 'Adding nature...');

    for (let x = 0; x < city.size; x++) {
      for (let y = 0; y < city.size; y++) {
        const tile = city.getTile(x, y);
        if (tile && !tile.building && tile.terrain === 'grass') {
          NatureSpawner.fillTileWithNature(tile, density, biome);
        }
        processed++;

        // Yield every 100 tiles
        if (processed % 100 === 0) {
          getUI().setProgress(80 + (processed / total) * 20, 'Adding nature...');
          await yieldToUI();
        }
      }
    }

    getUI().setProgress(100, 'Done!');
  }

  // Fallback local generation if API unavailable
  private static generateLocal(size: number): BuildingPlacement[] {
    const placements: BuildingPlacement[] = [];
    const occupied = new Set<string>();
    const roads = new Set<string>();

    const key = (x: number, y: number) => `${x},${y}`;
    const inBounds = (x: number, y: number) => x >= 0 && x < size && y >= 0 && y < size;

    // Simple grid fallback
    for (let x = 0; x < size; x += 6) {
      for (let y = 0; y < size; y++) {
        if (inBounds(x, y)) {
          roads.add(key(x, y));
          occupied.add(key(x, y));
          placements.push({ x, y, type: 'road' });
        }
      }
    }
    for (let y = 0; y < size; y += 6) {
      for (let x = 0; x < size; x++) {
        const k = key(x, y);
        if (inBounds(x, y) && !occupied.has(k)) {
          roads.add(k);
          occupied.add(k);
          placements.push({ x, y, type: 'road' });
        }
      }
    }

    let buildingCount = 0;
    for (let x = 0; x < size; x++) {
      for (let y = 0; y < size; y++) {
        const k = key(x, y);
        if (occupied.has(k)) continue;
        if (!roads.has(key(x-1,y)) && !roads.has(key(x+1,y)) &&
            !roads.has(key(x,y-1)) && !roads.has(key(x,y+1))) continue;

        const type = buildingCount % 9 === 0 ? 'power-plant' : 'residential';
        placements.push({ x, y, type });
        occupied.add(k);
        buildingCount++;
      }
    }

    return placements;
  }
}
