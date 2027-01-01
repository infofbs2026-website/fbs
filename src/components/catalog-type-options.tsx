'use client';

import { useOptimistic, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PlateVisualizer } from './ui';
import { plateTypeOptions, selectedPlateTypes, togglePlateType } from '@/modules/marketplace/type-filter';
import styles from './catalog-type-selector.module.css';

const artwork = [
  { lettersAr: ['ب', 'ط', 'ل'], lettersEn: ['L', 'T', 'B'], numbers: '8888' },
  { lettersAr: ['ك', 'د', 'س'], lettersEn: ['K', 'D', 'S'], numbers: '3471' },
  { lettersAr: ['ن', 'ق', 'ل'], lettersEn: ['L', 'G', 'N'], numbers: '7341' }
];

export function CatalogTypeOptions({ currentPath, initialType }: { currentPath: string; initialType?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [selection, setSelection] = useOptimistic(initialType ?? '');
  const selected = selectedPlateTypes(selection);

  function toggle(target: string) {
    const updated = togglePlateType(selection, target);
    const next = new URLSearchParams(params.toString());
    if (updated) next.set('type', updated);
    else next.delete('type');
    next.delete('page');
    const query = next.toString();
    startTransition(() => {
      setSelection(updated);
      router.push(query ? `${currentPath}?${query}` : currentPath, { scroll: false });
    });
  }

  return (
    <div className={styles.options} role="group" aria-label="تصفية حسب نوع اللوحة" aria-busy={pending}>
      {plateTypeOptions.map((option, index) => (
        <label className={styles.option} key={option.value} data-plate-type-option={option.value} data-selected={selected.includes(option.value)}>
          <span className={styles.optionLabel}>
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
              disabled={pending}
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
