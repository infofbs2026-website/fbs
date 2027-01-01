'use client';

import { useCatalogNavigation } from './catalog-navigation';
import { PlateVisualizer } from './ui';
import { plateTypeOptions, selectedPlateTypes, togglePlateType } from '@/modules/marketplace/type-filter';
import styles from './catalog-type-selector.module.css';

const artwork = [
  { lettersAr: ['ب', 'ط', 'ل'], lettersEn: ['L', 'T', 'B'], numbers: '8888' },
  { lettersAr: ['ك', 'د', 'س'], lettersEn: ['K', 'D', 'S'], numbers: '3471' },
  { lettersAr: ['ن', 'ق', 'ل'], lettersEn: ['L', 'G', 'N'], numbers: '7341' }
];

export function CatalogTypeOptions({ currentPath, initialType }: { currentPath: string; initialType?: string }) {
  const navigate = useCatalogNavigation();
  const selection = initialType ?? '';
  const selected = selectedPlateTypes(selection);

  function toggle(target: string) {
    const next = new URLSearchParams(window.location.search);
    const updated = togglePlateType(next.get('type') ?? '', target);
    if (updated) next.set('type', updated);
    else next.delete('type');
    next.delete('page');
    const query = next.toString();
    navigate(query ? `${currentPath}?${query}` : currentPath);
  }

  return (
    <div className={styles.options} role="group" aria-label="تصفية حسب نوع اللوحة">
      {plateTypeOptions.map((option, index) => (
        <label className={styles.option} key={option.value} data-plate-type-option={option.value} data-selected={selected.includes(option.value)}>
          <span className={styles.optionLabel}>
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
              className={styles.checkbox}
            />
            <span>{option.label}</span>
          </span>
          <span className={styles.optionPreview} aria-hidden="true">
            <PlateVisualizer {...artwork[index]} plateType={option.value} compact dark />
          </span>
        </label>
      ))}
    </div>
  );
}
