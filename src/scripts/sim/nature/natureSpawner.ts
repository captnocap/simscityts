import { Prop } from '../props/prop';
import type { Tile } from '../tile';

// Tree types by biome
const TEMPERATE_TREES = [
  'tree-oak',
  'tree-birch',
  'tree-birch-tall',
  'tree-beech',
  'tree-lime',
  'tree-poplar',
  'tree-old',
  'tree-round',
  'tree-tall',
  'tree-forest',
  'tree',
];

const CONIFER_TREES = [
  'tree-conifer',
  'tree-fir',
  'tree-spruce',
];

const DESERT_VEGETATION = [
  'tree-dead',
  'tree-dry',
  'cactus-big',
  'cactus-medium',
];

const TROPICAL_TREES = [
  'palm',
  'palm-round',
  'palm-small',
];

const SHRUBS = [
  'shrub',
  'shrub-round',
];

const GRASS_TYPES = [
  'grass-basic',
  'grass-clumb',
  'grass-long',
  'grass-tall',
  'grass-plant',
];

const ROCKS = [
  'rock-pillar',
  'rock-sharp',
  'rock-terrasse',
  'rocks-small',
];

const SMALL_STONES = [
  'stone-diamond',
  'stone-flat',
  'stone-oval',
  'stone-pointy',
  'stone-round',
  'stone-small',
];

const DECORATIVE_TREES = [
  'tree-bonsai',
  'tree-pot',
  'tree-square',
  'tree-elipse',
  'tree-little',
];

export type BiomeType = 'temperate' | 'conifer' | 'desert' | 'tropical' | 'mixed';

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomOffset(range: number): number {
  return (Math.random() - 0.5) * range;
}

export class NatureSpawner {
  /**
   * Spawn a random tree on a tile based on biome
   */
  static spawnTree(tile: Tile, biome: BiomeType = 'temperate'): Prop | null {
    if (tile.building) return null;

    let trees: string[];
    switch (biome) {
      case 'desert':
        trees = DESERT_VEGETATION;
        break;
      case 'tropical':
        trees = TROPICAL_TREES;
        break;
      case 'conifer':
        trees = CONIFER_TREES;
        break;
      case 'mixed':
        trees = [...TEMPERATE_TREES, ...CONIFER_TREES];
        break;
      default:
        trees = TEMPERATE_TREES;
    }

    const treeType = randomItem(trees);
    const offsetX = randomOffset(0.3);
    const offsetZ = randomOffset(0.3);
    const rotation = Math.random() * 360;

    const prop = new Prop(treeType);
    tile.addFreeProp(prop, offsetX, offsetZ, rotation);
    return prop;
  }

  /**
   * Spawn a shrub on a tile
   */
  static spawnShrub(tile: Tile): Prop | null {
    if (tile.building) return null;

    const shrubType = randomItem(SHRUBS);
    const offsetX = randomOffset(0.4);
    const offsetZ = randomOffset(0.4);
    const rotation = Math.random() * 360;

    const prop = new Prop(shrubType);
    tile.addFreeProp(prop, offsetX, offsetZ, rotation);
    return prop;
  }

  /**
   * Spawn grass clumps on a tile
   */
  static spawnGrass(tile: Tile, count = 1): Prop[] {
    if (tile.building) return [];

    const props: Prop[] = [];
    for (let i = 0; i < count; i++) {
      const grassType = randomItem(GRASS_TYPES);
      const offsetX = randomOffset(0.5);
      const offsetZ = randomOffset(0.5);
      const rotation = Math.random() * 360;

      const prop = new Prop(grassType);
      tile.addFreeProp(prop, offsetX, offsetZ, rotation);
      props.push(prop);
    }
    return props;
  }

  /**
   * Spawn rocks on a tile
   */
  static spawnRock(tile: Tile, small = false): Prop | null {
    if (tile.building) return null;

    const rocks = small ? SMALL_STONES : ROCKS;
    const rockType = randomItem(rocks);
    const offsetX = randomOffset(0.3);
    const offsetZ = randomOffset(0.3);
    const rotation = Math.random() * 360;

    const prop = new Prop(rockType);
    tile.addFreeProp(prop, offsetX, offsetZ, rotation);
    return prop;
  }

  /**
   * Spawn a decorative tree (for parks/urban areas)
   */
  static spawnDecorativeTree(tile: Tile): Prop | null {
    if (tile.building) return null;

    const treeType = randomItem(DECORATIVE_TREES);
    const offsetX = randomOffset(0.2);
    const offsetZ = randomOffset(0.2);
    const rotation = Math.random() * 360;

    const prop = new Prop(treeType);
    tile.addFreeProp(prop, offsetX, offsetZ, rotation);
    return prop;
  }

  /**
   * Fill a tile with natural elements based on terrain type
   */
  static fillTileWithNature(tile: Tile, density = 0.3, biome: BiomeType = 'temperate'): void {
    if (tile.building) return;
    if (Math.random() > density) return;

    // Decide what to spawn
    const roll = Math.random();

    if (roll < 0.5) {
      // Tree
      this.spawnTree(tile, biome);
    } else if (roll < 0.7) {
      // Shrub
      this.spawnShrub(tile);
    } else if (roll < 0.9) {
      // Grass
      this.spawnGrass(tile, Math.floor(Math.random() * 3) + 1);
    } else {
      // Rock
      this.spawnRock(tile, Math.random() > 0.5);
    }
  }
}
