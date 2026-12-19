import assert from 'node:assert/strict';
import { test } from 'node:test';
import { montarEmail } from '../src/notificar.js';
import type { Alerta } from '../src/types.js';

const base = { buscaId: 'b1', fonte: 'olx' as const, criadoEm: new Date(), enviadoEm: null, url: 'https://x/1' };

test('e-mail agrupa por busca, mostra baixas e escapa HTML', () => {
  const alertas: Alerta[] = [
    { ...base, tipo: 'novo', idExterno: '1', titulo: 'Onix <script>', preco: 60000, ano: 2023, km: 26000, cidade: 'São Paulo' },
    { ...base, tipo: 'baixou', idExterno: '2', titulo: 'HB20', preco: 55000, precoAnterior: 58000 },
  ];
  const { assunto, html, texto } = montarEmail(alertas, { b1: 'Meu carro' });
  assert.match(assunto, /1 anúncio novo e 1 baixa de preço/);
  assert.match(html, /Meu carro/);
  assert.match(html, /Onix &lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /26\.000 km/);
  assert.match(texto, /BAIXOU R\$\s58\.000 -> R\$\s55\.000/);
});

test('e-mail não quebra com km e preço nulos (como vêm do MongoDB)', () => {
  const a = { ...base, tipo: 'novo' as const, idExterno: '3', titulo: 'Versa', preco: null, km: null } as unknown as Alerta;
  const { html, texto } = montarEmail([a], {});
  assert.match(html, /Versa/);
  assert.match(texto, /NOVO —/);
});
