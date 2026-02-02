import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import models, { type ModelMeta } from './models';
import type { SimObject } from '../sim/simObject';

const BASE_URL = '/';

// Debug: Store raw model dimensions for analysis
export const modelDimensions: Record<string, { width: number; height: number; depth: number }> = {};

let assetManagerInstance: AssetManager | null = null;

export function getAssetManager(): AssetManager {
  if (!assetManagerInstance) {
    throw new Error('AssetManager not initialized');
  }
  return assetManagerInstance;
}

export class AssetManager {
  textureLoader = new THREE.TextureLoader();
  modelLoader = new GLTFLoader();

  textures: Record<string, THREE.Texture> = {
    base: this.#loadTexture(`${BASE_URL}textures/base.png`),
    specular: this.#loadTexture(`${BASE_URL}textures/specular.png`),
    grid: this.#loadTexture(`${BASE_URL}textures/grid.png`),
  };

  statusIcons: Record<string, THREE.Texture> = {
    'no-power': this.#loadTexture(`${BASE_URL}statusIcons/no-power.png`, true),
    'no-road-access': this.#loadTexture(`${BASE_URL}statusIcons/no-road-access.png`, true),
  };

  models: Record<string, THREE.Object3D> = {};

  modelCount: number;
  loadedModelCount = 0;
  onLoad: () => void;

  constructor(onLoad: () => void) {
    assetManagerInstance = this;
    this.onLoad = onLoad;
    this.modelCount = Object.keys(models).length;

    for (const [name, meta] of Object.entries(models)) {
      this.#loadModel(name, meta);
    }
  }

  getModel(name: string, simObject: SimObject, transparent = false): THREE.Object3D {
    const model = this.models[name];
    if (!model) {
      console.error(`Model ${name} not found`);
      return new THREE.Object3D();
    }

    const mesh = model.clone();

    mesh.traverse((obj) => {
      obj.userData = simObject;
      const meshObj = obj as THREE.Mesh;
      if (meshObj.material) {
        meshObj.material = (meshObj.material as THREE.Material).clone();
        (meshObj.material as THREE.Material).transparent = transparent;
      }
    });

    return mesh;
  }

  #loadTexture(url: string, flipY = false): THREE.Texture {
    const texture = this.textureLoader.load(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = flipY;
    return texture;
  }

  #loadModel(
    name: string,
    { filename, scale = 1, rotation = 0, receiveShadow = true, castShadow = true, width = 1, depth = 1 }: ModelMeta
  ): void {
    this.modelLoader.load(
      `${BASE_URL}models/${filename}`,
      (glb) => {
        const mesh = glb.scene;
        mesh.name = filename;

        // Measure raw model dimensions BEFORE any transforms
        const box = new THREE.Box3().setFromObject(mesh);
        const size = box.getSize(new THREE.Vector3());
        modelDimensions[name] = {
          width: Math.round(size.x * 100) / 100,
          height: Math.round(size.y * 100) / 100,
          depth: Math.round(size.z * 100) / 100,
        };

        mesh.traverse((obj) => {
          const meshObj = obj as THREE.Mesh;
          if (meshObj.material) {
            meshObj.material = new THREE.MeshLambertMaterial({
              map: this.textures.base,
              specularMap: this.textures.specular,
            });
            meshObj.receiveShadow = receiveShadow;
            meshObj.castShadow = castShadow;
          }
        });

        mesh.rotation.set(0, THREE.MathUtils.degToRad(rotation), 0);

        // Uniform scaling - don't distort models
        const finalScale = scale / 30;
        mesh.scale.set(finalScale, finalScale, finalScale);

        // Offset position so building is centered on its footprint
        // Origin is at corner, so offset by half the extra size
        mesh.position.x = (width - 1) * 0.5;
        mesh.position.z = (depth - 1) * 0.5;

        this.models[name] = mesh;

        this.loadedModelCount++;
        if (this.loadedModelCount === this.modelCount) {
          this.onLoad();
          // Log all model dimensions for debugging
          console.log('=== MODEL DIMENSIONS (raw, before scaling) ===');
          console.table(modelDimensions);
        }
      },
      undefined,
      (error) => {
        console.error(`Error loading model ${name}:`, error);
      }
    );
  }
}
