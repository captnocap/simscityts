/**
 * Model Icon Generator
 *
 * Run this script to generate PNG icons for all models.
 * Usage: npx vite-node src/scripts/tools/generateModelIcons.ts
 *
 * This creates isometric preview images for each model that can be used as button icons.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import models from '../assets/models';
import * as fs from 'fs';
import * as path from 'path';

const ICON_SIZE = 128;
const OUTPUT_DIR = 'src/public/icons/models';

// Setup offscreen renderer
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true
});
renderer.setSize(ICON_SIZE, ICON_SIZE);
renderer.setClearColor(0x000000, 0);

// Setup scene
const scene = new THREE.Scene();

// Isometric camera setup
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
// Isometric angle: 45° horizontal, ~35° vertical (atan(1/sqrt(2)))
camera.position.set(2, 2, 2);
camera.lookAt(0, 0, 0);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(5, 10, 5);
scene.add(directionalLight);

const loader = new GLTFLoader();

async function loadModel(filename: string): Promise<THREE.Object3D> {
  return new Promise((resolve, reject) => {
    loader.load(
      `src/public/models/${filename}`,
      (gltf) => resolve(gltf.scene),
      undefined,
      reject
    );
  });
}

function fitCameraToObject(object: THREE.Object3D): void {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  // Move object to center
  object.position.sub(center);

  // Scale camera to fit
  const maxDim = Math.max(size.x, size.y, size.z);
  const scale = 1.5 / maxDim;

  camera.left = -1.2;
  camera.right = 1.2;
  camera.top = 1.2;
  camera.bottom = -1.2;
  camera.updateProjectionMatrix();
}

async function generateIcon(name: string, filename: string): Promise<void> {
  try {
    const model = await loadModel(filename);

    // Clear previous
    scene.children.forEach(child => {
      if (child !== ambientLight && child !== directionalLight) {
        scene.remove(child);
      }
    });

    scene.add(model);
    fitCameraToObject(model);

    // Render
    renderer.render(scene, camera);

    // Get image data
    const dataUrl = renderer.domElement.toDataURL('image/png');
    const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');

    // Save file
    const outputPath = path.join(OUTPUT_DIR, `${name}.png`);
    fs.writeFileSync(outputPath, base64Data, 'base64');

    console.log(`Generated: ${name}.png`);

    // Cleanup
    scene.remove(model);
  } catch (error) {
    console.error(`Failed to generate icon for ${name}:`, error);
  }
}

async function main(): Promise<void> {
  // Ensure output directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  console.log(`Generating icons for ${Object.keys(models).length} models...`);

  for (const [name, meta] of Object.entries(models)) {
    await generateIcon(name, meta.filename);
  }

  console.log('Done!');
  process.exit(0);
}

main();
