import type { City } from '../../city';

export abstract class SimModule {
  simulate(_city: City): void {
    // Override in subclass
  }

  dispose(): void {
    // Override in subclass
  }

  toHTML(): string {
    return '';
  }
}
