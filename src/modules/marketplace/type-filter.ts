// Canonical options shared by the checkbox UI and database query.
export const plateTypeOptions = [
  { value: 'خصوصي', label: 'خصوصي', pattern: 'خصوص' },
  { value: 'صغيرة', label: 'صغيرة رياضية', pattern: 'صغير' },
  { value: 'نقل', label: 'نقل خاص', pattern: 'نقل' },
] as const;

export function selectedPlateTypes(value?: string) {
  const choices = (value ?? '').split(',').map(part => part.trim().toLowerCase()).filter(Boolean);
  return plateTypeOptions.filter(option => choices.some(choice => {
    if (option.value === 'خصوصي') return ['خصوصي', 'private'].includes(choice);
    if (option.value === 'صغيرة') return ['صغيرة', 'صغيرة رياضية', 'small', 'sports'].includes(choice);
    return ['نقل', 'نقل خاص', 'transport'].includes(choice);
  })).map(option => option.value);
}

export function togglePlateType(value: string | undefined, target: string) {
  const selected: string[] = selectedPlateTypes(value);
  return (selected.includes(target) ? selected.filter(type => type !== target) : [...selected, target]).join(',');
}
