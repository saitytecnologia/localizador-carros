import 'server-only';
import { MongoClient } from 'mongodb';

export type Fonte = 'olx' | 'mobiauto' | 'chavesnamao' | 'maringacom' | 'socarrao' | 'usadosbr' | 'veiculosmaringa' | 'localiza';
export const NOMES_FONTES: Record<Fonte, string> = { olx: 'OLX', mobiauto: 'Mobiauto', chavesnamao: 'Chaves na Mão', maringacom: 'Maringa.com', socarrao: 'SóCarrão', usadosbr: 'UsadosBR', veiculosmaringa: 'Veículos Maringá', localiza: 'Localiza Seminovos' };

export interface Busca {
  id: string;
  nome: string;
  veiculos: { marca: string; modelo: string }[];
  estado: string;
  cidades: string[];
  regiao?: string[];
  anoMin?: number;
  anoMax?: number;
  precoMin?: number;
  precoMax?: number;
  kmMax?: number;
  palavras: string[];
  fontes: Fonte[];
  ativa: boolean;
  intervaloMin?: number;
  ultimaColetaEm?: Date | null;
}

export interface Anuncio {
  fonte: Fonte;
  idExterno: string;
  url: string;
  titulo: string;
  ano?: number;
  km?: number;
  preco?: number;
  cidade?: string;
  estado?: string;
  bairro?: string;
  imagem?: string;
  vendedor?: string;
  buscas: string[];
  historicoPreco: { preco: number; em: Date }[];
  primeiraVezEm: Date;
  ultimaVezEm: Date;
}

const g = globalThis as unknown as { _mongo?: MongoClient };

export function db() {
  g._mongo ??= new MongoClient(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017', { ignoreUndefined: true });
  const d = g._mongo.db(process.env.MONGODB_DB ?? 'localizador_carros');
  return {
    buscas: d.collection<Busca>('buscas'),
    anuncios: d.collection<Anuncio>('anuncios'),
  };
}
