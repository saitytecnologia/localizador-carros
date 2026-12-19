import type { Db } from 'mongodb';
import { config } from './config.js';
import { colecoes, conectar, desconectar, salvarAnuncio, type BuscaSalva } from './db.js';
import { atendeBusca, estaNaHora } from './filtros.js';
import { abrirNavegador } from './navegador.js';
import { enviarAlertasPendentes } from './notificar.js';
import { coletores } from './sources/index.js';
import type { Anuncio } from './types.js';
import { dormir } from './util.js';

const log = (...a: unknown[]) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);

async function coletarBusca(db: Db, busca: BuscaSalva, contexto: Awaited<ReturnType<typeof abrirNavegador>>['contexto']) {
  const { alertas, buscas } = colecoes(db);
  // Na primeira coleta de uma busca só gravamos a "foto" atual, sem mandar centenas de alertas.
  const primeiraVez = !busca.ultimaColetaEm;
  let total = 0;
  let novos = 0;
  let baixas = 0;

  for (const fonte of busca.fontes) {
    const coletor = coletores[fonte];
    if (coletor.aplicavel && !coletor.aplicavel(busca)) continue;
    const cidades = coletor.porCidade && busca.cidades.length ? busca.cidades : [undefined];
    const maxPaginas = coletor.maxPaginas?.(busca) ?? config.maxPaginas;
    const vistos = new Set<string>();
    const veiculos = coletor.porVeiculo === false ? busca.veiculos.slice(0, 1) : busca.veiculos;
    for (const veiculo of veiculos) {
      for (const cidade of cidades) {
        for (let pagina = 1; pagina <= maxPaginas; pagina++) {
          const url = coletor.url(busca, veiculo, pagina, cidade);
          const page = await contexto.newPage();
          let anuncios: Anuncio[] = [];
          try {
            const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
            if (resp && resp.status() >= 400) {
              log(`  ${fonte}: HTTP ${resp.status()} em ${url} (pode ser bloqueio do site)`);
              break;
            }
            anuncios = await coletor.extrair(page);
          } catch (e) {
            log(`  ${fonte}: erro em ${url}:`, (e as Error).message);
            break;
          } finally {
            await page.close();
          }

          const ineditos = anuncios.filter((a) => !vistos.has(a.idExterno));
          ineditos.forEach((a) => vistos.add(a.idExterno));
          log(`  ${fonte} ${coletor.porVeiculo === false ? 'todos' : veiculo.modelo}${cidade ? ` (${cidade})` : ''} p${pagina}: ${anuncios.length} anúncios, ${ineditos.length} inéditos`);
          if (!ineditos.length) break; // acabaram as páginas

          for (const a of ineditos.filter((x) => atendeBusca(x, busca))) {
            total++;
            const { mudanca, precoAnterior } = await salvarAnuncio(db, a, busca.id);
            if (!mudanca || primeiraVez) continue;
            if (mudanca === 'novo') novos++;
            else baixas++;
            await alertas.insertOne({
              tipo: mudanca,
              buscaId: busca.id,
              fonte: a.fonte,
              idExterno: a.idExterno,
              titulo: a.titulo,
              url: a.url,
              preco: a.preco,
              precoAnterior,
              ano: a.ano,
              km: a.km,
              cidade: a.cidade,
              imagem: a.imagem,
              criadoEm: new Date(),
              enviadoEm: null,
            });
          }
          await dormir(config.pausaMs);
        }
      }
    }
  }

  await buscas.updateOne({ id: busca.id }, { $set: { ultimaColetaEm: new Date() } });
  log(`Busca "${busca.nome}": ${total} anúncios dentro dos filtros, ${novos} novos, ${baixas} com preço menor${primeiraVez ? ' (primeira coleta, sem alertas)' : ''}`);
}

async function main() {
  const db = await conectar();
  const ativas = await colecoes(db).buscas.find({ ativa: true }).toArray();
  if (!ativas.length) {
    log('Nenhuma busca ativa. Cadastre uma na tela (npm run web) ou em buscas.json + npm run buscas:importar');
    return;
  }
  // "npm run coletar -- --todas" ignora o intervalo de cada busca.
  const todas = process.argv.includes('--todas');
  const lista = todas ? ativas : ativas.filter((b) => estaNaHora(b));
  if (!lista.length) {
    log('Nenhuma busca na hora de verificar (use --todas para forçar).');
    await enviarAlertasPendentes(db);
    return;
  }
  const { browser, contexto } = await abrirNavegador();
  try {
    for (const busca of lista) {
      log(`Coletando "${busca.nome}"...`);
      await coletarBusca(db, busca, contexto);
    }
  } finally {
    await browser.close();
  }
  await enviarAlertasPendentes(db);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(desconectar);
