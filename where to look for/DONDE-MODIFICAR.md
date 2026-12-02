# Dónde modificar cada cosa

`client/` y `server/` están juntas en la raíz. Adentro de cada una va la cascada.

## client/

- Name on the page: `client/components/brand-header.tsx`
- Colores y fondo crema: `client/css/styles.css`
- Formulario público: `client/pages/HomePage.tsx` + `client/components/application-form.tsx`
- Teléfono: `client/components/phone-field.tsx`
- Estado y ciudad: `client/components/residence-fields.tsx`
- Gracias: `client/pages/GraciasPage.tsx`
- Panel: `client/pages/admin/`
- Filtros, correo y WhatsApp del staff: `client/components/staff-filters.tsx`, `client/components/staff-outreach.tsx`, `server/staff-board.ts`
- Editar teléfono y documentos: `client/components/edit-contact-form.tsx`

## server/

- Textos del formulario: `server/copy.ts`
- Historial de trabajo: `server/work-history.ts` y `client/components/prior-work-history.tsx`
- Teléfono (reglas): `server/phone.ts`
- Estados y ciudades USA: `server/geo.ts`
- Validación: `server/validate.ts`
- Guardado: `server/applications.ts` + `server/data/applications.json`
- Excel / CSV vivo: `server/spreadsheet.ts` + `server/data/candidates.xlsx` + `server/data/candidates.csv`
- Google Sheet: `server/sheets-config.ts`, `server/google-sheet/Code.gs`, `server/sheet-filter.ts`, admin card on `/server`
- Retired ChatGPT note: `where to look for/CHATGPT-PROMPT.md`
- Login: `server/auth.ts` y `server/api/login.ts`
- Rutas HTTP: `server/api/`
- Arranque: `server/index.ts` (sirve el client y el API en el mismo puerto)
