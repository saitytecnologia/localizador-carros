import type { Anuncio } from '../types.js';
import { parseKm, parsePreco, slug } from '../util.js';
import type { Coletor } from './types.js';

/** Card cru do SóCarrão (socarrao.com.br, forte em Londrina e norte do PR). */
export interface CardSoCarrao {
  href: string;
  marca: string;
  modelo: string;
  versao: string;
  specs: string[];
  local: string;
  rodape: string;
  imagem?: string;
}

const SCRIPT = `
[...document.querySelectorAll('article.search-vehicle-card')].map((c) => {
  const t = (sel) => ((c.querySelector(sel) || {}).textContent || '').replace(/\\s+/g, ' ').trim();
  const a = c.querySelector('a.search-vehicle-card__content-link') || c.querySelector('a[href]');
  const src = c.querySelector('picture source, picture img, img.sc-vehicle-carousel__image');
  return {
    href: a ? a.href : '',
    marca: t('.search-vehicle-card__brand'),
    modelo: t('.search-vehicle-card__model'),
    versao: t('.search-vehicle-card__version'),
    specs: [...c.querySelectorAll('.search-vehicle-card__specifications span')].map((s) => s.textContent.trim()),
    local: t('.search-vehicle-card__location'),
    rodape: t('.search-vehicle-card__footer'),
    imagem: src ? (src.getAttribute('srcset') || src.getAttribute('src') || '').split(' ')[0] : undefined,
  };
})`;

export function parseCardsSoCarrao(cards: CardSoCarrao[]): Anuncio[] {
  const out: Anuncio[] = [];
  for (const c of cards) {
    // https://www.socarrao.com.br/pr/londrina/onix/prata/4328563
    const m = c.href.match(/socarrao\.com\.br\/([a-z]{2})\/[^/]+\/[^/]+\/[^/]+\/(\d+)/);
    if (!m || !c.modelo) continue;
    const ano = c.specs.map((s) => s.match(/^(19|20)\d{2}$/)?.[0]).find(Boolean);
    const km = c.specs.find((s) => /km/i.test(s));
    const cidade = c.local.replace(/^\([A-Z]{2}\)\s*/, '').trim();
    out.push({
      fonte: 'socarrao',
      idExterno: m[2],
      url: c.href.split('?')[0],
      titulo: [c.marca, c.modelo, c.versao, ano].filter(Boolean).join(' '),
      marca: c.marca || undefined,
      modelo: c.modelo,
      versao: c.versao || undefined,
      ano: ano ? Number(ano) : undefined,
      km: parseKm(km),
      preco: parsePreco(c.rodape.match(/R\$\s*[\d.]+/)?.[0]),
      cidade: cidade || undefined,
      estado: m[1],
      imagem: c.imagem?.startsWith('http') ? c.imagem : undefined,
    });
  }
  return out;
}

export const socarrao: Coletor = {
  nome: 'socarrao',
  porCidade: true,
  // O SóCarrão cobre o Paraná (principalmente Londrina e região).
  aplicavel: (busca) => busca.estado === 'pr',
  url(busca, v, pagina, cidade) {
    const base = `https://www.socarrao.com.br/${busca.estado}/${slug(cidade ?? 'londrina')}/${slug(v.marca)}/${slug(v.modelo)}`;
    return pagina > 1 ? `${base}?pagina=${pagina}` : base;
  },
  async extrair(page) {
    await page.waitForSelector('article.search-vehicle-card', { timeout: 20_000 }).catch(() => undefined);
    return parseCardsSoCarrao((await page.evaluate(SCRIPT)) as CardSoCarrao[]);
  },
};
