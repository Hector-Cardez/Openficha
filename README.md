# Openficha

```
client/     the public form
server/     the API and the staff login
```

One process serves both, the same way Listaca does. From the repository root:

```bash
npm install
npm start
```

`npm start` runs `node server/server.js`. Keys live in `server/.env`, which git does not take.

On Railway, set the root directory to `/`. If it is set to `server`, only that folder is uploaded and `client/` is left out.

Formulario público y el servidor que guarda las postulaciones.

En My Files se ven juntas las dos carpetas:

```
client/     pantallas y piezas del formulario
  pages/        inicio, gracias, admin
  components/   teléfono, ciudad, formulario
  css/          colores y fondo
server/     API, validación y datos
  api/          login, postulaciones, estados, ciudades
  data/         postulaciones guardadas
```

## Run locally

```bash
npm install
npm run dev
```

Copy `server/.env.example` to `server/.env` and set `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` there. Add one `CLIENT_LOGIN_` line per client, shaped as `username:code`. Git does not take `server/.env`.

The main page is the client sign-in. After the username and code, the client sets the spreadsheet link, the tab that receives applications, the tab to read, and the web app link. The public form for that client is `/username/form`. The staff office stays at `/admin`.

- Sign in: http://127.0.0.1:43211
- Staff: http://127.0.0.1:43211/admin

## Railway

Leave the root directory as `/`, then the start command `node server/server.js` serves `client/` and `server/` together. It listens on the `PORT` Railway provides.

The live site needs the same keys. Set them on Railway and on the web host. Do not commit them.

- `ADMIN_PASSWORD`
- `ADMIN_SESSION_SECRET`
- `CLIENT_LOGIN_1` and `CLIENT_LOGIN_2`, each shaped as `username:code`

`SHEETS_WEBHOOK_URL`, `BILLING_SECRET`, and `MONTHLY_PRICE_USD` are optional. The staff board can hold the client's spreadsheet link. There is no card payment setup.

To keep applications after a redeploy, attach a volume. Railway sets `RAILWAY_VOLUME_MOUNT_PATH` for that folder.

## Client spreadsheet

Every new candidate is saved in `server/data/applications.json` and the Excel backup is rebuilt:

- `server/data/candidates.xlsx` — open in Excel
- `server/data/candidates.csv` — open in Google Sheets or Excel

The Google Sheet is the client's file. It can live in any folder in their own Google Drive. On `/admin`, paste:

- the spreadsheet link
- the web app link that ends in `/exec`, deployed from the Google account that owns that file
- the tab that receives new applications
- the tab this registry reads

Staff filter, edit phone numbers and document notes, and write to the people they select from the board at `/admin`. **Email selected** opens the mail app with hidden copies. **WhatsApp selected** opens one chat per person.

**Download Excel** or **Download CSV** from that board. **Load people from the read tab** brings rows from the client's tab into this registry. Those files keep one Yes/No field per answer so nothing is glued together. The Excel file also has a Documents column for staff notes. That note is not sent as a new spreadsheet column.

The monthly fee defaults to $79. Set `MONTHLY_PRICE_USD` to change it. Record the date the client has paid through on the staff board. Set `BILLING_SECRET` so only you can change that date. The first 14 days keep the spreadsheet connection on. After that, applications still save here, and the client's file is left unchanged until the month is paid.

Setup steps are in `where to look for/GOOGLE-SHEET.md`.

## Dónde editar

See `where to look for/DONDE-MODIFICAR.md`.
