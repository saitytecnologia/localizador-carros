import type { Anuncio } from '../types.js';
import { parsePreco, slug } from '../util.js';
import type { Coletor } from './types.js';

/** Card cru do Veículos Maringá (veiculosmaringa.com.br), classificado de lojas de Maringá. */
export interface CardVeiculosMaringa {
  href: string;
  titulo: string;
  versao: string;
  colunas: string[];
  preco?: string;
  imagem?: string;
  loja?: string;
}

const SCRIPT = `
[...document.querySelectorAll('.thumbnail')].map((c) => {
  const t = (sel) => ((c.querySelector(sel) || {}).textContent || '').replace(/\\s+/g, ' ').trim();
  const a = [...c.querySelectorAll('a[href*="/veiculo/"]')].find((x) => /\\/veiculo\\/\\d+/.test(x.href));
  const loja = c.querySelector('a[href*="/loja/"]');
  const img = c.querySelector('img');
  return {
    href: a ? a.href : '',
    titulo: t('.caption h3'),
    versao: t('.caption h4'),
    colunas: [...c.querySelectorAll('.caption .row:not(.btns) > div')].map((d) => d.textContent.trim()),
    preco: t('.vm-vehicle-price'),
    imagem: img ? img.getAttribute('data-lazy-src') || img.getAttribute('src') : undefined,
    loja: loja ? loja.getAttribute('title') : undefined,
  };
})`;

export function parseCardsVeiculosMaringa(cards: CardVeiculosMaringa[]): Anuncio[] {
  const out: Anuncio[] = [];
  for (const c of cards) {
    const id = c.href.match(/\/veiculo\/(\d+)/)?.[1];
    if (!id || !c.titulo) continue;
    const ano = c.colunas.map((s) => s.match(/^(19|20)\d{2}$/)?.[0]).find(Boolean);
    out.push({
      fonte: 'veiculosmaringa',
      idExterno: id,
      url: c.href,
      titulo: [c.titulo, c.versao, ano].filter(Boolean).join(' '),
      versao: c.versao || undefined,
      ano: ano ? Number(ano) : undefined,
      preco: parsePreco(c.preco),
      // O site é só de Maringá e não mostra a cidade no card.
      cidade: 'Maringá',
      estado: 'pr',
      imagem: c.imagem || undefined,
      vendedor: c.loja || undefined,
    });
  }
  return out;
}

export const veiculosmaringa: Coletor = {
  nome: 'veiculosmaringa',
  aplicavel: (busca) => busca.estado === 'pr',
  // Uma página traz todos os anúncios do modelo.
  maxPaginas: () => 1,
  url(_busca, v) {
    return `https://veiculosmaringa.com.br/veiculos/carro/${slug(v.marca)}/${slug(v.modelo)}`;
  },
  async extrair(page) {
    return parseCardsVeiculosMaringa((await page.evaluate(SCRIPT)) as CardVeiculosMaringa[]);
  },
};
