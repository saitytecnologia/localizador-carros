import type { Anuncio, Busca } from './types.js';
import { normalizar, slug } from './util.js';

/**
 * A tarefa agendada roda a cada poucos minutos; cada busca só é coletada quando já passou o
 * intervalo dela. A folga de 3 minutos evita pular uma rodada por causa de segundos de atraso.
 */
export function estaNaHora(b: { intervaloMin?: number; ultimaColetaEm?: Date | null }, agora = new Date()): boolean {
  if (!b.ultimaColetaEm) return true;
  const passou = (agora.getTime() - new Date(b.ultimaColetaEm).getTime()) / 60000;
  return passou >= (b.intervaloMin ?? 60) - 3;
}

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
