'use strict';
const nodemailer = require('nodemailer');

const HAS_SMTP = !!process.env.SMTP_HOST;
let transport = null;
if (HAS_SMTP) {
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE) === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

const FROM = process.env.MAIL_FROM || 'Registro Pratiche <no-reply@localhost>';

/**
 * Invia l'e-mail di invito con il link di validazione/registrazione.
 * Ritorna { sent: boolean, link }. Se lo SMTP non e' configurato,
 * non invia ma ritorna il link, cosi' il comandante puo' inoltrarlo a mano.
 */
async function sendInvite({ to, nome, link, reparto, from }) {
  const saluto = nome ? `${nome},` : 'Buongiorno,';
  const text =
`${saluto}

e' stato creato un invito per accedere al Registro Pratiche${reparto ? ' - ' + reparto : ''}.

Per completare la registrazione:
1) apri questo link per confermare il tuo indirizzo e-mail;
2) imposta la tua password e crea il profilo.

${link}

Il link e' personale: non inoltrarlo ad altri.
Invito inviato da ${from || 'il Comandante'}.`;

  const html =
`<div style="font-family:Arial,Helvetica,sans-serif;color:#13224e;line-height:1.5">
  <p>${saluto}</p>
  <p>&egrave; stato creato un invito per accedere al <b>Registro Pratiche</b>${reparto ? ' &ndash; ' + reparto : ''}.</p>
  <p>Per completare la registrazione conferma il tuo indirizzo e imposta la password:</p>
  <p><a href="${link}" style="display:inline-block;background:#2f6fe0;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:700">Conferma e-mail e registrati</a></p>
  <p style="font-size:12px;color:#667">Se il pulsante non funziona, copia questo indirizzo nel browser:<br>${link}</p>
  <p style="font-size:12px;color:#667">Il link &egrave; personale: non inoltrarlo ad altri. Invito inviato da ${from || 'il Comandante'}.</p>
</div>`;

  if (!transport) {
    console.log(`[MAILER] SMTP non configurato. Link di invito per ${to}:\n${link}`);
    return { sent: false, link };
  }
  await transport.sendMail({
    from: FROM,
    to,
    subject: 'Invito - Registro Pratiche Arma dei Carabinieri',
    text,
    html,
  });
  return { sent: true, link };
}

module.exports = { sendInvite, HAS_SMTP };
