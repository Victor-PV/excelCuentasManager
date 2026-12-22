# excelCuentasManager

A web app to record expenses, income and investments in a Google Sheets spreadsheet from your phone. It is designed for one-handed use and can be installed as an app (PWA). The interface is in Spanish.

## What it does

1. You choose the type (expense, income or investment), the category, the date, the concept and the amount.
2. Before anything is sent, a window shows you a summary to confirm.
3. The entry is saved in the spreadsheet, and the app tells you whether it worked or failed.

The app only adds entries. To view, edit or delete them, use the spreadsheet itself.

## How it works

```
App (Vue) → Google Apps Script → Google Sheets
```

The app has no server of its own: it sends each entry to a Google Apps Script, which writes it to the spreadsheet. The code for that script is not in this repository.

You need an **access token** to save entries. The app asks for it the first time, stores it in the browser, and lets you change it from the settings button. Never commit it to the repository.

## Development

You need Node.js (tested with version 24). The project is in the `excelCuentasManager` subfolder:

```bash
cd excelCuentasManager
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app locally |
| `npm run build` | Checks the types and creates the production build |
| `npm run deploy` | Builds the app and publishes it to GitHub Pages |

> Running the app locally also writes to the real spreadsheet: if you send a test entry, you will have to delete it by hand.

Built with Vue 3, TypeScript and Vite.

## More information

The detailed documentation (in Spanish) is in [`excelCuentasManager/.claude/knowledge`](excelCuentasManager/.claude/knowledge/README.md). Before changing the categories or the data that is sent, read [`contracts.md`](excelCuentasManager/.claude/knowledge/contracts.md): the spreadsheet expects exact texts.
