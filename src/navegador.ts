import { chromium, type Browser, type BrowserContext } from 'playwright';
import { config } from './config.js';

/** Abre um Chromium com cara de navegador comum (pt-BR, horário de SP). */
export async function abrirNavegador(): Promise<{ browser: Browser; contexto: BrowserContext }> {
  const canal = config.canalNavegador === 'chromium' ? undefined : config.canalNavegador;
  const browser = await chromium.launch({ headless: config.headless, channel: canal }).catch((e) => {
    if (!canal) throw e;
    console.warn(`Não achei o navegador "${canal}"; usando o Chromium do Playwright.`);
    return chromium.launch({ headless: config.headless });
  });
  const contexto = await browser.newContext({
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    viewport: { width: 1366, height: 900 },
  });
  // Não baixa fontes e vídeos: deixa a coleta mais leve.
  await contexto.route('**/*', (route) =>
    ['media', 'font'].includes(route.request().resourceType()) ? route.abort() : route.continue(),
  );
  return { browser, contexto };
}
