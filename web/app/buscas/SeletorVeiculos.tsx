'use client';

import { useEffect, useState } from 'react';

type Veiculo = { marca: string; modelo: string };
type Marca = { codigo: string; nome: string };

const igual = (a: string, b: string) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0;

function Linha({ v, marcas, onChange, onRemover }: { v: Veiculo; marcas: Marca[] | null; onChange: (v: Veiculo) => void; onRemover?: () => void }) {
  const [modelos, setModelos] = useState<string[] | null>(null);
  const [livre, setLivre] = useState(false);
  const codigo = marcas?.find((m) => igual(m.nome, v.marca))?.codigo;

  useEffect(() => {
    if (!codigo) return setModelos(null);
    let vivo = true;
    setModelos(null);
    fetch(`/api/fipe?marca=${codigo}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((l: string[]) => vivo && setModelos(l));
    return () => {
      vivo = false;
    };
  }, [codigo]);

  // Sem a lista da FIPE (sem internet, por exemplo), cai para texto livre.
  if (livre || (marcas !== null && marcas.length === 0)) {
    return (
      <div className="flex gap-2">
        <input value={v.marca} onChange={(e) => onChange({ ...v, marca: e.target.value })} placeholder="Marca (ex.: Nissan)" className="campo" />
        <input value={v.modelo} onChange={(e) => onChange({ ...v, modelo: e.target.value })} placeholder="Modelo (ex.: Versa)" className="campo" />
        {onRemover && <button type="button" onClick={onRemover} className="botao-sec px-2" aria-label="Remover veículo">×</button>}
      </div>
    );
  }

  const listaMarcas = marcas ?? [];
  const opcoesModelo = modelos ?? [];
  const modeloForaDaLista = v.modelo && !opcoesModelo.some((m) => igual(m, v.modelo));

  return (
    <div className="flex gap-2">
      <select value={listaMarcas.find((m) => igual(m.nome, v.marca))?.nome ?? v.marca} onChange={(e) => onChange({ marca: e.target.value, modelo: '' })} className="campo">
        <option value="">{marcas === null ? 'Carregando marcas…' : 'Marca…'}</option>
        {v.marca && !codigo && <option value={v.marca}>{v.marca}</option>}
        {listaMarcas.map((m) => (
          <option key={m.codigo} value={m.nome}>{m.nome}</option>
        ))}
      </select>
      <select
        value={opcoesModelo.find((m) => igual(m, v.modelo)) ?? v.modelo}
        onChange={(e) => (e.target.value === '__outro' ? setLivre(true) : onChange({ ...v, modelo: e.target.value }))}
        disabled={!v.marca}
        className="campo"
      >
        <option value="">{v.marca && codigo && !modelos ? 'Carregando…' : 'Modelo…'}</option>
        {modeloForaDaLista && <option value={v.modelo}>{v.modelo}</option>}
        {opcoesModelo.map((m) => (
          <option key={m} value={m}>{m}</option>
        ))}
        <option value="__outro">Outro (digitar)…</option>
      </select>
      {onRemover && <button type="button" onClick={onRemover} className="botao-sec px-2" aria-label="Remover veículo">×</button>}
    </div>
  );
}

export function SeletorVeiculos({ iniciais }: { iniciais: Veiculo[] }) {
  const [veiculos, setVeiculos] = useState<Veiculo[]>(iniciais.length ? iniciais : [{ marca: '', modelo: '' }]);
  const [marcas, setMarcas] = useState<Marca[] | null>(null);

  useEffect(() => {
    fetch('/api/fipe')
      .then((r) => (r.ok ? r.json() : []))
      .then((l: Marca[]) => setMarcas(Array.isArray(l) ? l : []))
      .catch(() => setMarcas([]));
  }, []);

  const validos = veiculos.filter((v) => v.marca.trim() && v.modelo.trim());

  return (
    <div className="col-span-2 md:col-span-6">
      <label className="rotulo">Veículos (marca e modelo, sem versão nem ano: use os campos de ano e "palavras no título")</label>
      <input type="hidden" name="veiculosJson" value={JSON.stringify(validos)} />
      <div className="space-y-2">
        {veiculos.map((v, i) => (
          <Linha
            key={i}
            v={v}
            marcas={marcas}
            onChange={(nv) => setVeiculos(veiculos.map((x, j) => (j === i ? nv : x)))}
            onRemover={veiculos.length > 1 ? () => setVeiculos(veiculos.filter((_, j) => j !== i)) : undefined}
          />
        ))}
      </div>
      <button type="button" onClick={() => setVeiculos([...veiculos, { marca: '', modelo: '' }])} className="mt-2 text-sm font-medium text-emerald-700 hover:underline">
        + adicionar outro modelo
      </button>
    </div>
  );
}
