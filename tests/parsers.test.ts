import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { atendeBusca, estaNaHora } from '../src/filtros.js';
import { chavesnamao, parseItensChaves } from '../src/sources/chavesnamao.js';
import { parseCardsMaringaCom, maringacom } from '../src/sources/maringacom.js';
import { parseCardsSoCarrao, socarrao } from '../src/sources/socarrao.js';
import { parseVeiculosUsadosBr, usadosbr } from '../src/sources/usadosbr.js';
import { parseCardsVeiculosMaringa, veiculosmaringa } from '../src/sources/veiculosmaringa.js';
import { localiza, parseItensLocaliza } from '../src/sources/localiza.js';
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

test('chaves na mão: lê o JSON-LD, inclusive itens incompletos', () => {
  const a = parseItensChaves(fixture('chavesnamao-itens.json'));
  assert.equal(a.length, 2);
  assert.deepEqual(a[0], {
    fonte: 'chavesnamao',
    idExterno: '9184338',
    url: 'https://www.chavesnamao.com.br/carro/pr-maringa/volkswagen-nivus-1.0-tsi-200-comfortline-4p-2024-automatico-azul-RS99900/id-9184338/',
    titulo: 'VOLKSWAGEN NIVUS 2024 1.0 TSI 200 COMFORTLINE 4P',
    marca: 'VOLKSWAGEN',
    modelo: 'NIVUS',
    ano: 2024,
    km: 59000,
    preco: 99900,
    cidade: 'Maringa',
    estado: 'pr',
    imagem: 'https://www.chavesnamao.com.br/imn/0600x0400/A/veiculos/1046351/9184338/volkswagen-nivus-em-maringa-pr-104c1e0fbeed-00.jpg',
    vendedor: 'MONTE CARLO MULTIMARCAS',
  });
  assert.equal(a[1].preco, 104900);
  assert.equal(a[1].ano, 2025);
  assert.equal(a[1].cidade, 'Sao Jorge Do Ivai');
});

test('buscas por cidade: Mobiauto e Chaves na Mão montam a URL da cidade', () => {
  const pr = BuscaSchema.parse({ ...busca, estado: 'PR', cidades: ['Maringá', 'Londrina'] });
  assert.equal(mobiauto.url(pr, pr.veiculos[0], 1, 'Maringá'), 'https://www.mobiauto.com.br/comprar/carros/pr-maringa/chevrolet/onix');
  assert.equal(chavesnamao.url(pr, pr.veiculos[1], 2, 'Londrina'), 'https://www.chavesnamao.com.br/carros/pr-londrina/hyundai-hb20/?pg=2');
  assert.equal(chavesnamao.url(pr, pr.veiculos[0], 1), 'https://www.chavesnamao.com.br/carros/pr/chevrolet-onix/');
  assert.equal(olx.maxPaginas?.(pr), 6);
});

test('filtros: cidade da região é aceita, acentos não importam', () => {
  const pr = BuscaSchema.parse({ ...busca, estado: 'PR', cidades: ['Maringá'], regiao: ['São Jorge do Ivaí'], anoMin: undefined, precoMax: undefined, kmMax: undefined });
  const [, onix] = parseItensChaves(fixture('chavesnamao-itens.json'));
  assert.equal(atendeBusca(onix, pr), true);
  assert.equal(atendeBusca({ ...onix, cidade: 'Curitiba' }, pr), false);
});

test('maringa.com: lê os cards e junta a versão ao título', () => {
  const a = parseCardsMaringaCom(fixture('maringacom-cards.json'));
  assert.equal(a.length, 2);
  assert.deepEqual(a[0], {
    fonte: 'maringacom',
    idExterno: '203500',
    url: 'https://classificados.maringa.com/203500/onix-2018-de-particular/maringa/pr',
    titulo: 'ONIX 2018 DE PARTICULAR, SEM INTERMEDIARIOS (CHEVROLET Onix)',
    ano: 2018,
    km: 98000,
    preco: 52000,
    cidade: 'Maringa',
    estado: 'pr',
    imagem: 'https://classificados.maringa.com/storage/classificados/x.jpg',
  });
  assert.equal(a[1].titulo, 'Onix (CHEVROLET (GM) Onix)');
  assert.equal(a[1].cidade, 'Sarandi');
  assert.equal(a[1].km, undefined);
});

