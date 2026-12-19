import type { Anuncio } from '../types.js';
import { parseKm, parsePreco } from '../util.js';
import type { Coletor } from './types.js';

/** Dados crus de um card da OLX, como lidos do HTML. */
export interface CardOlx {
  titulo: string;
  href: string;
  preco?: string;
  detalhes: string[];
  local?: string;
  imagem?: string;
}

// Roda dentro da página (string para não depender de transpilação).
const SCRIPT = `
[...document.querySelectorAll('section.olx-adcard')].map((c) => {
  const a = c.querySelector('a[data-testid="adcard-link"]');
  const img = c.querySelector('picture source[type="image/jpeg"], picture img');
  return {
    titulo: (a && (a.getAttribute('title') || a.textContent) || '').trim(),
    href: a ? a.href : '',
    preco: (c.querySelector('.olx-adcard__price') || {}).textContent,
    detalhes: [...c.querySelectorAll('.olx-adcard__detail')].map((d) => d.getAttribute('aria-label') || d.textContent || ''),
    local: ((c.querySelector('.olx-adcard__location') || {}).textContent || '').trim(),
    imagem: img ? (img.getAttribute('srcset') || img.getAttribute('src') || '').split(' ')[0] : undefined,
  };
})`;

export function parseCardsOlx(cards: CardOlx[]): Anuncio[] {
  const out: Anuncio[] = [];
  for (const c of cards) {
    const id = c.href.match(/-(\d+)(?:\?|$)/)?.[1];
    if (!id || !c.titulo) continue;
    const ano = c.titulo.match(/\b(19|20)\d{2}\s*$/)?.[0];
    const kmTxt = c.detalhes.find((d) => /quil[ôo]metros|km/i.test(d));
    const [cidade, bairro] = (c.local ?? '').split(',').map((s) => s.trim());
    const estado = c.href.match(/^https:\/\/([a-z]{2})\.olx\.com\.br/)?.[1];
    out.push({
      fonte: 'olx',
      idExterno: id,
      url: c.href.split('?')[0],
      titulo: c.titulo,
      ano: ano ? Number(ano) : undefined,
      km: parseKm(kmTxt),
      preco: parsePreco(c.preco),
      cidade: cidade || undefined,
      bairro: bairro || undefined,
      estado,
      imagem: c.imagem || undefined,
    });
  }
  return out;
}

export const olx: Coletor = {
  nome: 'olx',
  // A OLX só filtra por estado de forma confiável. Quando a busca é por cidades, olhamos mais
  // páginas (as mais recentes do estado) e o filtro de cidade separa as que interessam.
  maxPaginas: (busca) => (busca.cidades.length ? 6 : undefined),
  url(busca, v, pagina) {
    // O caminho /marca/modelo não filtra de verdade na OLX; a busca por texto (q) sim.
    const base = `https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios/estado-${busca.estado}`;
    const qs = new URLSearchParams({ q: `${v.marca} ${v.modelo}`, sf: '1' }); // sf=1: mais recentes primeiro
    if (busca.precoMin) qs.set('ps', String(busca.precoMin));
    if (busca.precoMax) qs.set('pe', String(busca.precoMax));
    if (pagina > 1) qs.set('o', String(pagina));
    return `${base}?${qs}`;
  },
  async extrair(page) {
    await page.waitForSelector('section.olx-adcard', { timeout: 20_000 }).catch(() => undefined);
    const cards = (await page.evaluate(SCRIPT)) as CardOlx[];
    return parseCardsOlx(cards);
  },
};
