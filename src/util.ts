/** "R$ 63.500" -> 63500 */
export function parsePreco(txt?: string | null): number | undefined {
  if (!txt) return undefined;
  const so = txt.replace(/[^\d,]/g, '').split(',')[0];
  return so ? Number(so) : undefined;
}

/** "26000 quilômetros rodados" ou "26.000 km" -> 26000 */
export function parseKm(txt?: string | null): number | undefined {
  if (!txt) return undefined;
  const m = txt.replace(/\./g, '').match(/(\d+)/);
  return m ? Number(m[1]) : undefined;
}

/** Remove acentos, caixa e espaços extras, para comparar textos. */
export function normalizar(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** "Hyundai HB20" -> "hyundai-hb20" (formato usado nas URLs dos sites) */
export function slug(s: string): string {
  return normalizar(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));
