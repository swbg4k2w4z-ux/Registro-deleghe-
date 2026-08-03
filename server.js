'use strict';
require('dotenv').config();

const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cookieParser = require('cookie-parser');

const db = require('./db');
const A = require('./auth');
const { sendInvite, HAS_SMTP } = require('./mailer');

const app = express();
app.use(express.json({ limit: '256kb' }));
app.use(cookieParser());

const APP_URL = (process.env.APP_URL || 'http://localhost:' + (process.env.PORT || 3000)).replace(/\/$/, '');
const uid = () => crypto.randomBytes(9).toString('hex');
const now = () => Date.now();

/* ---------- helpers ---------- */
const getSetting = (k, d) => {
  const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(k);
  return r ? r.value : d;
};
const setSetting = (k, v) => db.prepare(
  'INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
).run(k, v);
const commanderCount = () => db.prepare("SELECT COUNT(*) c FROM users WHERE role='comandante'").get().c;

function mapPratica(r) {
  return {
    id: r.id, ownerId: r.owner_id, protocollo: r.protocollo || '', oggetto: r.oggetto || '',
    tipologia: r.tipologia || '', assegnazione: r.assegnazione || '', evasione: r.evasione || '',
    urgente: !!r.urgente, assegnataDa: r.assegnata_da || '',
  };
}

/* ---------- seed commander from env (first run) ---------- */
(async function seedCommander() {
  if (commanderCount() > 0) return;
  const { COMMANDER_EMAIL, COMMANDER_PASSWORD, COMMANDER_NAME } = process.env;
  if (COMMANDER_EMAIL && COMMANDER_PASSWORD) {
    const hash = await A.hashPassword(COMMANDER_PASSWORD);
    db.prepare('INSERT INTO users(id,nome,email,pass_hash,role,created_at) VALUES(?,?,?,?,?,?)')
      .run(uid(), COMMANDER_NAME || 'Comandante', COMMANDER_EMAIL.toLowerCase(), hash, 'comandante', now());
    console.log('[SETUP] Comandante iniziale creato da variabili d\'ambiente:', COMMANDER_EMAIL);
  }
})();

/* ============================================================
   AUTH / SETUP
   ============================================================ */
app.get('/api/bootstrap', (req, res) => {
  res.json({ needsSetup: commanderCount() === 0, smtp: HAS_SMTP });
});

// Primo accesso: crea il comandante (solo se non esiste ancora nessun comandante)
app.post('/api/setup', async (req, res) => {
  if (commanderCount() > 0) return res.status(409).json({ error: 'Comandante gia\u0300 presente.' });
  const { nome, email, password } = req.body || {};
  if (!nome || !email || !password) return res.status(400).json({ error: 'Compila tutti i campi.' });
  if (String(password).length < 8) return res.status(400).json({ error: 'La password deve avere almeno 8 caratteri.' });
  const em = String(email).toLowerCase().trim();
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(em)) return res.status(409).json({ error: 'E-mail gia\u0300 registrata.' });
  const u = { id: uid(), nome: String(nome).trim(), email: em, role: 'comandante' };
  db.prepare('INSERT INTO users(id,nome,email,pass_hash,role,created_at) VALUES(?,?,?,?,?,?)')
    .run(u.id, u.nome, u.email, await A.hashPassword(password), u.role, now());
  A.issueSession(res, u);
  res.json({ user: { id: u.id, nome: u.nome, email: u.email, role: u.role } });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Inserisci e-mail e password.' });
  const u = db.prepare('SELECT * FROM users WHERE email=?').get(String(email).toLowerCase().trim());
  if (!u || !(await A.verifyPassword(password, u.pass_hash)))
    return res.status(401).json({ error: 'Credenziali non valide.' });
  A.issueSession(res, u);
  res.json({ user: { id: u.id, nome: u.nome, email: u.email, role: u.role } });
});

app.post('/api/logout', (req, res) => { A.clearSession(res); res.json({ ok: true }); });

