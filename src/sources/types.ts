import type { Page } from 'playwright';
import type { Anuncio, Busca, Fonte } from '../types.js';

export interface Coletor {
  nome: Fonte;
  /** false: o site não serve para esta busca (ex.: site regional de outro estado). */
  aplicavel?: (busca: Busca) => boolean;
  /** false: a página não filtra por modelo; percorremos uma vez só e o filtro separa os modelos. */
  porVeiculo?: boolean;
  /** true: o site busca por cidade, então fazemos uma busca para cada cidade da lista. */
  porCidade?: boolean;
  /** Limite de páginas próprio (senão usa MAX_PAGINAS_POR_BUSCA). */
  maxPaginas?: (busca: Busca) => number | undefined;
  /** URL da página `pagina` (começa em 1) da busca para um veículo, opcionalmente numa cidade. */
  url(busca: Busca, veiculo: Busca['veiculos'][number], pagina: number, cidade?: string): string;
  /** Lê os anúncios da página já carregada. */
  extrair(page: Page): Promise<Anuncio[]>;
}
