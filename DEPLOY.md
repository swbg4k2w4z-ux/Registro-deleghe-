# Ottenere un link pubblico (guida rapida)

L'app deve girare su un server: sarà quel server a darti un indirizzo (es.
`https://registro-pratiche.onrender.com`). Non serve installare nulla sul tuo PC:
puoi fare tutto dal browser. Di seguito il percorso più semplice.

## Passo 1 — Metti i file su GitHub (gratis, ~3 min)

1. Crea un account su https://github.com e clicca **New repository** (nome a piacere, es. `registro-pratiche`).
2. Nella pagina del repository vuoto scegli **uploading an existing file** e trascina
   TUTTI i file di questa cartella (puoi trascinare anche la cartella `public`).
3. Clicca **Commit changes**. Ora il codice è online (privato o pubblico, come preferisci).

## Passo 2 — Pubblica su Render (gratis per provare, ~3 min)

1. Vai su https://render.com e registrati (puoi usare l'account GitHub).
2. **New +** → **Web Service** → collega il repository appena creato.
3. Render legge il file `render.yaml` e imposta quasi tutto da solo:
   - Build: `npm install` · Avvio: `npm start`
   - `SESSION_SECRET` viene generato automaticamente.
4. Avvia il deploy. Al termine Render ti dà l'URL pubblico (es. `https://...onrender.com`).
5. **Importante:** copia quell'URL e incollalo nella variabile **`APP_URL`**
   (Render → il tuo servizio → *Environment*), poi salva. Serve per i link di invito.

Apri l'URL: la prima volta crei il profilo del **comandante**; poi dalla sezione **Militari**
invii gli inviti.

## E-mail (per inviare davvero gli inviti)

Nel pannello *Environment* aggiungi `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`
(es. un account Gmail con "password per le app", oppure SendGrid/Mailgun).
Se li lasci vuoti l'app funziona lo stesso: al momento dell'invito il comandante riceve
**il link da inoltrare a mano** al militare.

## Nota sui dati

- Sul **piano gratuito** di Render il disco è temporaneo: a un riavvio/aggiornamento i dati
  (utenti, pratiche) possono azzerarsi. Va bene per provare.
- Per un uso reale scegli un piano con **disco persistente** (poche unità di valuta al mese):
  il file `render.yaml` prevede già un disco montato su `/var/data`. In alternativa si può
  passare a un database PostgreSQL.

## Alternative equivalenti

- **Railway** (railway.app): *New Project → Deploy from GitHub repo* → imposta le stesse variabili.
- **Replit** (replit.com): importa il repository/zip, premi *Run*, imposta le variabili in *Secrets*.
- **Un tuo VPS**: vedi il `README.md` (PM2 + Nginx + HTTPS).

In tutti i casi: ricorda di impostare `APP_URL` con l'indirizzo pubblico e di servire in **HTTPS**.
