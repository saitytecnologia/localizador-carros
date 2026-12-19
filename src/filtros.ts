import type { Anuncio, Busca } from './types.js';
import { normalizar, slug } from './util.js';

/** Verifica se o anúncio atende aos filtros da busca (os sites nem sempre filtram tudo na URL). */
export function atendeBusca(a: Anuncio, b: Busca): boolean {
  const titulo = normalizar(`${a.titulo} ${a.marca ?? ''} ${a.modelo ?? ''}`);
  const algumVeiculo = b.veiculos.some((v) => titulo.includes(normalizar(v.modelo)));
  if (!algumVeiculo) return false;
  if (b.anoMin && a.ano && a.ano < b.anoMin) return false;
  if (b.anoMax && a.ano && a.ano > b.anoMax) return false;
  if (b.precoMin && a.preco && a.preco < b.precoMin) return false;
  if (b.precoMax && (!a.preco || a.preco > b.precoMax)) return false;
  if (b.kmMax && a.km !== undefined && a.km > b.kmMax) return false;
  if (b.cidades.length && a.cidade) {
    const aceitas = [...b.cidades, ...b.regiao].map(slug);
    if (!aceitas.includes(slug(a.cidade))) return false;
  }
  if (b.palavras.length && !b.palavras.every((p) => titulo.includes(normalizar(p)))) return false;
  return true;
}
