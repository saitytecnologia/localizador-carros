import type { Db } from 'mongodb';
import nodemailer from 'nodemailer';
import { config } from './config.js';
import { colecoes } from './db.js';
import type { Alerta } from './types.js';

const brl = (n?: number) => (n === undefined ? '—' : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }));
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function emailConfigurado() {
  return Boolean(config.smtp.host && config.smtp.user && config.smtp.pass && config.emailPara);
}

export function transportador() {
  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
}

export function montarEmail(alertas: Alerta[], nomesBuscas: Record<string, string>) {
  const novos = alertas.filter((a) => a.tipo === 'novo').length;
  const baixas = alertas.length - novos;
  const partes = [novos && `${novos} anúncio${novos > 1 ? 's' : ''} novo${novos > 1 ? 's' : ''}`, baixas && `${baixas} baixa${baixas > 1 ? 's' : ''} de preço`].filter(Boolean);
  const assunto = `🚗 ${partes.join(' e ')}`;

  const porBusca = new Map<string, Alerta[]>();
  for (const a of alertas) porBusca.set(a.buscaId, [...(porBusca.get(a.buscaId) ?? []), a]);

  const linha = (a: Alerta) => `
    <tr>
      <td style="padding:8px;vertical-align:top;width:130px">${a.imagem ? `<img src="${esc(a.imagem)}" width="120" style="border-radius:6px">` : ''}</td>
      <td style="padding:8px;vertical-align:top;font-family:Arial,sans-serif;font-size:14px">
        <a href="${esc(a.url)}" style="color:#1a56db;font-weight:bold;text-decoration:none">${esc(a.titulo)}</a><br>
        ${a.tipo === 'baixou' ? `<span style="color:#0a7a32;font-weight:bold">Baixou: ${brl(a.precoAnterior)} → ${brl(a.preco)}</span>` : `<b>${brl(a.preco)}</b> <span style="background:#e0edff;padding:1px 6px;border-radius:8px;font-size:12px">novo</span>`}<br>
        <span style="color:#555">${[a.ano, a.km !== undefined ? `${a.km.toLocaleString('pt-BR')} km` : null, a.cidade, a.fonte.toUpperCase()].filter(Boolean).join(' · ')}</span>
      </td>
    </tr>`;

  const html = [...porBusca.entries()]
    .map(([id, lista]) => `<h2 style="font-family:Arial,sans-serif;font-size:16px">${esc(nomesBuscas[id] ?? id)}</h2><table cellspacing="0">${lista.map(linha).join('')}</table>`)
    .join('');

  const texto = alertas
    .map((a) => `${a.tipo === 'baixou' ? `[BAIXOU ${brl(a.precoAnterior)} -> ${brl(a.preco)}]` : `[NOVO ${brl(a.preco)}]`} ${a.titulo} - ${a.url}`)
    .join('\n');

  return { assunto, html, texto };
}

export async function enviarAlertasPendentes(db: Db) {
  const { alertas, buscas } = colecoes(db);
  const pendentes = await alertas.find({ enviadoEm: null }).sort({ criadoEm: 1 }).limit(200).toArray();
  if (!pendentes.length) return console.log('Nenhum alerta novo para enviar.');
  if (!emailConfigurado()) {
    return console.log(`${pendentes.length} alertas pendentes, mas o e-mail não está configurado no .env.`);
  }
  const nomes = Object.fromEntries((await buscas.find().toArray()).map((b) => [b.id, b.nome]));
  const { assunto, html, texto } = montarEmail(pendentes, nomes);
  await transportador().sendMail({ from: config.emailDe, to: config.emailPara, subject: assunto, html, text: texto });
  await alertas.updateMany({ _id: { $in: pendentes.map((p) => p._id) } }, { $set: { enviadoEm: new Date() } });
  console.log(`E-mail enviado com ${pendentes.length} alertas.`);
}
