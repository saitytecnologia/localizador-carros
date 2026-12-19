import type { Anuncio } from '../types.js';
import { parseKm, parsePreco } from '../util.js';
import type { Coletor } from './types.js';

/** Card cru dos Classificados Maringa.com (classificados.maringa.com). */
export interface CardMaringaCom {
  titulo: string;
  versao?: string;
  href: string;
  specs: string[];
  preco?: string;
  imagem?: string;
}

const SCRIPT = `
[...document.querySelectorAll('article.catalog-card')].map((c) => {
  const a = c.querySelector('h2 a') || c.querySelector('a[data-classified-detail-link]');
  const img = c.querySelector('img');
  return {
    titulo: ((c.querySelector('h2') || {}).textContent || '').trim(),
    versao: ((c.querySelector('.catalog-version') || {}).textContent || '').trim(),
    href: a ? a.href : '',
    specs: [...c.querySelectorAll('.catalog-specs span')].map((s) => s.textContent.trim()),
    preco: ((c.querySelector('.catalog-price') || {}).textContent || '').trim(),
    imagem: img ? img.getAttribute('src') : undefined,
  };
})`;

const capitalizar = (s: string) => s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function parseCardsMaringaCom(cards: CardMaringaCom[]): Anuncio[] {
  const out: Anuncio[] = [];
  for (const c of cards) {
    // https://classificados.maringa.com/203647/s10-2015/maringa/pr
    const m = c.href.match(/maringa\.com\/(\d+)\/[^/]+\/([^/]+)\/([a-z]{2})\/?$/);
    if (!m || !c.titulo) continue;
    const ano = c.specs.map((s) => s.match(/^(19|20)\d{2}$/)?.[0]).find(Boolean);
    const km = c.specs.find((s) => /km$/i.test(s));
    out.push({
      fonte: 'maringacom',
      idExterno: m[1],
      url: c.href,
      // O título é livre ("ONIX 2018 DE PARTICULAR..."); juntamos a versão (marca + modelo) para o filtro achar.
      titulo: c.versao ? `${c.titulo} (${c.versao.replace(/^-\s*/, '')})` : c.titulo,
      ano: ano ? Number(ano) : undefined,
      km: parseKm(km),
      preco: parsePreco(c.preco),
      cidade: capitalizar(m[2]),
      estado: m[3],
      imagem: c.imagem || undefined,
    });
  }
  return out;
}

export const maringacom: Coletor = {
  nome: 'maringacom',
  // Site regional: só faz sentido em buscas no Paraná.
  aplicavel: (busca) => busca.estado === 'pr',
  url(_busca, v, pagina) {
    const qs = new URLSearchParams({ buscando: 'true', text: v.modelo, tipo: 'Carro' });
    if (pagina > 1) qs.set('page', String(pagina));
    return `https://classificados.maringa.com/secao/automoveis?${qs}`;
  },
  async extrair(page) {
    return parseCardsMaringaCom((await page.evaluate(SCRIPT)) as CardMaringaCom[]);
  },
};
