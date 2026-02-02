import * as THREE from 'three';
import { VehicleGraphNode } from './vehicleGraphNode';
import config from '../../config';
import { SimObject } from '../simObject';
import models from '../../assets/models';
import { getAssetManager } from '../../assets/assetManager';

const FORWARD = new THREE.Vector3(1, 0, 0);

export class Vehicle extends SimObject {
  createdTime: number;
  cycleStartTime: number;
  origin: VehicleGraphNode | null;
  destination: VehicleGraphNode | null;
  originWorldPosition = new THREE.Vector3();
  destinationWorldPosition = new THREE.Vector3();
  originToDestination = new THREE.Vector3();
  orientation = new THREE.Vector3();

  constructor(origin: VehicleGraphNode, destination: VehicleGraphNode) {
    super();

    this.createdTime = Date.now();
    this.cycleStartTime = this.createdTime;
    this.origin = origin;
    this.destination = destination;

    this.updateWorldPositions();

    const types = Object.entries(models)
      .filter(([_, meta]) => meta.type === 'vehicle')
      .map(([name]) => name);

    const i = Math.floor(types.length * Math.random());
    this.setMesh(getAssetManager().getModel(types[i], this, true));
  }

  get cycleTime(): number {
    const distance = this.originToDestination.length();
    const cycleDuration = distance / config.vehicle.speed;
    const value = (Date.now() - this.cycleStartTime) / cycleDuration;
    return Math.max(0, Math.min(value, 1));
  }

  get age(): number {
    return Date.now() - this.createdTime;
  }

  simulate(): void {
    if (!this.origin || !this.destination) {
      this.dispose();
      return;
    }

    if (!this.destination.parent) {
      this.dispose();
      return;
    }

    if (this.age > config.vehicle.maxLifetime) {
      this.dispose();
      return;
    }

    if (this.cycleTime === 1) {
      this.pickNewDestination();
    } else {
      this.position.copy(this.originWorldPosition);
      this.position.lerp(this.destinationWorldPosition, this.cycleTime);
    }

    this.updateOpacity();
  }

  updateOpacity(): void {
    const setOpacity = (opacity: number) => {
      this.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.material) {
          (mesh.material as THREE.Material).opacity = Math.max(0, Math.min(opacity, 1));
        }
      });
    };

    if (this.age < config.vehicle.fadeTime) {
      setOpacity(this.age / config.vehicle.fadeTime);
    } else if (config.vehicle.maxLifetime - this.age < config.vehicle.fadeTime) {
      setOpacity((config.vehicle.maxLifetime - this.age) / config.vehicle.fadeTime);
    } else {
      setOpacity(1);
    }
  }

  pickNewDestination(): void {
    this.origin = this.destination;
    this.destination = this.origin?.getRandomNextNode() ?? null;
    this.updateWorldPositions();
    this.cycleStartTime = Date.now();
  }

  updateWorldPositions(): void {
    if (!this.origin || !this.destination) {
      return;
    }

    this.origin.getWorldPosition(this.originWorldPosition);
    this.destination.getWorldPosition(this.destinationWorldPosition);

    this.originToDestination.copy(this.destinationWorldPosition);
    this.originToDestination.sub(this.originWorldPosition);

    this.orientation.copy(this.originToDestination);
    this.orientation.normalize();

    this.quaternion.setFromUnitVectors(FORWARD, this.orientation);
  }

  dispose(): void {
    this.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      (mesh.material as THREE.Material)?.dispose();
    });
    this.removeFromParent();
  }

  toHTML(): string {
    return 'Car';
  }
}
