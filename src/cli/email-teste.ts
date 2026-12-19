import { config } from '../config.js';
import { emailConfigurado, transportador } from '../notificar.js';

if (!emailConfigurado()) {
  console.error('Preencha SMTP_HOST, SMTP_USER, SMTP_PASS e EMAIL_PARA no .env');
  process.exit(1);
}
await transportador().sendMail({
  from: config.emailDe,
  to: config.emailPara,
  subject: '🚗 Teste do Localizador de Carros',
  text: 'Se você recebeu este e-mail, os alertas estão configurados.',
});
console.log(`E-mail de teste enviado para ${config.emailPara}`);
