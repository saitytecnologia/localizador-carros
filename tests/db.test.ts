import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Db } from 'mongodb';
import type { Anuncio } from '../src/types.js';

let servidor: MongoMemoryServer;
let db: Db;
let mod: typeof import('../src/db.js');

before(async () => {
  servidor = await MongoMemoryServer.create();
  process.env.MONGODB_URI = servidor.getUri();
  process.env.MONGODB_DB = 'teste';
  mod = await import('../src/db.js');
  db = await mod.conectar();
});

after(async () => {
  await mod.desconectar();
  await servidor.stop();
});

const anuncio: Anuncio = { fonte: 'olx', idExterno: '123', url: 'https://x/123', titulo: 'Chevrolet Onix 2023', preco: 60000 };

test('detecta anúncio novo, preço igual, queda e alta de preço', async () => {
  const t = (d: number) => new Date(2026, 0, d);
  assert.deepEqual(await mod.salvarAnuncio(db, anuncio, 'b1', t(1)), { mudanca: 'novo' });
  assert.deepEqual(await mod.salvarAnuncio(db, anuncio, 'b1', t(2)), { mudanca: null });
  assert.deepEqual(await mod.salvarAnuncio(db, { ...anuncio, preco: 57000 }, 'b1', t(3)), { mudanca: 'baixou', precoAnterior: 60000 });
  assert.deepEqual(await mod.salvarAnuncio(db, { ...anuncio, preco: 59000 }, 'b1', t(4)), { mudanca: null });

  const salvo = await mod.colecoes(db).anuncios.findOne({ idExterno: '123' });
  assert.deepEqual(salvo!.historicoPreco.map((h) => h.preco), [60000, 57000, 59000]);
  assert.deepEqual(salvo!.primeiraVezEm, t(1));
  assert.deepEqual(salvo!.ultimaVezEm, t(4));
});

test('o mesmo anúncio conta como novo para outra busca', async () => {
  assert.deepEqual(await mod.salvarAnuncio(db, anuncio, 'b2'), { mudanca: 'novo' });
  const salvo = await mod.colecoes(db).anuncios.findOne({ idExterno: '123' });
  assert.deepEqual(salvo!.buscas, ['b1', 'b2']);
});
