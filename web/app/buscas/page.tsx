import Link from 'next/link';
import { db, NOMES_FONTES } from '@/lib/db';
import { brl, haQuanto } from '@/lib/formato';
import { alternarBusca, excluirBusca } from './actions';
import { FormBusca } from './FormBusca';

export const dynamic = 'force-dynamic';

export default async function Buscas({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  const { editar } = await searchParams;
  const { buscas, anuncios } = db();
  const lista = await buscas.find({}, { projection: { _id: 0 } }).sort({ nome: 1 }).toArray();
  const contagens = Object.fromEntries(
    (await anuncios.aggregate<{ _id: string; n: number }>([{ $unwind: '$buscas' }, { $group: { _id: '$buscas', n: { $sum: 1 } } }]).toArray()).map((c) => [c._id, c.n]),
  );
  const emEdicao = editar ? lista.find((b) => b.id === editar) : undefined;

  return (
    <div className="space-y-6">
      <FormBusca key={emEdicao?.id ?? 'nova'} valores={emEdicao ? { ...emEdicao, ultimaColetaEm: undefined } as never : undefined} />

      <ul className="space-y-3">
        {lista.map((b) => (
          <li key={b.id} className={`rounded-xl border border-stone-200 bg-white p-4 ${b.ativa ? '' : 'opacity-60'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <Link href={`/?busca=${b.id}`} className="font-semibold hover:underline">{b.nome}</Link>
                <p className="text-sm text-stone-600">
                  {b.veiculos.map((v) => `${v.marca} ${v.modelo}`).join(', ')} · {b.estado.toUpperCase()}
                  {b.cidades.length > 0 && ` (${b.cidades.join(', ')}${b.regiao?.length ? ` + ${b.regiao.length} cidades da região` : ''})`}
                </p>
                <p className="text-xs text-stone-500">
                  {[
                    (b.anoMin || b.anoMax) && `ano ${b.anoMin ?? '…'}–${b.anoMax ?? '…'}`,
                    (b.precoMin || b.precoMax) && `${brl(b.precoMin)} a ${brl(b.precoMax)}`,
                    b.kmMax && `até ${b.kmMax.toLocaleString('pt-BR')} km`,
                    b.palavras.length > 0 && `com "${b.palavras.join('", "')}"`,
                    b.fontes.map((f) => NOMES_FONTES[f] ?? f).join(' + '),
                    `a cada ${(b.intervaloMin ?? 60) < 60 ? `${b.intervaloMin} min` : `${(b.intervaloMin ?? 60) / 60} h`}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <p className="text-xs text-stone-400">
                  {contagens[b.id] ?? 0} anúncios · última coleta: {b.ultimaColetaEm ? haQuanto(b.ultimaColetaEm) : 'nunca'}
                </p>
              </div>
              <div className="flex gap-2">
                <Link href={`/buscas?editar=${b.id}`} className="botao-sec">Editar</Link>
                <form action={alternarBusca}>
                  <input type="hidden" name="id" value={b.id} />
                  <button className="botao-sec">{b.ativa ? 'Pausar' : 'Ativar'}</button>
                </form>
                <form action={excluirBusca}>
                  <input type="hidden" name="id" value={b.id} />
                  <button className="botao-sec text-red-700">Excluir</button>
                </form>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
