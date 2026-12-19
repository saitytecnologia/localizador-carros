// Marcas e modelos de carros da tabela FIPE (API pública parallelum.com.br), para os selects da busca.
const API = 'https://parallelum.com.br/fipe/api/v1/carros/marcas';
const cache = new Map<string, unknown>();

async function buscar<T>(url: string): Promise<T> {
  if (cache.has(url)) return cache.get(url) as T;
  const r = await fetch(url, { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`FIPE respondeu ${r.status}`);
  const dados = (await r.json()) as T;
  cache.set(url, dados);
  return dados;
}

/** "GM - Chevrolet" -> "Chevrolet", "VW - VolksWagen" -> "Volkswagen" */
const nomeMarca = (s: string) => {
  const n = s.replace(/^[A-Z]{2,3}\s*-\s*/, '').trim();
  if (n === n.toUpperCase() && n.length > 3) return n.toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase());
  return n.replace(/^VolksWagen$/i, 'Volkswagen');
};

/** "KICKS Active 1.6 16V Flex Aut." -> "Kicks"; "HB20S Comfort..." -> "HB20S" */
const nomeModelo = (s: string) => {
  const p = s.split(/\s+/)[0].replace(/[^\p{L}\p{N}-]/gu, '');
  return /\d/.test(p) ? p.toUpperCase() : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
};

export async function GET(req: Request) {
  const marca = new URL(req.url).searchParams.get('marca');
  try {
    if (!marca) {
      const lista = await buscar<{ codigo: string; nome: string }[]>(API);
      const marcas = lista.map((m) => ({ codigo: m.codigo, nome: nomeMarca(m.nome) })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      return Response.json(marcas);
    }
    const { modelos } = await buscar<{ modelos: { nome: string }[] }>(`${API}/${encodeURIComponent(marca)}/modelos`);
    const nomes = [...new Set(modelos.map((m) => nomeModelo(m.nome)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    return Response.json(nomes);
  } catch (e) {
    return Response.json({ erro: (e as Error).message }, { status: 502 });
  }
}