app.get('/api/me', (req, res) => {
  const u = A.currentUser(req);
  if (!u) return res.status(401).json({ error: 'Non autenticato.' });
  res.json({ user: u });
});

/* ============================================================
   INVITI  (comandante) + VALIDAZIONE + REGISTRAZIONE
   ============================================================ */
// Il comandante crea l'invito e viene inviata l'e-mail con il link.
app.post('/api/invites', A.requireAuth, A.requireCommander, async (req, res) => {
  const email = String((req.body && req.body.email) || '').toLowerCase().trim();
  const nome = String((req.body && req.body.nome) || '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Indirizzo e-mail non valido.' });
  if (db.prepare("SELECT 1 FROM users WHERE email=?").get(email)) return res.status(409).json({ error: 'Esiste gia\u0300 un profilo con questa e-mail.' });

  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO invites(id,email,nome,token,status,created_at) VALUES(?,?,?,?,?,?)')
    .run(uid(), email, nome, token, 'invited', now());
  const link = `${APP_URL}/?invite=${token}`;
  let sent = false;
  try {
    const r = await sendInvite({ to: email, nome, link, reparto: getSetting('reparto', ''), from: req.user.nome });
    sent = r.sent;
  } catch (e) { console.error('[MAILER] invio fallito:', e.message); }
  res.json({ ok: true, sent, link: sent ? undefined : link });
});

app.get('/api/invites', A.requireAuth, A.requireCommander, (req, res) => {
  const rows = db.prepare('SELECT email,nome,status,created_at FROM invites ORDER BY created_at DESC').all();
  res.json({ invites: rows });
});

// Validazione dell'e-mail: il destinatario apre il link -> l'indirizzo e' confermato.
app.get('/api/invite/:token', (req, res) => {
  const inv = db.prepare('SELECT * FROM invites WHERE token=?').get(req.params.token);
  if (!inv) return res.status(404).json({ error: 'Invito non valido.' });
  if (inv.status === 'registered') return res.status(410).json({ error: 'Invito gia\u0300 utilizzato.' });
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(inv.email))
    return res.status(410).json({ error: 'Profilo gia\u0300 registrato per questa e-mail.' });
  if (inv.status === 'invited') db.prepare('UPDATE invites SET status=?, validated_at=? WHERE id=?').run('validated', now(), inv.id);
  res.json({ email: inv.email, nome: inv.nome || '' });
});

// Registrazione: consentita solo dopo la validazione dell'e-mail (status 'validated').
app.post('/api/register', async (req, res) => {
  const { token, password, nome } = req.body || {};
  const inv = db.prepare('SELECT * FROM invites WHERE token=?').get(token);
  if (!inv) return res.status(404).json({ error: 'Invito non valido.' });
  if (inv.status !== 'validated') return res.status(409).json({ error: 'Conferma prima il tuo indirizzo e-mail dal link ricevuto.' });
  if (!password || String(password).length < 8) return res.status(400).json({ error: 'La password deve avere almeno 8 caratteri.' });
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(inv.email)) return res.status(409).json({ error: 'E-mail gia\u0300 registrata.' });

  const u = { id: uid(), nome: String(nome || inv.nome || '').trim() || inv.email, email: inv.email, role: 'militare' };
  db.prepare('INSERT INTO users(id,nome,email,pass_hash,role,created_at) VALUES(?,?,?,?,?,?)')
    .run(u.id, u.nome, u.email, await A.hashPassword(password), u.role, now());
  db.prepare('UPDATE invites SET status=? WHERE id=?').run('registered', inv.id);
  A.issueSession(res, u);
  res.json({ user: { id: u.id, nome: u.nome, email: u.email, role: u.role } });
});

/* ============================================================
   STATO  (bundle role-scoped)
   ============================================================ */
