# Client spreadsheet (no SQL, no Mongo)

The spreadsheet is not stored in a company Drive folder. Each client creates a Google Sheet in their own Drive, in any folder they choose, and deploys `server/google-sheet/Code.gs` from that file.

On `/admin`, paste the spreadsheet link, the web app link ending in `/exec`, the tab that receives new applications, and the tab this registry reads. The script writes to the spreadsheet id sent with each application, so the same script works for a file in the client's folder. Deploy the web app as **Me** (the Google account that owns the file) and **Anyone**. A script deployed from the company account can only open files that company account can already see.

## Who uses this file

The client uses their own spreadsheet as the database. Day-to-day filtering, edits, email, and WhatsApp happen on the staff board at `/admin`. Document notes stay on that board and in the Excel download. They are not a new column in the spreadsheet.

`Candidates` still has one row per person. A staff edit of a phone number or certification updates that same reference. The old Staff filters tab can remain in the file, but the client does not need it.

## Install on the client's spreadsheet

Do this from the spreadsheet the client created.

1. Extensions → Apps Script. The project name must be this spreadsheet, not Untitled project.
2. Select all code, delete it, and paste `server/google-sheet/Code.gs`. Save.
3. Deploy → Manage deployments → pencil on the web app that ends in `/exec` → New version → Deploy. Do not create a second web app.
4. In the script editor, choose `setupSheet` and Run. Approve the Google permission screen.
5. When it finishes, the spreadsheet opens on **Staff filters**. A tab named `Backup …` is the copy made before any rows were rewritten. Leave that backup in place.

`setupSheet` is safe to run again. It will not add a second copy of someone who already has a reference number.

Until step 4 has been run, new applications still save in this app, but the script will not append them onto the old column layout.

## Desktop, Android, and iPhone

The same yellow cells are the controls on every device. This was checked against Google’s documentation, not by tapping a phone in this session.

- Computer: open the **Staff filters** tab. Click a yellow cell and choose one answer. Use another yellow Choice cell for a second answer. Set Any or All on that question.
- iPhone and iPad: Google’s help says a dropdown created on a computer can be used to select one option in the Sheets app. Tap the yellow cell and choose one answer. Multi-select chips are documented as unavailable on mobile, which is why each answer has its own cell.
- Android: the Sheets app can open an existing dropdown and choose one item. Tap the yellow cell and choose one answer.
- To clear a choice, delete that yellow cell. Leave Match on Any.
- Do not use the funnel icon on a column header for Languages, Industries, Certifications, or Tasks. That menu is still Google’s normal filter and still lists whole cells.

## Check it without adding fake people

1. On Staff filters, delete every yellow Choice cell. Set each Match cell to Any. Every person on Candidates should appear once in Matching candidates.
2. Under Certifications, choose OSHA 10 Construction. People who have that certification appear, including people who also have OSHA 30 or NFPA 70E. People who only have OSHA 30 do not.
3. Under Industries, also choose Solar. The list keeps only people who have both.
4. Set Certifications to All and choose OSHA 10 Construction and OSHA 30 in two Choice cells. Only people who selected both remain.
5. Delete the yellow Choice cells. The full list returns.
6. Open a yellow dropdown and confirm the choices are single labels, never a joined list such as `OSHA 10; OSHA 30`.

Cleanup: delete the yellow Choice cells and leave Match on Any. Do not delete rows on Candidates. Do not send a test row unless you want a real extra row on the live sheet.

If Unparsed answers has text, that value was kept because it did not match a known option. It is not used as a filter choice.

The local Excel and CSV files remain a backup of the Yes/No webhook fields. They are not the phone filter.
