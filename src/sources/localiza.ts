import type { Anuncio } from '../types.js';
import { slug } from '../util.js';
import type { Coletor } from './types.js';

/** Item do JSON-LD (ItemList) da Localiza Seminovos. */
export interface ItemLocaliza {
  item?: {
    name?: string;
    description?: string;
    image?: string;
    sku?: string;
    url?: string;
    brand?: { name?: string };
    offers?: { price?: number | string; areaServed?: { name?: string } };
  };
}

const SCRIPT = `
(() => {
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const j = JSON.parse(s.textContent);
      const lista = (j['@graph'] || [j]).find((g) => g['@type'] === 'ItemList');
      if (lista) return lista.itemListElement || [];
    } catch (e) {}
  }
  return [];
})()`;

export function parseItensLocaliza(itens: ItemLocaliza[]): Anuncio[] {
  const out: Anuncio[] = [];
  for (const { item: d } of itens) {
    if (!d?.url || !d.name) continue;
    const id = d.sku ?? d.url.match(/-(\d+)$/)?.[1];
    if (!id) continue;
    const ano = Number(d.name.match(/\b(19|20)\d{2}\b(?!.*\b(19|20)\d{2}\b)/)?.[0]) || undefined;
    const km = Number(d.description?.match(/com\s+([\d.]+)\s*km/i)?.[1]?.replace(/\./g, '')) ;
    out.push({
      fonte: 'localiza',
      idExterno: id,
      url: d.url,
      titulo: d.name,
      marca: d.brand?.name,
      ano,
      km: Number.isFinite(km) ? km : undefined,
      preco: d.offers?.price !== undefined ? Number(d.offers.price) : undefined,
      cidade: d.offers?.areaServed?.name,
      imagem: d.image,
      vendedor: 'Localiza Seminovos',
    });
  }
  return out;
}

export const localiza: Coletor = {
  nome: 'localiza',
  porCidade: true,
  // A página da cidade lista todo o estoque (algumas centenas de carros); o filtro separa o modelo.
  porVeiculo: false,
  maxPaginas: () => 8,
  url(busca, _v, pagina, cidade) {
    const local = cidade ? `${busca.estado}-${slug(cidade)}` : busca.estado;
    const base = `https://seminovos.localiza.com/carros/${local}`;
    return pagina > 1 ? `${base}?page=${pagina}` : base;
  },
  async extrair(page) {
    return parseItensLocaliza((await page.evaluate(SCRIPT)) as ItemLocaliza[]);
  },
};
