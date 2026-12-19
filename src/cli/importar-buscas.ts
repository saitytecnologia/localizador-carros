import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { colecoes, conectar, desconectar } from '../db.js';
import { BuscaSchema } from '../types.js';

// Uso: npm run buscas:importar [arquivo.json]   (padrão: buscas.json)
const arquivo = process.argv[2] ?? 'buscas.json';
const lista = z.array(BuscaSchema).parse(JSON.parse(readFileSync(arquivo, 'utf8')));
const db = await conectar();
const { buscas } = colecoes(db);
for (const b of lista) {
  await buscas.updateOne({ id: b.id }, { $set: b }, { upsert: true });
  console.log(`✔ ${b.id}: ${b.nome}`);
}
await desconectar();
