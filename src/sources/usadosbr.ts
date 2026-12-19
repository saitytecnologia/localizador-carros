import type { Anuncio } from '../types.js';
import { slug } from '../util.js';
import type { Coletor } from './types.js';

/** Veículo em pageProps.dehydratedState (React Query) do Next.js da UsadosBR. */
export interface VeiculoUsadosBr {
  id: number;
  slug?: string;
  km?: number;
  value?: number;
  yearMod?: number;
  image?: { name?: string; cropImages?: { _256x192?: string } };
  version?: { name?: string; slug?: string; model?: { name?: string; slug?: string; brand?: { name?: string; slug?: string } } };
  advertiser?: { name?: string; city?: { name?: string; state?: { abbrev?: string } } };
}

const SCRIPT = `
(() => {
  const el = document.getElementById('__NEXT_DATA__');
  if (!el) return [];
  const queries = ((JSON.parse(el.textContent).props || {}).pageProps || {}).dehydratedState?.queries || [];
  const q = queries.find((x) => x.state && x.state.data && x.state.data.vehicles);
  return q ? q.state.data.vehicles.data || [] : [];
})()`;

const BASE = 'https://www.usadosbr.com';

export function parseVeiculosUsadosBr(lista: VeiculoUsadosBr[]): Anuncio[] {
  return lista
    .filter((v) => v && v.id && v.version?.model)
    .map((v) => {
      const marca = v.version?.model?.brand;
      const modelo = v.version?.model;
      const url = [BASE, 'carros-e-utilitarios', marca?.slug, modelo?.slug, v.version?.slug, v.slug].every(Boolean)
        ? `${BASE}/carros-e-utilitarios/${marca!.slug}/${modelo!.slug}/${v.version!.slug}/${v.slug}`
        : `${BASE}/busca?id=${v.id}`;
      const img = v.image?.cropImages?._256x192 ?? v.image?.name;
      return {
        fonte: 'usadosbr' as const,
        idExterno: String(v.id),
        url,
        titulo: [marca?.name, modelo?.name, v.version?.name, v.yearMod].filter(Boolean).join(' '),
        marca: marca?.name,
        modelo: modelo?.name,
        versao: v.version?.name,
        ano: v.yearMod,
        km: v.km,
        preco: v.value || undefined,
        cidade: v.advertiser?.city?.name ?? undefined,
        estado: v.advertiser?.city?.state?.abbrev?.toLowerCase(),
        vendedor: v.advertiser?.name,
        imagem: img ? `https://images.usadosbr.com${img}` : undefined,
      };
    });
}

export const usadosbr: Coletor = {
  nome: 'usadosbr',
  porCidade: true,
  url(busca, v, pagina, cidade) {
    const local = cidade ? `${busca.estado}/${slug(cidade)}` : busca.estado;
    const base = `${BASE}/carros/${local}/${slug(v.marca)}/${slug(v.modelo)}`;
    return pagina > 1 ? `${base}?pagina=${pagina}` : base;
  },
  async extrair(page) {
    await page.waitForSelector('#__NEXT_DATA__', { state: 'attached', timeout: 20_000 }).catch(() => undefined);
    return parseVeiculosUsadosBr((await page.evaluate(SCRIPT)) as VeiculoUsadosBr[]);
  },
};
