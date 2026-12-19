import municipios from '@/data/municipios.json';

// Municípios com coordenadas (fonte: github.com/kelvins/municipios-brasileiros, licença MIT).
const dados = municipios as unknown as Record<string, [string, number, number][]>;

export function GET(req: Request) {
  const uf = new URL(req.url).searchParams.get('uf')?.toUpperCase() ?? '';
  const lista = dados[uf];
  if (!lista) return Response.json({ erro: 'UF inválida' }, { status: 400 });
  return Response.json(lista.map(([nome, lat, lon]) => ({ nome, lat, lon })), {
    headers: { 'Cache-Control': 'public, max-age=86400' },
  });
}
