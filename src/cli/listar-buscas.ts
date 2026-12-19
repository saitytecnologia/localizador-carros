import { colecoes, conectar, desconectar } from '../db.js';

const db = await conectar();
const { buscas, anuncios } = colecoes(db);
for (const b of await buscas.find().toArray()) {
  const n = await anuncios.countDocuments({ buscas: b.id });
  console.log(`${b.ativa ? '●' : '○'} ${b.id} — ${b.nome} — ${n} anúncios — última coleta: ${b.ultimaColetaEm?.toLocaleString('pt-BR') ?? 'nunca'}`);
}
await desconectar();