test('maringa.com: só vale para buscas no Paraná', () => {
  assert.equal(maringacom.aplicavel?.(busca), false);
  assert.equal(maringacom.aplicavel?.(BuscaSchema.parse({ ...busca, estado: 'PR' })), true);
  assert.match(maringacom.url(busca, busca.veiculos[0], 2), /text=Onix&tipo=Carro&page=2$/);
});

test('intervalo: só coleta a busca quando passa o tempo dela', () => {
  const agora = new Date('2026-12-19T12:00:00Z');
  const ha = (min: number) => new Date(agora.getTime() - min * 60000);
  assert.equal(estaNaHora({ ultimaColetaEm: null }, agora), true);
  assert.equal(estaNaHora({ intervaloMin: 60, ultimaColetaEm: ha(30) }, agora), false);
  assert.equal(estaNaHora({ intervaloMin: 60, ultimaColetaEm: ha(58) }, agora), true); // folga de 3 min
  assert.equal(estaNaHora({ intervaloMin: 15, ultimaColetaEm: ha(15) }, agora), true);
  assert.equal(estaNaHora({ ultimaColetaEm: ha(45) }, agora), false); // padrão 60
  assert.equal(busca.intervaloMin, 60);
});

test('sócarrão: lê os cards, preço do rodapé e cidade', () => {
  const a = parseCardsSoCarrao(fixture('socarrao-cards.json'));
  assert.equal(a.length, 2);
  assert.equal(a[0].idExterno, '3307612');
  assert.equal(a[0].titulo, 'Chevrolet Onix HATCH 1.0 12V Flex 5p Mec. 2024');
  assert.equal(a[0].preco, 66990);
  assert.equal(a[0].km, 75000);
  assert.equal(a[0].cidade, 'Londrina');
  assert.equal(a[1].cidade, 'Cambé');
  assert.equal(a[1].preco, undefined);
  const pr = BuscaSchema.parse({ ...busca, estado: 'PR' });
  assert.equal(socarrao.url(pr, pr.veiculos[0], 2, 'Londrina'), 'https://www.socarrao.com.br/pr/londrina/chevrolet/onix?pagina=2');
});

test('usadosbr: lê o React Query do Next.js e monta a URL do anúncio', () => {
  const a = parseVeiculosUsadosBr(fixture('usadosbr-veiculos.json'));
  assert.equal(a.length, 1);
  assert.equal(a[0].url, 'https://www.usadosbr.com/carros-e-utilitarios/chevrolet/onix/1-0-503/2019-branco-maringa-parana-904');
  assert.equal(a[0].titulo, 'Chevrolet Onix 1.0 2019');
  assert.equal(a[0].preco, 51900);
  assert.equal(a[0].cidade, 'Maringá');
  assert.match(a[0].imagem!, /^https:\/\/images\.usadosbr\.com\/manipulatedImages\//);
  const pr = BuscaSchema.parse({ ...busca, estado: 'PR' });
  assert.equal(usadosbr.url(pr, pr.veiculos[0], 2, 'Maringá'), 'https://www.usadosbr.com/carros/pr/maringa/chevrolet/onix?pagina=2');
});

test('veículos maringá: uma página por modelo, cidade fixa', () => {
  const a = parseCardsVeiculosMaringa(fixture('veiculosmaringa-cards.json'));
  assert.equal(a.length, 1);
  assert.equal(a[0].titulo, 'Chevrolet Onix 1.4 MPFI LTZ 8V FLEX 4P MANUAL 2014');
  assert.equal(a[0].preco, 49900);
  assert.equal(a[0].cidade, 'Maringá');
  assert.equal(a[0].vendedor, 'MR MULTIMARCAS');
  assert.equal(veiculosmaringa.maxPaginas?.(busca), 1);
  assert.equal(veiculosmaringa.url(busca, busca.veiculos[1], 1), 'https://veiculosmaringa.com.br/veiculos/carro/hyundai/hb20');
});

test('localiza: lê o JSON-LD da cidade, km vem da descrição', () => {
  const a = parseItensLocaliza(fixture('localiza-itens.json'));
  assert.equal(a.length, 1);
  assert.deepEqual(
    { id: a[0].idExterno, ano: a[0].ano, km: a[0].km, preco: a[0].preco, cidade: a[0].cidade },
    { id: '464373', ano: 2025, km: 33847, preco: 76490, cidade: 'Maringá' },
  );
  const pr = BuscaSchema.parse({ ...busca, estado: 'PR' });
  assert.equal(localiza.url(pr, pr.veiculos[0], 3, 'Londrina'), 'https://seminovos.localiza.com/carros/pr-londrina?page=3');
  assert.equal(localiza.porVeiculo, false);
});
