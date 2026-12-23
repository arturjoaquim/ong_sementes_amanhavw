import { LookupDTO } from '../types/lookup.dto';

export function formatUfSigla(
  ufId: number | null | undefined,
  ufMap: Record<number, LookupDTO>,
): string {
  if (ufId == null) {
    return '';
  }
  const uf = ufMap[ufId];
  return uf?.description || uf?.name || '';
}

export function buildUfSelectOptions(
  ufMap: Record<number, LookupDTO>,
): { value: number; viewValue: string }[] {
  return Object.values(ufMap)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((u) => ({
      value: u.id,
      viewValue: u.description ? `${u.description} - ${u.name}` : u.name,
    }));
}
