'use client';

import { useEffect, useMemo, useState } from 'react';
import { cidadesProximas, maisProximo, type Municipio } from '@/lib/geo';

const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Campo de múltipla escolha com busca: digita, escolhe na lista, vira uma "etiqueta". */
function MultiSelect({
  opcoes,
  valor,
  onChange,
  placeholder,
}: {
  opcoes: string[];
  valor: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
}) {
  const [texto, setTexto] = useState('');
  const [aberto, setAberto] = useState(false);
  const filtradas = useMemo(() => {
    const t = semAcento(texto);
    return opcoes.filter((o) => !valor.includes(o) && semAcento(o).includes(t)).slice(0, 50);
  }, [opcoes, valor, texto]);

  const adicionar = (o: string) => {
    onChange([...valor, o]);
    setTexto('');
    setAberto(false); // fecha a lista para ela não cobrir os botões de baixo
  };

  return (
    <div className="relative">
      <div className="campo flex max-h-28 min-h-[42px] flex-wrap items-center gap-1.5 overflow-y-auto py-1.5">
        {valor.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
            {v}
            <button type="button" aria-label={`Remover ${v}`} onClick={() => onChange(valor.filter((x) => x !== v))} className="text-emerald-700 hover:text-red-700">
              ×
            </button>
          </span>
        ))}
        <input
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setAberto(true);
          }}
          onFocus={() => setAberto(true)}
          onBlur={() => setTimeout(() => setAberto(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (filtradas[0]) adicionar(filtradas[0]);
            }
            if (e.key === 'Backspace' && !texto && valor.length) onChange(valor.slice(0, -1));
          }}
          placeholder={valor.length ? '' : placeholder}
          className="min-w-[8rem] flex-1 bg-transparent text-sm outline-none"
        />
      </div>
      {aberto && filtradas.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-stone-200 bg-white py-1 text-sm shadow-lg">
          {filtradas.map((o) => (
            <li key={o}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => adicionar(o)} className="w-full px-3 py-1.5 text-left hover:bg-emerald-50">
                {o}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SeletorCidades({ estado, cidadesIniciais, regiaoInicial }: { estado: string; cidadesIniciais: string[]; regiaoInicial: string[] }) {
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [cidades, setCidades] = useState(cidadesIniciais);
  const [regiao, setRegiao] = useState(regiaoInicial);
  const [raio, setRaio] = useState(50);
  const [aviso, setAviso] = useState('');
  const [estadoCarregado, setEstadoCarregado] = useState(estado);

  useEffect(() => {
    let vivo = true;
    fetch(`/api/municipios?uf=${estado}`)
      .then((r) => r.json())
      .then((lista: Municipio[]) => {
        if (!vivo) return;
        setMunicipios(lista);
        // Trocou de estado: as cidades escolhidas antes não valem mais.
        if (estado !== estadoCarregado) {
          setCidades([]);
          setRegiao([]);
          setEstadoCarregado(estado);
        }
      });
    return () => {
      vivo = false;
    };
  }, [estado]); // eslint-disable-line react-hooks/exhaustive-deps

  const nomes = useMemo(() => municipios.map((m) => m.nome), [municipios]);

  const sugerir = (referencias: Municipio[]) => {
    const proximas = cidadesProximas(referencias, municipios, raio).map((m) => m.nome).filter((n) => !cidades.includes(n));
    setRegiao(proximas);
    setAviso(proximas.length ? `${proximas.length} cidades a até ${raio} km.` : `Nenhuma cidade a até ${raio} km.`);
  };

  const sugerirDasEscolhidas = () => {
    const refs = municipios.filter((m) => cidades.includes(m.nome));
    if (!refs.length) return setAviso('Escolha pelo menos uma cidade principal, ou use sua localização.');
    sugerir(refs);
  };

  const usarLocalizacao = () => {
    if (!navigator.geolocation) return setAviso('Seu navegador não informa a localização.');
    setAviso('Pegando sua localização…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const perto = maisProximo({ lat: pos.coords.latitude, lon: pos.coords.longitude }, municipios);
        if (!perto) return setAviso('Não achei sua cidade neste estado.');
        const novas = cidades.includes(perto.nome) ? cidades : [...cidades, perto.nome];
        setCidades(novas);
        const refs = municipios.filter((m) => novas.includes(m.nome));
        const proximas = cidadesProximas(refs, municipios, raio).map((m) => m.nome).filter((n) => !novas.includes(n));
        setRegiao(proximas);
        setAviso(`Você está perto de ${perto.nome}. ${proximas.length} cidades a até ${raio} km.`);
      },
      () => setAviso('Não consegui sua localização (permissão negada?). Escolha a cidade na lista.'),
      { timeout: 10_000 },
    );
  };

  return (
    <>
      <input type="hidden" name="cidades" value={cidades.join(',')} />
      <input type="hidden" name="regiao" value={regiao.join(',')} />
      <div className="col-span-2 md:col-span-3">
        <label className="rotulo">Cidades principais (vazio = estado todo)</label>
        <MultiSelect opcoes={nomes} valor={cidades} onChange={setCidades} placeholder={municipios.length ? 'Digite para buscar, ex.: Maringá' : 'Carregando cidades…'} />
      </div>
      <div className="col-span-2 md:col-span-3">
        <label className="rotulo">Cidades da região também aceitas</label>
        <MultiSelect opcoes={nomes.filter((n) => !cidades.includes(n))} valor={regiao} onChange={setRegiao} placeholder="Sarandi, Cambé…" />
      </div>
      <div className="col-span-full flex flex-wrap items-center gap-2 text-sm">
        <span className="text-stone-600">Sugerir cidades num raio de</span>
        <select value={raio} onChange={(e) => setRaio(Number(e.target.value))} className="campo w-auto py-1.5">
          {[20, 30, 50, 80, 100, 150].map((r) => (
            <option key={r} value={r}>{r} km</option>
          ))}
        </select>
        <button type="button" onClick={sugerirDasEscolhidas} className="botao-sec py-1.5">Das cidades principais</button>
        <button type="button" onClick={usarLocalizacao} className="botao-sec py-1.5">📍 Da minha localização</button>
        {regiao.length > 0 && (
          <button type="button" onClick={() => setRegiao([])} className="text-xs text-stone-500 underline">limpar região</button>
        )}
        {aviso && <span className="text-xs text-stone-500">{aviso}</span>}
      </div>
    </>
  );
}
