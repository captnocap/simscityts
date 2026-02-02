import config from '../../../config';
import type { City } from '../../city';
import type { Zone } from '../zones/zone';
import { SimModule } from './simModule';

export const DevelopmentState = {
  abandoned: 'abandoned',
  developed: 'developed',
  underConstruction: 'under-construction',
  undeveloped: 'undeveloped',
} as const;

export type DevelopmentStateValue = (typeof DevelopmentState)[keyof typeof DevelopmentState];

export class DevelopmentModule extends SimModule {
  #abandonmentCounter = 0;
  #constructionCounter = 0;
  #level = 1;
  maxLevel = 3;
  #state: DevelopmentStateValue = DevelopmentState.undeveloped;
  #zone: Zone;

  constructor(zone: Zone) {
    super();
    this.#zone = zone;
  }

  get level(): number {
    return this.#level;
  }

  set level(value: number) {
    this.#level = value;
    this.#zone.refreshView();
  }

  get state(): DevelopmentStateValue {
    return this.#state;
  }

  set state(value: DevelopmentStateValue) {
    this.#state = value;
    this.#zone.refreshView();
  }

  simulate(_city: City): void {
    this.#checkAbandonmentCriteria();

    switch (this.state) {
      case DevelopmentState.undeveloped:
        if (
          this.#checkDevelopmentCriteria() &&
          Math.random() < config.modules.development.redevelopChance
        ) {
          this.state = DevelopmentState.underConstruction;
          this.#constructionCounter = 0;
        }
        break;
      case DevelopmentState.underConstruction:
        if (++this.#constructionCounter === config.modules.development.constructionTime) {
          this.state = DevelopmentState.developed;
          this.level = 1;
          this.#constructionCounter = 0;
        }
        break;
      case DevelopmentState.developed:
        if (this.#abandonmentCounter > config.modules.development.abandonThreshold) {
          if (Math.random() < config.modules.development.abandonChance) {
            this.state = DevelopmentState.abandoned;
          }
        } else {
          if (this.level < this.maxLevel && Math.random() < config.modules.development.levelUpChance) {
            this.level++;
          }
        }
        break;
      case DevelopmentState.abandoned:
        if (this.#abandonmentCounter === 0) {
          if (Math.random() < config.modules.development.redevelopChance) {
            this.state = DevelopmentState.developed;
          }
        }
        break;
    }
  }

  #checkDevelopmentCriteria(): boolean {
    return this.#zone.roadAccess.value && this.#zone.power.isFullyPowered;
  }

  #checkAbandonmentCriteria(): void {
    if (!this.#checkDevelopmentCriteria()) {
      this.#abandonmentCounter++;
    } else {
      this.#abandonmentCounter = 0;
    }
  }

  toHTML(): string {
    return `
      <span class="info-label">State </span>
      <span class="info-value">${this.state}</span>
      <br>
      <span class="info-label">Level </span>
      <span class="info-value">${this.level}</span>
      <br>`;
  }
}
