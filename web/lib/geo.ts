export interface Municipio {
  nome: string;
  lat: number;
  lon: number;
}

/** Distância em km entre dois pontos (fórmula de haversine). */
export function distanciaKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Cidades a até `raioKm` de qualquer uma das cidades de referência, da mais perto para a mais longe. */
export function cidadesProximas(referencias: Municipio[], todas: Municipio[], raioKm: number): Municipio[] {
  const nomesRef = new Set(referencias.map((r) => r.nome));
  return todas
    .filter((m) => !nomesRef.has(m.nome))
    .map((m) => ({ m, d: Math.min(...referencias.map((r) => distanciaKm(r, m))) }))
    .filter((x) => x.d <= raioKm)
    .sort((a, b) => a.d - b.d)
    .map((x) => x.m);
}

/** Município mais próximo de uma coordenada (ex.: localização do navegador). */
export function maisProximo(ponto: { lat: number; lon: number }, todas: Municipio[]): Municipio | undefined {
  let melhor: Municipio | undefined;
  let menor = Infinity;
  for (const m of todas) {
    const d = distanciaKm(ponto, m);
    if (d < menor) [melhor, menor] = [m, d];
  }
  return melhor;
}
