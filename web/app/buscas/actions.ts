'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/db';

const lista = (s: FormDataEntryValue | null) =>
  String(s ?? '')
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
const numero = (s: FormDataEntryValue | null) => (String(s ?? '').trim() ? Number(s) : undefined);
const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const Schema = z.object({
  id: z.string().min(1),
  nome: z.string().min(1, 'Dê um nome para a busca'),
  veiculos: z.array(z.object({ marca: z.string(), modelo: z.string().min(1) })).min(1, 'Informe pelo menos um veículo'),
  estado: z.string().length(2),
  cidades: z.array(z.string()),
  regiao: z.array(z.string()),
  anoMin: z.number().int().optional(),
  anoMax: z.number().int().optional(),
  precoMin: z.number().optional(),
  precoMax: z.number().optional(),
  kmMax: z.number().optional(),
  palavras: z.array(z.string()),
  fontes: z.array(z.enum(['olx', 'mobiauto', 'chavesnamao', 'maringacom', 'socarrao', 'usadosbr', 'veiculosmaringa', 'localiza'])).min(1, 'Escolha pelo menos um site'),
  ativa: z.boolean(),
  intervaloMin: z.number().int().min(5, 'O intervalo mínimo é 5 minutos'),
});

export async function salvarBusca(_: unknown, form: FormData) {
  const nome = String(form.get('nome') ?? '').trim();
  const dados = {
    id: String(form.get('id') || slug(nome)),
    nome,
    // Uma linha por veículo: "marca modelo" (ex.: "chevrolet onix", "hyundai hb20")
    veiculos: form.get('veiculosJson')
      ? (JSON.parse(String(form.get('veiculosJson'))) as { marca: string; modelo: string }[]).map((v) => ({ marca: v.marca.trim(), modelo: v.modelo.trim() }))
      : String(form.get('veiculos') ?? '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [marca, ...resto] = l.split(/\s+/);
        return { marca, modelo: resto.join(' ') };
      }),
    estado: String(form.get('estado') ?? '').toLowerCase(),
    cidades: lista(form.get('cidades')),
    regiao: lista(form.get('regiao')),
    anoMin: numero(form.get('anoMin')),
    anoMax: numero(form.get('anoMax')),
    precoMin: numero(form.get('precoMin')),
    precoMax: numero(form.get('precoMax')),
    kmMax: numero(form.get('kmMax')),
    palavras: lista(form.get('palavras')),
    fontes: form.getAll('fontes').map(String),
    ativa: form.get('ativa') === 'on',
    intervaloMin: numero(form.get('intervaloMin')) ?? 60,
  };
  const r = Schema.safeParse(dados);
  if (!r.success) return { erro: r.error.issues.map((i) => i.message).join('. ') };
  if (r.data.veiculos.some((v) => !v.marca || !v.modelo)) return { erro: 'Escolha marca e modelo de cada veículo' };

  const { id, ...resto } = r.data;
  const definidos = Object.fromEntries(Object.entries(resto).filter(([, x]) => x !== undefined));
  const opcionais = ['anoMin', 'anoMax', 'precoMin', 'precoMax', 'kmMax'] as const;
  const unset: Record<string, ''> = {};
  for (const k of opcionais) if (resto[k] === undefined) unset[k] = '';
  await db().buscas.updateOne(
    { id },
    { $set: { id, ...definidos }, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
    { upsert: true },
  );
  revalidatePath('/buscas');
  redirect('/buscas');
}

export async function alternarBusca(form: FormData) {
  const id = String(form.get('id'));
  const b = await db().buscas.findOne({ id });
  if (b) await db().buscas.updateOne({ id }, { $set: { ativa: !b.ativa } });
  revalidatePath('/buscas');
}

export async function excluirBusca(form: FormData) {
  await db().buscas.deleteOne({ id: String(form.get('id')) });
  revalidatePath('/buscas');
}
