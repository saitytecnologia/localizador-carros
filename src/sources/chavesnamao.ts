import type { Anuncio } from '../types.js';
import { slug } from '../util.js';
import type { Coletor } from './types.js';

/** Item do JSON-LD (schema.org ItemList) que o Chaves na Mão coloca em cada página de busca. */
export interface ItemChaves {
  name?: string;
  url?: string;
  item?: {
    name?: string;
    url?: string;
    image?: string;
    model?: string;
    brand?: { name?: string };
    vehicleModelDate?: string;
    mileageFromOdometer?: { value?: number };
    offers?: { price?: string | number; seller?: { name?: string } };
  };
}

const SCRIPT = `
(() => {
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const j = JSON.parse(s.textContent);
      if (j['@type'] === 'ItemList') return j.itemListElement || [];
    } catch (e) {}
  }
  return [];
})()`;

const titulo = (s: string) => s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function parseItensChaves(itens: ItemChaves[]): Anuncio[] {
  const out: Anuncio[] = [];
  for (const it of itens) {
    const d = it.item ?? {};
    const url = d.url ?? it.url;
    const nome = d.name ?? it.name;
    const id = url?.match(/\/id-(\d+)/)?.[1];
    if (!url || !id || !nome) continue;
    // Alguns itens vêm só com nome e URL; nesse caso o preço está na própria URL ("-RS67900/").
    const preco = d.offers?.price !== undefined ? Number(d.offers.price) : Number(url.match(/-RS(\d+)\//)?.[1]) || undefined;
    const ano = Number(d.vehicleModelDate ?? nome.match(/\b(19|20)\d{2}\b/)?.[0]) || undefined;
    const [uf, ...cidade] = (url.match(/\/carro\/([a-z]{2}-[a-z0-9-]+)\//)?.[1] ?? '').split('-');
    out.push({
      fonte: 'chavesnamao',
      idExterno: id,
      url,
      titulo: nome,
      marca: d.brand?.name,
      modelo: d.model,
      ano,
      km: d.mileageFromOdometer?.value,
      preco: preco || undefined,
      cidade: cidade.length ? titulo(cidade.join('-')) : undefined,
      estado: uf || undefined,
      imagem: d.image,
      vendedor: d.offers?.seller?.name,
    });
  }
  return out;
}

export const chavesnamao: Coletor = {
  nome: 'chavesnamao',
  porCidade: true,
  url(busca, v, pagina, cidade) {
    const local = cidade ? `${busca.estado}-${slug(cidade)}` : busca.estado;
    const base = `https://www.chavesnamao.com.br/carros/${local}/${slug(v.marca)}-${slug(v.modelo)}/`;
    return pagina > 1 ? `${base}?pg=${pagina}` : base;
  },
  async extrair(page) {
    return parseItensChaves((await page.evaluate(SCRIPT)) as ItemChaves[]);
  },
};
