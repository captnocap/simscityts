import * as THREE from 'three';
import { getAssetManager } from '../assets/assetManager';
import models from '../assets/models';

const ICON_SIZE = 64;
const ICONS_PATH = '/icons/models';

// Cache of icon URLs (either pre-generated or runtime-rendered)
const iconCache: Map<string, string> = new Map();

// Track which icons failed to load (so we don't retry)
const failedIcons: Set<string> = new Set();

// Shared renderer for runtime icon generation (lazy init)
let iconRenderer: THREE.WebGLRenderer | null = null;
let iconScene: THREE.Scene | null = null;
let iconCamera: THREE.OrthographicCamera | null = null;

/**
 * Get the icon filename for a model (based on the GLB filename)
 */
function getIconFilename(modelName: string): string {
  const meta = models[modelName];
  if (meta?.filename) {
    // Remove .glb extension
    return meta.filename.replace('.glb', '');
  }
  return modelName;
}

/**
 * Check if a pre-generated icon exists
 */
async function checkPreGeneratedIcon(modelName: string): Promise<string | null> {
  const iconFilename = getIconFilename(modelName);
  const url = `${ICONS_PATH}/${iconFilename}.png`;

  try {
    const response = await fetch(url, { method: 'HEAD' });
    if (response.ok) {
      return url;
    }
  } catch {
    // Icon doesn't exist
  }
  return null;
}

/**
 * Initialize the runtime renderer (only if needed)
 */
function initIconRenderer(): void {
  if (iconRenderer) return;

  iconRenderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true
  });
  iconRenderer.setSize(ICON_SIZE, ICON_SIZE);
  iconRenderer.setClearColor(0x000000, 0);

  iconScene = new THREE.Scene();

  // Isometric camera
  iconCamera = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, 0.1, 100);
  iconCamera.position.set(2, 1.5, 2);
  iconCamera.lookAt(0, 0, 0);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
  iconScene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 10, 5);
  iconScene.add(directionalLight);
}

/**
 * Fit model to camera view
 */
function fitModelToView(model: THREE.Object3D): void {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  model.position.sub(center);

  const maxDim = Math.max(size.x, size.y, size.z);
  if (maxDim > 0) {
    const scale = 1.8 / maxDim;
    model.scale.multiplyScalar(scale);
  }
}

/**
 * Render a model icon at runtime (fallback)
 */
function renderModelIconRuntime(modelName: string): string | null {
  initIconRenderer();

  if (!iconRenderer || !iconScene || !iconCamera) {
    return null;
  }

  try {
    const assetManager = getAssetManager();
    const originalModel = assetManager.models[modelName];

    if (!originalModel) {
      return null;
    }

    const model = originalModel.clone();
    model.position.set(0, 0, 0);
    model.rotation.set(0, Math.PI / 6, 0);
    model.scale.set(1, 1, 1);

    fitModelToView(model);
    iconScene.add(model);

    iconRenderer.render(iconScene, iconCamera);
    const dataUrl = iconRenderer.domElement.toDataURL('image/png');

    iconScene.remove(model);

    return dataUrl;
  } catch (error) {
    console.error(`Failed to render icon for ${modelName}:`, error);
    return null;
  }
}

/**
 * Get icon for a model (async - checks pre-generated first)
 */
export async function getModelIcon(modelName: string): Promise<string | null> {
  // Check cache
  if (iconCache.has(modelName)) {
    return iconCache.get(modelName)!;
  }

  // Skip if we know it failed
  if (failedIcons.has(modelName)) {
    return null;
  }

  // Try pre-generated icon first
  const preGenerated = await checkPreGeneratedIcon(modelName);
  if (preGenerated) {
    iconCache.set(modelName, preGenerated);
    return preGenerated;
  }

  // Fall back to runtime rendering
  const rendered = renderModelIconRuntime(modelName);
  if (rendered) {
    iconCache.set(modelName, rendered);
    return rendered;
  }

  failedIcons.add(modelName);
  return null;
}

/**
 * Synchronous version - returns cached or renders immediately
 */
export function renderModelIcon(modelName: string): string | null {
  if (iconCache.has(modelName)) {
    return iconCache.get(modelName)!;
  }

  // Try runtime render
  const rendered = renderModelIconRuntime(modelName);
  if (rendered) {
    iconCache.set(modelName, rendered);
  }
  return rendered;
}

/**
 * Pre-render icons for all models (call after assets loaded)
 */
export async function preRenderAllIcons(): Promise<void> {
  const modelNames = Object.keys(models);
  console.log(`Pre-rendering ${modelNames.length} model icons...`);

  for (const name of modelNames) {
    await getModelIcon(name);
  }

  console.log('Icon pre-rendering complete');
}

/**
 * Apply icon to an HTML element as background
 */
export async function applyIconToElement(element: HTMLElement, modelName: string): Promise<void> {
  const icon = await getModelIcon(modelName);
  if (icon) {
    element.style.backgroundImage = `url(${icon})`;
    element.style.backgroundSize = 'contain';
    element.style.backgroundPosition = 'center';
    element.style.backgroundRepeat = 'no-repeat';
  }
}
