'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { salvarBusca } from './actions';

const NOMES = { olx: 'OLX', mobiauto: 'Mobiauto', chavesnamao: 'Chaves na Mão', maringacom: 'Maringa.com (PR)' };
const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

export interface ValoresBusca {
  id?: string;
  nome?: string;
  veiculos?: { marca: string; modelo: string }[];
  estado?: string;
  cidades?: string[];
  regiao?: string[];
  anoMin?: number;
  anoMax?: number;
  precoMin?: number;
  precoMax?: number;
  kmMax?: number;
  palavras?: string[];
  fontes?: string[];
  ativa?: boolean;
  intervaloMin?: number;
}

export function FormBusca({ valores }: { valores?: ValoresBusca }) {
  const [estado, acao, salvando] = useActionState(salvarBusca, null);
  const v = valores ?? {};
  const editando = Boolean(v.id);

  return (
    <form action={acao} className="grid grid-cols-2 gap-3 rounded-xl border border-stone-200 bg-white p-4 md:grid-cols-6">
      <h2 className="col-span-full text-base font-semibold">{editando ? `Editar "${v.nome}"` : 'Nova busca'}</h2>
      {editando && <input type="hidden" name="id" value={v.id} />}
      <div className="col-span-2 md:col-span-3">
        <label className="rotulo">Nome</label>
        <input name="nome" required defaultValue={v.nome} placeholder="Onix ou HB20 até 70 mil" className="campo" />
      </div>
      <div>
        <label className="rotulo">Estado</label>
        <select name="estado" defaultValue={(v.estado ?? 'pr').toUpperCase()} className="campo">
          {UFS.map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>
      </div>
      <div className="col-span-2">
        <label className="rotulo">Cidades (separadas por vírgula, vazio = estado todo)</label>
        <input name="cidades" defaultValue={v.cidades?.join(', ')} placeholder="Maringá, Londrina" className="campo" />
      </div>
      <div className="col-span-2 md:col-span-6">
        <label className="rotulo">Cidades da região também aceitas (sem busca própria)</label>
        <input name="regiao" defaultValue={v.regiao?.join(', ')} placeholder="Sarandi, Paiçandu, Cambé, Ibiporã" className="campo" />
      </div>
      <div className="col-span-2 row-span-2 md:col-span-2">
        <label className="rotulo">Veículos (um por linha: marca modelo)</label>
        <textarea
          name="veiculos"
          required
          rows={4}
          defaultValue={v.veiculos?.map((x) => `${x.marca} ${x.modelo}`).join('\n')}
          placeholder={'chevrolet onix\nhyundai hb20'}
          className="campo"
        />
      </div>
      <div>
        <label className="rotulo">Ano de</label>
        <input name="anoMin" type="number" defaultValue={v.anoMin} className="campo" />
      </div>
      <div>
        <label className="rotulo">Ano até</label>
        <input name="anoMax" type="number" defaultValue={v.anoMax} className="campo" />
      </div>
      <div>
        <label className="rotulo">Km até</label>
        <input name="kmMax" type="number" step="1000" defaultValue={v.kmMax} className="campo" />
      </div>
      <div>
        <label className="rotulo">Preço de</label>
        <input name="precoMin" type="number" step="1000" defaultValue={v.precoMin} className="campo" />
      </div>
      <div>
        <label className="rotulo">Preço até</label>
        <input name="precoMax" type="number" step="1000" defaultValue={v.precoMax} className="campo" />
      </div>
      <div className="col-span-2">
        <label className="rotulo">Palavras obrigatórias no título</label>
        <input name="palavras" defaultValue={v.palavras?.join(', ')} placeholder="automático, LTZ" className="campo" />
      </div>
      <div>
        <label className="rotulo">Verificar a cada</label>
        <select name="intervaloMin" defaultValue={String(v.intervaloMin ?? 60)} className="campo">
          {[15, 30, 60, 120, 180, 360, 720, 1440].map((m) => (
            <option key={m} value={m}>{m < 60 ? `${m} min` : m === 1440 ? '1 dia' : `${m / 60} h`}</option>
          ))}
        </select>
      </div>
      <fieldset className="col-span-2 flex flex-wrap items-center gap-4 text-sm">
        {Object.entries(NOMES).map(([f, nome]) => (
          <label key={f} className="flex items-center gap-1.5">
            <input type="checkbox" name="fontes" value={f} defaultChecked={v.fontes ? v.fontes.includes(f) : true} />
            {nome}
          </label>
        ))}
        <label className="flex items-center gap-1.5">
          <input type="checkbox" name="ativa" defaultChecked={v.ativa ?? true} /> ativa
        </label>
      </fieldset>
      {estado?.erro && <p className="col-span-full text-sm text-red-700">{estado.erro}</p>}
      <div className="col-span-full flex gap-2">
        <button className="botao" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar busca'}</button>
        {editando && <Link href="/buscas" className="botao-sec">Cancelar</Link>}
      </div>
    </form>
  );
}
