type ZoneType = 'residential' | 'commercial' | 'industrial';

export interface BuildingPlacement {
  x: number;
  y: number;
  type: string;
}

export function generateCity(size: number): BuildingPlacement[] {
  const placements: BuildingPlacement[] = [];
  const occupied = new Set<string>();
  const roads = new Set<string>();
  const buildings = new Set<string>();

  const key = (x: number, y: number) => `${x},${y}`;
  const inBounds = (x: number, y: number) => x >= 0 && x < size && y >= 0 && y < size;

  const addRoad = (x: number, y: number) => {
    if (!inBounds(x, y)) return false;
    const k = key(x, y);
    if (occupied.has(k)) return false;
    roads.add(k);
    occupied.add(k);
    placements.push({ x, y, type: 'road' });
    return true;
  };

  const addBuilding = (x: number, y: number, type: string) => {
    if (!inBounds(x, y)) return false;
    const k = key(x, y);
    if (occupied.has(k)) return false;
    if (!roads.has(key(x-1, y)) && !roads.has(key(x+1, y)) &&
        !roads.has(key(x, y-1)) && !roads.has(key(x, y+1))) return false;
    buildings.add(k);
    occupied.add(k);
    placements.push({ x, y, type });
    return true;
  };

  const center = size / 2;
  const getZoneType = (x: number, y: number): ZoneType => {
    const dist = Math.abs(x - center) + Math.abs(y - center);
    if (dist < size * 0.25) return Math.random() < 0.7 ? 'commercial' : 'residential';
    if (dist > size * 0.5) return Math.random() < 0.4 ? 'industrial' : 'residential';
    const r = Math.random();
    if (r < 0.55) return 'residential';
    if (r < 0.8) return 'commercial';
    return 'industrial';
  };

  // Seed roads
  const seeds = [
    { x: Math.floor(size / 2), y: Math.floor(size / 2) },
    { x: Math.floor(size / 4), y: Math.floor(size / 4) },
    { x: Math.floor(size * 3 / 4), y: Math.floor(size / 4) },
    { x: Math.floor(size / 4), y: Math.floor(size * 3 / 4) },
    { x: Math.floor(size * 3 / 4), y: Math.floor(size * 3 / 4) },
  ];

  for (const seed of seeds) {
    addRoad(seed.x, seed.y);
  }

  let buildingsSinceLastPower = 0;
  const BUILDINGS_PER_POWER = 8;

  // Organic growth
  const iterations = size * size * 0.6;
  for (let i = 0; i < iterations; i++) {
    const roadArray = Array.from(roads);
    if (roadArray.length === 0) continue;

    const startRoad = roadArray[Math.floor(Math.random() * roadArray.length)];
    const [sx, sy] = startRoad.split(',').map(Number);

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const dir = dirs[Math.floor(Math.random() * dirs.length)];

    const roadLength = 3 + Math.floor(Math.random() * 4);
    let lastRoadX = sx;
    let lastRoadY = sy;

    for (let r = 1; r <= roadLength; r++) {
      const rx = sx + dir[0] * r;
      const ry = sy + dir[1] * r;
      if (addRoad(rx, ry)) {
        lastRoadX = rx;
        lastRoadY = ry;
      } else {
        break;
      }
    }

    const numBuildings = 1 + Math.floor(Math.random() * 4);
    for (let b = 0; b < numBuildings; b++) {
      const roadX = sx + dir[0] * (1 + Math.floor(Math.random() * roadLength));
      const roadY = sy + dir[1] * (1 + Math.floor(Math.random() * roadLength));

      const perpDirs = dir[0] !== 0 ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
      for (const pd of perpDirs) {
        const bx = roadX + pd[0];
        const by = roadY + pd[1];

        let buildingType: string;
        if (buildingsSinceLastPower >= BUILDINGS_PER_POWER) {
          buildingType = 'power-plant';
        } else {
          buildingType = getZoneType(bx, by);
        }

        if (addBuilding(bx, by, buildingType)) {
          if (buildingType === 'power-plant') {
            buildingsSinceLastPower = 0;
          } else {
            buildingsSinceLastPower++;
          }
          break;
        }
      }
    }

    if (Math.random() < 0.3) {
      const perpDir = dir[0] !== 0 ? [0, Math.random() < 0.5 ? 1 : -1] : [Math.random() < 0.5 ? 1 : -1, 0];
      const branchLength = 2 + Math.floor(Math.random() * 3);
      for (let br = 1; br <= branchLength; br++) {
        const bx = lastRoadX + perpDir[0] * br;
        const by = lastRoadY + perpDir[1] * br;
        if (!addRoad(bx, by)) break;
      }
    }
  }

  // Final fill
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      const k = key(x, y);
      if (occupied.has(k)) continue;

      if (!roads.has(key(x-1, y)) && !roads.has(key(x+1, y)) &&
          !roads.has(key(x, y-1)) && !roads.has(key(x, y+1))) continue;

      if (Math.random() < 0.3) continue;

      const adjBuilding = buildings.has(key(x-1, y)) || buildings.has(key(x+1, y)) ||
                         buildings.has(key(x, y-1)) || buildings.has(key(x, y+1));

      let buildingType: string;
      if (buildingsSinceLastPower >= BUILDINGS_PER_POWER || (!adjBuilding && Math.random() < 0.15)) {
        buildingType = 'power-plant';
        buildingsSinceLastPower = 0;
      } else {
        buildingType = getZoneType(x, y);
        buildingsSinceLastPower++;
      }

      buildings.add(k);
      occupied.add(k);
      placements.push({ x, y, type: buildingType });
    }
  }

  return placements;
}
