import { MongoClient, type Db } from 'mongodb';
import { config } from './config.js';
import type { Alerta, Anuncio, AnuncioSalvo, Busca, TipoAlerta } from './types.js';

export type BuscaSalva = Busca & { ultimaColetaEm?: Date | null };

let client: MongoClient | null = null;

export async function conectar(): Promise<Db> {
  // ignoreUndefined: campo sem valor não é gravado (em vez de virar null no banco).
  client ??= new MongoClient(config.mongoUri, { ignoreUndefined: true });
  await client.connect();
  const db = client.db(config.mongoDb);
  await Promise.all([
    db.collection('anuncios').createIndex({ fonte: 1, idExterno: 1 }, { unique: true }),
    db.collection('anuncios').createIndex({ buscas: 1, ultimaVezEm: -1 }),
    db.collection('alertas').createIndex({ enviadoEm: 1, criadoEm: 1 }),
    db.collection('buscas').createIndex({ id: 1 }, { unique: true }),
  ]);
  return db;
}

export async function desconectar() {
  await client?.close();
  client = null;
}

export const colecoes = (db: Db) => ({
  buscas: db.collection<BuscaSalva>('buscas'),
  anuncios: db.collection<AnuncioSalvo>('anuncios'),
  alertas: db.collection<Alerta>('alertas'),
});

/**
 * Salva o anúncio e devolve o que mudou: 'novo' (nunca visto), 'baixou' (preço menor
 * que o último) ou null.
 */
export async function salvarAnuncio(
  db: Db,
  a: Anuncio,
  buscaId: string,
  agora = new Date(),
): Promise<{ mudanca: TipoAlerta | null; precoAnterior?: number }> {
  const { anuncios } = colecoes(db);
  const atual = await anuncios.findOne({ fonte: a.fonte, idExterno: a.idExterno });

  if (!atual) {
    await anuncios.insertOne({
      ...a,
      buscas: [buscaId],
      historicoPreco: a.preco ? [{ preco: a.preco, em: agora }] : [],
      primeiraVezEm: agora,
      ultimaVezEm: agora,
    });
    return { mudanca: 'novo' };
  }

  const ultimoPreco = atual.historicoPreco.at(-1)?.preco;
  const mudouPreco = a.preco !== undefined && a.preco !== ultimoPreco;
  await anuncios.updateOne(
    { _id: atual._id },
    {
      $set: { ...a, ultimaVezEm: agora },
      $addToSet: { buscas: buscaId },
      ...(mudouPreco ? { $push: { historicoPreco: { preco: a.preco!, em: agora } } } : {}),
    },
  );
  const jaEraDaBusca = atual.buscas.includes(buscaId);
  if (!jaEraDaBusca) return { mudanca: 'novo' };
  if (mudouPreco && ultimoPreco !== undefined && a.preco! < ultimoPreco) {
    return { mudanca: 'baixou', precoAnterior: ultimoPreco };
  }
  return { mudanca: null };
}
