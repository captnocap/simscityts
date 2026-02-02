import models, { type ModelMeta } from '../assets/models';
import { getModelIcon } from './modelIconRenderer';
import type { GameUI } from '../ui';

// Building categories for the picker
interface BuildingCategory {
  label: string;
  filter: (name: string, meta: ModelMeta) => boolean;
}

const CATEGORIES: Record<string, BuildingCategory> = {
  residential: {
    label: 'Residential',
    filter: (name, meta) => meta.type === 'zone' && name.startsWith('residential-'),
  },
  commercial: {
    label: 'Commercial',
    filter: (name, meta) => meta.type === 'zone' && name.startsWith('commercial-'),
  },
  industrial: {
    label: 'Industrial',
    filter: (name, meta) => meta.type === 'zone' && name.startsWith('industrial-'),
  },
  services: {
    label: 'Services',
    filter: (name, meta) => meta.type === 'service',
  },
  power: {
    label: 'Power',
    filter: (name, meta) => meta.type === 'power',
  },
  roads: {
    label: 'Roads',
    filter: (name, meta) => meta.type === 'road',
  },
  props: {
    label: 'Props',
    filter: (name, meta) => meta.type === 'prop',
  },
  nature: {
    label: 'Nature',
    filter: (name, meta) => meta.type === 'nature',
  },
};

export class BuildingPicker {
  private container: HTMLElement;
  private ui: GameUI;
  private currentCategory: string | null = null;
  private isVisible = false;

  constructor(ui: GameUI) {
    this.ui = ui;
    this.container = this.createContainer();
    document.getElementById('ui')?.appendChild(this.container);
  }

  private createContainer(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'building-picker';
    container.innerHTML = `
      <div class="picker-header">
        <span class="picker-title">Select Building</span>
        <button class="picker-close" onclick="ui.closeBuildingPicker()">&times;</button>
      </div>
      <div class="picker-categories"></div>
      <div class="picker-grid"></div>
    `;
    return container;
  }

  show(category?: string): void {
    this.isVisible = true;
    this.container.style.display = 'flex';
    this.renderCategories();

    if (category) {
      this.selectCategory(category);
    } else {
      // Show first category by default
      this.selectCategory(Object.keys(CATEGORIES)[0]);
    }
  }

  hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
    this.currentCategory = null;
  }

  toggle(category?: string): void {
    if (this.isVisible && this.currentCategory === category) {
      this.hide();
    } else {
      this.show(category);
    }
  }

  private renderCategories(): void {
    const categoriesEl = this.container.querySelector('.picker-categories')!;
    categoriesEl.innerHTML = '';

    for (const [id, category] of Object.entries(CATEGORIES)) {
      const button = document.createElement('button');
      button.className = 'picker-category-btn';
      button.textContent = category.label;
      button.dataset.category = id;

      if (id === this.currentCategory) {
        button.classList.add('active');
      }

      button.onclick = () => this.selectCategory(id);
      categoriesEl.appendChild(button);
    }
  }

  private selectCategory(categoryId: string): void {
    this.currentCategory = categoryId;

    // Update active button
    this.container.querySelectorAll('.picker-category-btn').forEach(el => {
      const btn = el as HTMLButtonElement;
      btn.classList.toggle('active', btn.dataset.category === categoryId);
    });

    this.renderBuildings(categoryId);
  }

  private renderBuildings(categoryId: string): void {
    const gridEl = this.container.querySelector('.picker-grid')!;
    gridEl.innerHTML = '';

    const category = CATEGORIES[categoryId];
    if (!category) return;

    // Get buildings for this category
    const buildings = Object.entries(models).filter(([name, meta]) =>
      category.filter(name, meta)
    );

    if (buildings.length === 0) {
      gridEl.innerHTML = '<div class="picker-empty">No buildings in this category</div>';
      return;
    }

    for (const [name, meta] of buildings) {
      const button = this.createBuildingButton(name, meta);
      gridEl.appendChild(button);
    }
  }

  private createBuildingButton(name: string, meta: ModelMeta): HTMLElement {
    const button = document.createElement('button');
    button.className = 'picker-building-btn';
    button.title = this.formatName(name);
    button.dataset.type = name;

    // Size indicator for multi-tile buildings
    const width = meta.width ?? 1;
    const depth = meta.depth ?? 1;
    const sizeLabel = width > 1 || depth > 1 ? `${width}x${depth}` : '';

    button.innerHTML = `
      <div class="picker-building-icon"></div>
      <div class="picker-building-name">${this.formatName(name)}</div>
      ${sizeLabel ? `<div class="picker-building-size">${sizeLabel}</div>` : ''}
    `;

    // Load icon asynchronously (checks pre-generated first, then falls back to runtime)
    getModelIcon(name).then(icon => {
      if (icon) {
        const iconEl = button.querySelector('.picker-building-icon') as HTMLElement;
        iconEl.style.backgroundImage = `url(${icon})`;
      }
    });

    button.onclick = () => {
      this.ui.selectBuildingType(name);
      this.hide();
    };

    return button;
  }

  private formatName(name: string): string {
    // Convert "residential-A1" to "Residential A1"
    return name
      .split('-')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
}
