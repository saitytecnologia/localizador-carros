import type { Anuncio } from '../types.js';
import { slug } from '../util.js';
import type { Coletor } from './types.js';

/** Formato de um item em props.pageProps.deals.results do Next.js da Mobiauto. */
export interface DealMobiauto {
  id: number;
  price?: number;
  km?: number;
  images?: { imageId: number; position: number }[];
  trim?: {
    name?: string;
    productionYear?: number;
    make?: { name?: string };
    model?: { name?: string; year?: number };
  };
  dealer?: { name?: string; location?: { city?: string; state?: string } };
}

export interface PaginaMobiauto {
  deals: DealMobiauto[];
  links: Record<string, string>;
}

const SCRIPT = `
(() => {
  const el = document.getElementById('__NEXT_DATA__');
  const data = el ? JSON.parse(el.textContent) : {};
  const deals = (((data.props || {}).pageProps || {}).deals || {}).results || [];
  const links = {};
  document.querySelectorAll('a[href*="/detalhes/"]').forEach((a) => {
    const m = a.href.match(/\\/detalhes\\/(\\d+)/);
    if (m && !links[m[1]]) links[m[1]] = a.href.split('?')[0];
  });
  return { deals, links };
})()`;

const IMG = (id: number) =>
  `https://image1.mobiauto.com.br/images/api/images/v1.0/${id}/transform/fl_progressive,f_webp,q_70,w_256`;

export function parsePaginaMobiauto(p: PaginaMobiauto): Anuncio[] {
  return p.deals
    // "Mobiauto Demonstração" são anúncios de vitrine do próprio site, não carros reais à venda.
    .filter((d) => d && d.id && !/demonstra/i.test(d.dealer?.name ?? ''))
    .map((d) => {
      const marca = d.trim?.make?.name;
      const modelo = d.trim?.model?.name;
      const versao = d.trim?.name;
      const ano = d.trim?.model?.year ?? d.trim?.productionYear;
      const img = [...(d.images ?? [])].sort((a, b) => a.position - b.position)[0];
      return {
        fonte: 'mobiauto' as const,
        idExterno: String(d.id),
        url: p.links[String(d.id)] ?? `https://www.mobiauto.com.br/comprar/carros/detalhes/${d.id}`,
        titulo: [marca, modelo, versao, ano].filter(Boolean).join(' '),
        marca,
        modelo,
        versao,
        ano,
        km: d.km,
        preco: d.price,
        cidade: d.dealer?.location?.city,
        estado: d.dealer?.location?.state?.toLowerCase(),
        vendedor: d.dealer?.name,
        imagem: img ? IMG(img.imageId) : undefined,
      };
    });
}

export const mobiauto: Coletor = {
  nome: 'mobiauto',
  porCidade: true,
  url(busca, v, pagina, cidade) {
    // Com cidade (ex.: pr-maringa) a Mobiauto já inclui as cidades vizinhas num raio.
    const local = cidade ? `${busca.estado}-${slug(cidade)}` : busca.estado;
    const base = `https://www.mobiauto.com.br/comprar/carros/${local}/${slug(v.marca)}/${slug(v.modelo)}`;
    return pagina > 1 ? `${base}?page=${pagina}` : base;
  },
  async extrair(page) {
    await page.waitForSelector('#__NEXT_DATA__', { state: 'attached', timeout: 20_000 }).catch(() => undefined);
    const dados = (await page.evaluate(SCRIPT)) as PaginaMobiauto;
    return parsePaginaMobiauto(dados);
  },
};
