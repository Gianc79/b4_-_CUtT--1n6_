export const APP_NAME = 'TAGLIO BARRE C.A.';
export const APP_VERSION = '2.04';
export const APP_VERSION_LABEL = `v. ${APP_VERSION}`;
export const APP_TAGLINE = 'Gestione ottimizzata del Piano di Taglio';

export const VALID_DIAMETERS: readonly number[] = [
  6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40,
];

export const STANDARD_BAR_LENGTHS: readonly number[] = [600, 1200];

export const SCRAP_PRESELECT_THRESHOLDS: readonly number[] = [100, 150, 200];

export const DEFAULT_STEEL_SPECIFIC_WEIGHT = 7850;
export const MIN_STEEL_SPECIFIC_WEIGHT = 1000;
export const MAX_STEEL_SPECIFIC_WEIGHT = 25000;
export const MAX_PROJECT_NAME_LENGTH = 30;

/**
 * Converte il nome commessa opzionale in uno slug sicuro per i nomi file esportati.
 */
export function buildExportFileName(
  baseName: string,
  extension: string,
  projectName?: string
): string {
  const cleanProject = (projectName || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);

  const prefix = cleanProject ? `${baseName}-${cleanProject}` : baseName;
  return `${prefix}-v${APP_VERSION}.${extension.replace(/^\./, '')}`;
}
