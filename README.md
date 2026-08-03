# Registro Pratiche — Arma dei Carabinieri

Applicazione web per la gestione e la supervisione delle pratiche di un reparto.
Backend Node.js + database SQLite, autenticazione reale (password cifrate + sessione via cookie),
inviti via e-mail con **validazione dell'indirizzo prima della registrazione**.

## Come funziona (flusso)

1. **Il comandante accede** all'URL dell'applicazione (il "link originario").
   - Al primissimo avvio, se non esiste ancora un comandante, l'app mostra la schermata
     *Primo accesso — Comandante* per creare il profilo. In alternativa puoi crearlo da
     variabili d'ambiente (vedi `.env`).
2. Dalla sezione **Militari**, il comandante inserisce l'e-mail di un militare e invia l'invito.
3. Il militare riceve un'e-mail con un **link personale**. Aprendolo **conferma il proprio
   indirizzo** (validazione).
4. Solo dopo la conferma, il militare imposta la password e **completa la registrazione**.
5. Il comandante assegna pratiche, invia avvisi, vede il cruscotto con stato e percentuali di tutti.

> Se lo SMTP non è configurato, l'app resta pienamente funzionante: al momento dell'invito
> il comandante riceve **il link da inoltrare manualmente** al militare.

## Requisiti

- Node.js 18 o superiore.

## Avvio in locale

```bash
cp .env.example .env
# apri .env e imposta almeno SESSION_SECRET e APP_URL
npm install
npm start
```

Apri `http://localhost:3000` e crea il profilo del comandante.

Genera un buon `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Configurazione (`.env`)

| Variabile            | Descrizione |
|----------------------|-------------|
| `APP_URL`            | URL pubblico dell'app (serve per i link di invito). Es. `https://pratiche.tuodominio.it` |
| `SESSION_SECRET`     | Stringa lunga e casuale per firmare le sessioni |
| `DB_PATH`            | Percorso del file SQLite (default `./data/registro.db`) |
| `COMMANDER_*`        | (Opzionale) crea il comandante al primo avvio senza schermata |
| `SMTP_*`, `MAIL_FROM`| Parametri SMTP per l'invio reale delle e-mail |

### E-mail (SMTP)

Esempi di provider: un server SMTP interno, **SendGrid**, **Mailgun**, **Amazon SES**, oppure
**Gmail** con una *password per le app*. Esempio Gmail:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tuo.indirizzo@gmail.com
SMTP_PASS=la-password-per-le-app
MAIL_FROM="Registro Pratiche <tuo.indirizzo@gmail.com>"
```

## Deploy su server

### Opzione A — Docker (consigliata)

```bash
docker build -t registro-pratiche .
docker run -d --name pratiche -p 3000:3000 \
  -e APP_URL=https://pratiche.tuodominio.it \
  -e SESSION_SECRET=... \
  -e SMTP_HOST=... -e SMTP_USER=... -e SMTP_PASS=... -e MAIL_FROM="..." \
  -v $(pwd)/data:/app/data \
  registro-pratiche
```

Metti un reverse proxy (Nginx/Caddy) davanti per HTTPS. Il volume `data/` conserva il database.

### Opzione B — VPS con Node + PM2

```bash
npm install --omit=dev
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # -> SESSION_SECRET
# imposta le variabili in .env, poi:
npm install -g pm2
pm2 start server.js --name registro-pratiche
pm2 save && pm2 startup
```

Configura Nginx come reverse proxy verso la porta 3000 e ottieni un certificato HTTPS
(es. con Let's Encrypt / Certbot). **HTTPS è necessario** per la sicurezza dei cookie di sessione.

### Opzione C — Piattaforme gestite (Render, Railway, Fly.io)

- Comando di avvio: `npm start`
- Imposta le variabili d'ambiente del pannello (`APP_URL`, `SESSION_SECRET`, `SMTP_*`).
- Aggiungi un **disco persistente** montato sulla cartella `data/` (SQLite deve poter scrivere lì).
  In alternativa, per grandi numeri, migra a PostgreSQL (vedi sotto).

## Sicurezza

- Password cifrate con **bcrypt**; sessione firmata (JWT) in cookie `httpOnly`.
- In produzione (`NODE_ENV=production`) i cookie sono impostati come `secure` → servi sempre in **HTTPS**.
- Il comandante è **unico**: creato solo al primo accesso o via `COMMANDER_*`.
- La registrazione richiede un invito con **e-mail già validata** dal link.

## Passare a PostgreSQL (facoltativo)

Per più utenti/dispositivi puoi sostituire SQLite con PostgreSQL: le query in `server.js`
sono semplici (SELECT/INSERT/UPDATE/DELETE) e adattabili al driver `pg`. Lo schema è in `db.js`.

## Struttura del progetto

```
server.js        API + routing + flusso invito/validazione/registrazione
db.js            database SQLite e schema
auth.js          password (bcrypt), sessione (JWT), middleware ruoli
mailer.js        invio e-mail di invito (nodemailer) con fallback link
public/          frontend (interfaccia dashboard dark)
  index.html
  app.js
  styles.css / auth.css
  logo.png
```