app.get('/api/state', A.requireAuth, (req, res) => {
  const me = req.user;
  const reparto = getSetting('reparto', 'Tenenza di San Giuliano Milanese');
  if (me.role === 'comandante') {
    const users = db.prepare("SELECT id,nome,email,role FROM users").all();
    const pratiche = db.prepare('SELECT * FROM pratiche ORDER BY created_at DESC').all().map(mapPratica);
    const sent = db.prepare('SELECT * FROM sent ORDER BY ts DESC').all().map(s => ({ id: s.id, target: s.target, text: s.text, urgente: !!s.urgente, ts: s.ts }));
    const invites = db.prepare('SELECT email,nome,status,created_at FROM invites ORDER BY created_at DESC').all();
    res.json({ me, reparto, users, pratiche, messages: [], sent, invites });
  } else {
    const pratiche = db.prepare('SELECT * FROM pratiche WHERE owner_id=? ORDER BY created_at DESC').all(me.id).map(mapPratica);
    const messages = db.prepare('SELECT * FROM messages WHERE to_id=? ORDER BY ts DESC').all(me.id)
      .map(m => ({ id: m.id, toId: m.to_id, fromName: m.from_name, text: m.text, urgente: !!m.urgente, ts: m.ts, read: !!m.read }));
    res.json({ me, reparto, users: [], pratiche, messages, sent: [], invites: [] });
  }
});

/* ============================================================
   PRATICHE
   ============================================================ */
