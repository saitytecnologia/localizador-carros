import type { Page } from 'playwright';
import type { Anuncio, Busca, Fonte } from '../types.js';

export interface Coletor {
  nome: Fonte;
  /** URL da página `pagina` (começa em 1) da busca para um veículo. */
  url(busca: Busca, veiculo: Busca['veiculos'][number], pagina: number): string;
  /** Lê os anúncios da página já carregada. */
  extrair(page: Page): Promise<Anuncio[]>;
}
