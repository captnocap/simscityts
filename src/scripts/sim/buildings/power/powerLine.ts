import * as THREE from 'three';
import { Building } from '../building';
import { BuildingType } from '../buildingType';
import type { City } from '../../city';
import { getAssetManager } from '../../../assets/assetManager';

const Side = {
  Left: 'left',
  Right: 'right',
  Top: 'top',
  Bottom: 'bottom',
} as const;

type SideValue = (typeof Side)[keyof typeof Side];

const powerLineMaterial = new THREE.LineBasicMaterial({ color: 0 });

export class PowerLine extends Building {
  constructor(x?: number, y?: number) {
    super();
    this.type = BuildingType.powerLine;
    this.roadAccess.enabled = false;
  }

  refreshView(city: City): void {
    this.modelName = this.type;
    const group = new THREE.Group();

    const tower = getAssetManager().getModel(this.modelName, this);
    tower.rotation.y = Math.PI / 4;

    const top = city.getTile(this.x, this.y - 1)?.building?.type === this.type;
    const bottom = city.getTile(this.x, this.y + 1)?.building?.type === this.type;
    const left = city.getTile(this.x - 1, this.y)?.building?.type === this.type;
    const right = city.getTile(this.x + 1, this.y)?.building?.type === this.type;

    group.add(tower);

    if (top) this.#addLines(group, Side.Top);
    if (bottom) this.#addLines(group, Side.Bottom);
    if (left) this.#addLines(group, Side.Left);
    if (right) this.#addLines(group, Side.Right);

    this.setMesh(group);
  }

  #addLines(group: THREE.Group, side: SideValue): void {
    switch (side) {
      case Side.Left:
        group.add(this.#createPowerLine(-0.09, 0.36, 0.09, -0.5, 0.36, 0.09));
        group.add(this.#createPowerLine(-0.09, 0.36, -0.09, -0.5, 0.36, -0.09));
        break;
      case Side.Right:
        group.add(this.#createPowerLine(0.09, 0.36, 0.09, 0.5, 0.36, 0.09));
        group.add(this.#createPowerLine(0.09, 0.36, -0.09, 0.5, 0.36, -0.09));
        break;
      case Side.Top:
        group.add(this.#createPowerLine(0.09, 0.36, -0.09, 0.09, 0.36, -0.5));
        group.add(this.#createPowerLine(-0.09, 0.36, -0.09, -0.09, 0.36, -0.5));
        break;
      case Side.Bottom:
        group.add(this.#createPowerLine(0.09, 0.36, 0.09, 0.09, 0.36, 0.5));
        group.add(this.#createPowerLine(-0.09, 0.36, 0.09, -0.09, 0.36, 0.5));
        break;
    }
  }

  #createPowerLine(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number
  ): THREE.Line {
    const points = [new THREE.Vector3(x1, y1, z1), new THREE.Vector3(x2, y2, z2)];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const powerLine = new THREE.Line(geometry, powerLineMaterial);
    powerLine.layers.set(1);
    return powerLine;
  }
}
