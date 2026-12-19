import type { Fonte } from '../types.js';
import { chavesnamao } from './chavesnamao.js';
import { maringacom } from './maringacom.js';
import { mobiauto } from './mobiauto.js';
import { olx } from './olx.js';
import type { Coletor } from './types.js';

/** Para adicionar um site novo: crie src/sources/<site>.ts e registre aqui. */
export const coletores: Record<Fonte, Coletor> = { olx, mobiauto, chavesnamao, maringacom };