function upsertOwnPratica(me, body) {
  const p = {
    id: body.id && String(body.id) || 'p' + uid(),
    owner_id: me.id,
    protocollo: (body.protocollo || '').trim(),
    oggetto: (body.oggetto || '').trim(),
    tipologia: (body.tipologia || '').trim(),
    assegnazione: body.assegnazione || '',
    evasione: body.evasione || '',
    urgente: body.urgente ? 1 : 0,
    assegnata_da: '',
  };
  const existing = body.id ? db.prepare('SELECT owner_id, assegnata_da FROM pratiche WHERE id=?').get(body.id) : null;
  if (existing) {
    if (existing.owner_id !== me.id) return null; // non e' sua
    db.prepare('UPDATE pratiche SET protocollo=?,oggetto=?,tipologia=?,assegnazione=?,evasione=?,urgente=? WHERE id=?')
      .run(p.protocollo, p.oggetto, p.tipologia, p.assegnazione, p.evasione, p.urgente, body.id);
  } else {
    db.prepare('INSERT INTO pratiche(id,owner_id,protocollo,oggetto,tipologia,assegnazione,evasione,urgente,assegnata_da,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
      .run(p.id, p.owner_id, p.protocollo, p.oggetto, p.tipologia, p.assegnazione, p.evasione, p.urgente, '', now());
  }
  return p.id;
}

// Militare: crea/aggiorna una propria pratica
app.post('/api/pratiche', A.requireAuth, (req, res) => {
  const b = req.body || {};
  if (!(b.protocollo || '').trim() && !(b.oggetto || '').trim()) return res.status(400).json({ error: 'Indica almeno protocollo o oggetto.' });
  const id = upsertOwnPratica(req.user, b);
  if (!id) return res.status(403).json({ error: 'Operazione non consentita.' });
  res.json({ ok: true, id });
});

// Comandante: assegna una pratica a un militare
app.post('/api/pratiche/assign', A.requireAuth, A.requireCommander, (req, res) => {
  const b = req.body || {};
  const target = db.prepare("SELECT id,nome FROM users WHERE id=? AND role='militare'").get(b.ownerId);
  if (!target) return res.status(400).json({ error: 'Militare non valido.' });
  if (!(b.protocollo || '').trim() && !(b.oggetto || '').trim()) return res.status(400).json({ error: 'Indica almeno protocollo o oggetto.' });
  const id = 'p' + uid();
  db.prepare('INSERT INTO pratiche(id,owner_id,protocollo,oggetto,tipologia,assegnazione,evasione,urgente,assegnata_da,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(id, target.id, (b.protocollo || '').trim(), (b.oggetto || '').trim(), (b.tipologia || '').trim(),
      b.assegnazione || '', b.evasione || '', b.urgente ? 1 : 0, req.user.nome, now());
  if (b.notify) {
    const txt = `Ti \u00e8 stata assegnata una nuova pratica${b.protocollo ? ` (prot. ${b.protocollo})` : ''}${b.oggetto ? `: ${b.oggetto}` : ''}.`;
    db.prepare('INSERT INTO messages(id,to_id,from_name,text,urgente,ts,read) VALUES(?,?,?,?,?,?,0)')
      .run('m' + uid(), target.id, req.user.nome, txt, b.urgente ? 1 : 0, now());
  }
  res.json({ ok: true, id, notified: !!b.notify, target: target.nome });
});

// Segna evasa / elimina (proprietario o comandante)
app.patch('/api/pratiche/:id', A.requireAuth, (req, res) => {
  const p = db.prepare('SELECT * FROM pratiche WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Pratica non trovata.' });
  if (req.user.role !== 'comandante' && p.owner_id !== req.user.id) return res.status(403).json({ error: 'Non consentito.' });
  const b = req.body || {};
  if (b.markEvasa && !p.evasione) db.prepare('UPDATE pratiche SET evasione=? WHERE id=?').run(new Date().toISOString().slice(0, 10), p.id);
  res.json({ ok: true });
});
app.delete('/api/pratiche/:id', A.requireAuth, (req, res) => {
  const p = db.prepare('SELECT owner_id FROM pratiche WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Pratica non trovata.' });
  if (req.user.role !== 'comandante' && p.owner_id !== req.user.id) return res.status(403).json({ error: 'Non consentito.' });
  db.prepare('DELETE FROM pratiche WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

/* ============================================================
   AVVISI (comandante -> militari) e lettura (militare)
   ============================================================ */
app.post('/api/avvisi', A.requireAuth, A.requireCommander, (req, res) => {
  const b = req.body || {};
  const text = String(b.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Scrivi il testo dell\u2019avviso.' });
  const urg = b.urgente ? 1 : 0;
  let recipients, label;
  if (b.to === 'all') { recipients = db.prepare("SELECT id FROM users WHERE role='militare'").all(); label = 'Tutti i militari'; }
  else { const u = db.prepare("SELECT id,nome FROM users WHERE id=? AND role='militare'").get(b.to); if (!u) return res.status(400).json({ error: 'Destinatario non valido.' }); recipients = [u]; label = u.nome; }
  const ts = now();
  const ins = db.prepare('INSERT INTO messages(id,to_id,from_name,text,urgente,ts,read) VALUES(?,?,?,?,?,?,0)');
  const tx = db.transaction(() => { recipients.forEach(r => ins.run('m' + uid(), r.id, req.user.nome, text, urg, ts)); });
  tx();
  db.prepare('INSERT INTO sent(id,target,text,urgente,ts) VALUES(?,?,?,?,?)').run('s' + uid(), label, text, urg, ts);
  res.json({ ok: true, target: label });
});

app.post('/api/messages/read', A.requireAuth, (req, res) => {
  db.prepare('UPDATE messages SET read=1 WHERE to_id=? AND read=0').run(req.user.id);
  res.json({ ok: true });
});

/* ============================================================
   IMPOSTAZIONI
   ============================================================ */
app.post('/api/settings/reparto', A.requireAuth, A.requireCommander, (req, res) => {
  const v = String((req.body && req.body.reparto) || '').trim();
  if (!v) return res.status(400).json({ error: 'Denominazione non valida.' });
  setSetting('reparto', v);
  res.json({ ok: true, reparto: v });
});

/* ---------- static + SPA fallback ---------- */
app.get('/healthz', (req, res) => res.json({ ok: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Registro Pratiche in ascolto su ${APP_URL}  (porta ${PORT})`);
  if (!HAS_SMTP) console.log('[MAILER] SMTP non configurato: i link di invito verranno mostrati al comandante da inoltrare manualmente.');
  if (commanderCount() === 0) console.log('[SETUP] Nessun comandante: apri l\'app per creare il profilo del comandante.');
});
