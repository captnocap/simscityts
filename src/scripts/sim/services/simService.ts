import type { City } from '../city';

export abstract class SimService {
  simulate(_city: City): void {
    // Override in subclass
  }
}
