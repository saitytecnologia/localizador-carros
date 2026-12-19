import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { atendeBusca } from '../src/filtros.js';
import { mobiauto, parsePaginaMobiauto } from '../src/sources/mobiauto.js';
import { olx, parseCardsOlx } from '../src/sources/olx.js';
import { BuscaSchema } from '../src/types.js';
import { parseKm, parsePreco } from '../src/util.js';

const fixture = (n: string) => JSON.parse(readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8'));

const busca = BuscaSchema.parse({
  id: 'teste',
  nome: 'Teste',
  veiculos: [{ marca: 'Chevrolet', modelo: 'Onix' }, { marca: 'Hyundai', modelo: 'HB20' }],
  estado: 'SP',
  cidades: ['sao paulo'],
  anoMin: 2019,
  precoMax: 70000,
  kmMax: 60000,
});

test('util: preço e km', () => {
  assert.equal(parsePreco('R$ 63.500'), 63500);
  assert.equal(parsePreco('R$ 1.234,56'), 1234);
  assert.equal(parsePreco(undefined), undefined);
  assert.equal(parseKm('26000 quilômetros rodados'), 26000);
  assert.equal(parseKm('121.000 km'), 121000);
});

test('olx: lê os cards e ignora o que não é anúncio', () => {
  const a = parseCardsOlx(fixture('olx-cards.json'));
  assert.equal(a.length, 3);
  assert.deepEqual(a[1], {
    fonte: 'olx',
    idExterno: '1560146204',
    url: 'https://sp.olx.com.br/sao-paulo-e-regiao/autos-e-pecas/carros-vans-e-utilitarios/chevrolet-onix-rs-1-0-tb-12v-flex-aut-4p-2023-1560146204',
    titulo: 'Chevrolet Onix RS 1.0 TB 12V Flex Aut. 4P 2023',
    ano: 2023,
    km: 26000,
    preco: 63500,
    cidade: 'São Paulo',
    bairro: 'Usina Piratininga',
    estado: 'sp',
    imagem: 'https://img.olx.com.br/thumbs700x500/76/762660952469362.jpg',
  });
  assert.equal(a[2].imagem, undefined);
});

test('olx: monta a URL com busca por texto, preço e página', () => {
  const u = new URL(olx.url(busca, busca.veiculos[0], 2));
  assert.equal(u.pathname, '/autos-e-pecas/carros-vans-e-utilitarios/estado-sp');
  assert.equal(u.searchParams.get('q'), 'Chevrolet Onix');
  assert.equal(u.searchParams.get('pe'), '70000');
  assert.equal(u.searchParams.get('o'), '2');
  assert.equal(u.searchParams.get('sf'), '1');
});

test('mobiauto: lê o Next.js, descarta vitrine e acha a foto principal', () => {
  const a = parsePaginaMobiauto(fixture('mobiauto-pagina.json'));
  assert.equal(a.length, 2);
  assert.equal(a[0].titulo, 'Hyundai HB20 Comfort Plus 1.0 (Mec.) 2025');
  assert.equal(a[0].preco, 68900);
  assert.equal(a[0].estado, 'sp');
  assert.match(a[0].url, /detalhes\/29987745$/);
  assert.match(a[0].imagem!, /669788846/);
  assert.match(a[1].url, /detalhes\/32575304$/); // sem link na página: usa a URL curta
});

test('mobiauto: URL por estado, marca e modelo', () => {
  assert.equal(mobiauto.url(busca, busca.veiculos[1], 1), 'https://www.mobiauto.com.br/comprar/carros/sp/hyundai/hb20');
  assert.equal(mobiauto.url(busca, busca.veiculos[1], 3), 'https://www.mobiauto.com.br/comprar/carros/sp/hyundai/hb20?page=3');
});

test('filtros: modelo, ano, preço, km e cidade', () => {
  const [hb20s, onix2023, onixSorocaba] = parseCardsOlx(fixture('olx-cards.json'));
  assert.equal(atendeBusca(onix2023, busca), true);
  assert.equal(atendeBusca(hb20s, busca), false); // 2014 e 140 mil km
  assert.equal(atendeBusca(onixSorocaba, busca), false); // cidade fora da lista
  assert.equal(atendeBusca({ ...onix2023, preco: 80000 }, busca), false);
  assert.equal(atendeBusca({ ...onix2023, titulo: 'Fiat Argo 2023' }, busca), false);
});
