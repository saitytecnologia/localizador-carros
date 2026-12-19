import { z } from 'zod';

export const FONTES = ['olx', 'mobiauto', 'chavesnamao', 'maringacom', 'socarrao', 'usadosbr', 'veiculosmaringa', 'localiza'] as const;
export type Fonte = (typeof FONTES)[number];

export const BuscaSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'use só letras minúsculas, números e hífen'),
  nome: z.string(),
  veiculos: z.array(z.object({ marca: z.string(), modelo: z.string() })).min(1),
  estado: z.string().length(2).transform((s) => s.toLowerCase()),
  /** Cidades buscadas uma a uma nos sites que permitem (e aceitas no filtro). Vazio = estado todo. */
  cidades: z.array(z.string()).default([]),
  /** Cidades vizinhas também aceitas no filtro, sem busca própria (ex.: região metropolitana). */
  regiao: z.array(z.string()).default([]),
  anoMin: z.number().int().optional(),
  anoMax: z.number().int().optional(),
  precoMin: z.number().optional(),
  precoMax: z.number().optional(),
  kmMax: z.number().optional(),
  /** Palavras que precisam aparecer no título (ex.: "LTZ", "automático"). */
  palavras: z.array(z.string()).default([]),
  fontes: z.array(z.enum(FONTES)).default([...FONTES]),
  ativa: z.boolean().default(true),
  /** De quantos em quantos minutos esta busca deve ser verificada. */
  intervaloMin: z.number().int().min(5).default(60),
});
export type Busca = z.infer<typeof BuscaSchema>;

/** Anúncio já padronizado, igual para todas as fontes. */
export interface Anuncio {
  fonte: Fonte;
  idExterno: string;
  url: string;
  titulo: string;
  marca?: string;
  modelo?: string;
  versao?: string;
  ano?: number;
  km?: number;
  preco?: number;
  cidade?: string;
  estado?: string;
  bairro?: string;
  imagem?: string;
  vendedor?: string;
}

export interface AnuncioSalvo extends Anuncio {
  buscas: string[];
  historicoPreco: { preco: number; em: Date }[];
  primeiraVezEm: Date;
  ultimaVezEm: Date;
}

export type TipoAlerta = 'novo' | 'baixou';

export interface Alerta {
  tipo: TipoAlerta;
  buscaId: string;
  fonte: Fonte;
  idExterno: string;
  titulo: string;
  url: string;
  preco?: number;
  precoAnterior?: number;
  ano?: number;
  km?: number;
  cidade?: string;
  imagem?: string;
  criadoEm: Date;
  enviadoEm: Date | null;
}
