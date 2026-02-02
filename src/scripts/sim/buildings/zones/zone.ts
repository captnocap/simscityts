import * as THREE from 'three';
import { DEG2RAD } from 'three/src/math/MathUtils.js';
import { DevelopmentModule, DevelopmentState } from '../modules/development';
import { Building } from '../building';
import type { City } from '../../city';
import { getAssetManager } from '../../../assets/assetManager';

const STYLES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export class Zone extends Building {
  style: string = STYLES[Math.floor(STYLES.length * Math.random())];
  development: DevelopmentModule;

  constructor(x = 0, y = 0) {
    super();
    this.development = new DevelopmentModule(this);
    this.name = 'Zone';
    this.power.required = 10;
    this.rotation.y = 90 * Math.floor(4 * Math.random()) * DEG2RAD;
  }

  refreshView(_city?: City): void {
    switch (this.development.state) {
      case DevelopmentState.underConstruction:
      case DevelopmentState.undeveloped:
        this.modelName = 'under-construction';
        break;
      default:
        this.modelName = `${this.type}-${this.style}${this.development.level}`;
        break;
    }

    const mesh = getAssetManager().getModel(this.modelName, this);

    if (this.development.state === DevelopmentState.abandoned) {
      mesh.traverse((obj) => {
        const meshObj = obj as THREE.Mesh;
        if (meshObj.material) {
          (meshObj.material as THREE.MeshStandardMaterial).color = new THREE.Color(0x707070);
        }
      });
    }

    this.setMesh(mesh);
  }

  simulate(city: City): void {
    super.simulate(city);
    this.development.simulate(city);
  }

  toHTML(): string {
    let html = super.toHTML();
    html += this.development.toHTML();
    return html;
  }
}
