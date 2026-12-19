import 'dotenv/config';

const num = (v: string | undefined, padrao: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : padrao);

export const config = {
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017',
  mongoDb: process.env.MONGODB_DB ?? 'localizador_carros',
  headless: process.env.HEADLESS !== 'false',
  /** 'chrome' usa o Google Chrome instalado no PC (alguns sites recusam o Chromium do Playwright). */
  canalNavegador: process.env.NAVEGADOR ?? 'chrome',
  maxPaginas: num(process.env.MAX_PAGINAS_POR_BUSCA, 3),
  pausaMs: num(process.env.PAUSA_ENTRE_PAGINAS_MS, 4000),
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: num(process.env.SMTP_PORT, 465),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
  },
  emailDe: process.env.EMAIL_DE ?? process.env.SMTP_USER ?? '',
  emailPara: process.env.EMAIL_PARA ?? '',
};
