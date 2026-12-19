import Link from 'next/link';
import type { Document } from 'mongodb';
import { db, NOMES_FONTES, type Anuncio } from '@/lib/db';
import { brl, haQuanto } from '@/lib/formato';

export const dynamic = 'force-dynamic';

type Params = Record<string, string | undefined>;
const POR_PAGINA = 60;

export default async function Anuncios({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const { buscas, anuncios } = db();
  const listaBuscas = await buscas.find({}, { projection: { id: 1, nome: 1 } }).toArray();

  const filtro: Document = {};
  if (p.busca) filtro.buscas = p.busca;
  if (p.fonte) filtro.fonte = p.fonte;
  if (p.precoMax) filtro.preco = { $lte: Number(p.precoMax) };
  if (p.anoMin) filtro.ano = { $gte: Number(p.anoMin) };
  if (p.kmMax) filtro.km = { $lte: Number(p.kmMax) };
  if (p.q) filtro.titulo = { $regex: p.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (p.noAr !== '0') filtro.ultimaVezEm = { $gte: new Date(Date.now() - 2 * 864e5) };

  const ordem = p.ordem ?? 'recentes';
  const sort: Document =
    ordem === 'preco' ? { preco: 1 } : ordem === 'km' ? { km: 1 } : ordem === 'baixou' ? { queda: -1, preco: 1 } : { primeiraVezEm: -1 };
  const pagina = Math.max(1, Number(p.pagina ?? 1));

  const [itens, total] = await Promise.all([
    anuncios
      .aggregate<Anuncio & { queda: number }>([
        { $match: filtro },
        { $addFields: { queda: { $subtract: [{ $max: '$historicoPreco.preco' }, { $ifNull: ['$preco', 0] }] } } },
        ...(ordem === 'baixou' ? [{ $match: { queda: { $gt: 0 } } }] : []),
        { $sort: sort },
        { $skip: (pagina - 1) * POR_PAGINA },
        { $limit: POR_PAGINA },
      ])
      .toArray(),
    anuncios.countDocuments(filtro),
  ]);

  const link = (mudar: Params) => {
    const qs = new URLSearchParams(Object.entries({ ...p, ...mudar }).filter(([, v]) => v) as [string, string][]);
    return `/?${qs}`;
  };

  return (
    <div className="space-y-5">
      <form className="grid grid-cols-2 gap-3 rounded-xl border border-stone-200 bg-white p-4 md:grid-cols-8">
        <div className="col-span-2">
          <label className="rotulo">Busca</label>
          <select name="busca" defaultValue={p.busca ?? ''} className="campo">
            <option value="">Todas</option>
            {listaBuscas.map((b) => (
              <option key={b.id} value={b.id}>{b.nome}</option>
            ))}
          </select>
        </div>
        <div className="col-span-2">
          <label className="rotulo">Texto no título</label>
          <input name="q" defaultValue={p.q} placeholder="ex.: LTZ, automático" className="campo" />
        </div>
        <div>
          <label className="rotulo">Preço até</label>
          <input name="precoMax" type="number" step="1000" defaultValue={p.precoMax} className="campo" />
        </div>
        <div>
          <label className="rotulo">Ano a partir</label>
          <input name="anoMin" type="number" defaultValue={p.anoMin} className="campo" />
        </div>
        <div>
          <label className="rotulo">Km até</label>
          <input name="kmMax" type="number" step="5000" defaultValue={p.kmMax} className="campo" />
        </div>
        <div>
          <label className="rotulo">Site</label>
          <select name="fonte" defaultValue={p.fonte ?? ''} className="campo">
            <option value="">Todos</option>
            <option value="olx">OLX</option>
            <option value="mobiauto">Mobiauto</option>
            <option value="chavesnamao">Chaves na Mão</option>
            <option value="maringacom">Maringa.com</option>
            <option value="socarrao">SóCarrão</option>
            <option value="usadosbr">UsadosBR</option>
            <option value="veiculosmaringa">Veículos Maringá</option>
            <option value="localiza">Localiza Seminovos</option>
          </select>
        </div>
        <div className="col-span-2">
          <label className="rotulo">Ordenar por</label>
          <select name="ordem" defaultValue={ordem} className="campo">
            <option value="recentes">Mais recentes</option>
            <option value="preco">Menor preço</option>
            <option value="km">Menor km</option>
            <option value="baixou">Maior queda de preço</option>
          </select>
        </div>
        <label className="col-span-2 flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" name="noAr" value="0" defaultChecked={p.noAr === '0'} /> incluir anúncios que saíram do ar
        </label>
        <div className="col-span-2 flex items-end gap-2 md:col-start-7">
          <button className="botao w-full">Filtrar</button>
          <Link href="/" className="botao-sec">Limpar</Link>
        </div>
      </form>

      <p className="text-sm text-stone-600">{total.toLocaleString('pt-BR')} anúncios</p>

      {itens.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 p-10 text-center text-stone-500">
          Nenhum anúncio por aqui ainda. Cadastre uma busca em <Link href="/buscas" className="underline">Minhas buscas</Link> e rode <code>npm run coletar</code>.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {itens.map((a) => (
            <li key={`${a.fonte}-${a.idExterno}`} className="overflow-hidden rounded-xl border border-stone-200 bg-white">
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="block">
                <div className="aspect-[4/3] bg-stone-100">
                  {a.imagem && <img src={a.imagem} alt="" loading="lazy" className="h-full w-full object-cover" />}
                </div>
                <div className="space-y-1 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 text-sm font-semibold">{a.titulo}</h3>
                    <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-stone-600">{NOMES_FONTES[a.fonte] ?? a.fonte}</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold">{brl(a.preco)}</span>
                    {a.queda > 0 && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                        ↓ {brl(a.queda)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-600">
                    {[a.ano, a.km !== undefined ? `${a.km.toLocaleString('pt-BR')} km` : null, a.cidade].filter(Boolean).join(' · ')}
                  </p>
                  {a.historicoPreco.length > 1 && (
                    <p className="text-[11px] text-stone-500">Preços: {a.historicoPreco.map((h) => brl(h.preco)).join(' → ')}</p>
                  )}
                  <p className="text-[11px] text-stone-400">visto pela 1ª vez {haQuanto(a.primeiraVezEm)}</p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}

      {total > POR_PAGINA && (
        <div className="flex justify-center gap-2">
          {pagina > 1 && <Link href={link({ pagina: String(pagina - 1) })} className="botao-sec">← Anterior</Link>}
          <span className="px-3 py-2 text-sm">Página {pagina} de {Math.ceil(total / POR_PAGINA)}</span>
          {pagina * POR_PAGINA < total && <Link href={link({ pagina: String(pagina + 1) })} className="botao-sec">Próxima →</Link>}
        </div>
      )}
    </div>
  );
}
