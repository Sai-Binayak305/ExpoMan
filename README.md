# ExpoMan

ExpoMan is a single-user MERN expense tracker for personal spending in Indian rupees. Enter a purchase once, see how it changes the monthly total, then filter the history to answer questions such as “How much did I spend on transport last month?”

![Monthly overview with fictional data](docs/overview.png)

[Mobile overview](docs/mobile.png) · [Expense form](docs/add-expense.png) · [Walk through a request](docs/walkthrough.md)

## What you can do

- Add expenses with a description, amount, category and date. Edit any entry or confirm a deletion.
- Switch months to compare total spending, expense count, average purchase and category totals. The percentage compares the selected month with the previous calendar month. A month with no previous spending has no percentage.
- Search descriptions and filter by category. The summary always describes the whole selected month. **All expenses** searches across months.
- Export every matching row to CSV, including rows on other pages.

## Run locally

Use Node.js 22.12 or newer, npm and a running MongoDB instance. Run all commands from the project root.

1. Install dependencies from the lockfile.

   ```sh
   npm ci
   ```

2. Start MongoDB. If it already runs on port 27017, skip this step. Otherwise, with MongoDB Community Server installed and `mongod` on your PATH, create an empty data directory and run the following in a separate terminal. On subsequent runs, reuse the same directory.

   ```sh
   node -e "require('node:fs').mkdirSync('.local/mongodb', {recursive: true})"
   mongod --dbpath .local/mongodb --bind_ip 127.0.0.1 --port 27017
   ```

   The app defaults to `mongodb://127.0.0.1:27017/expoman` and port `5000`. To override them, copy [.env.example](.env.example) to `.env` and edit `MONGODB_URI` or `PORT`. Keep credentials out of Git.

3. Optionally load 18 fictional expenses covering the current and previous month. The seed script skips a collection that already contains expenses.

   ```sh
   npm run seed
   ```

4. Start the API and React development server together.

   ```sh
   npm run dev
   ```

   Open [http://127.0.0.1:5173](http://127.0.0.1:5173) or the URL printed by Vite. Stop the servers with Ctrl+C.

For a production build served locally by Express, stop the development servers first and run the commands below. Open [http://127.0.0.1:5000](http://127.0.0.1:5000) unless you changed the port.

```sh
npm run build
npm start
```

## Architecture

| Location | Responsibility |
| --- | --- |
| [client/src](client/src) | React 19 state and components, native dialogs, SVG chart, CSV export and Fetch requests. Vite serves the development app and proxies `/api` to Express. |
| [shared/expenses.js](shared/expenses.js) | Category list, decimal conversion, calendar validation and summary calculations. The server repeats form validation for direct API calls. |
| [server/app.js](server/app.js) | Express 5 routes, JSON parsing, status codes, error handling and serving the built React app. |
| [server/database.js](server/database.js) | Mongoose schema, MongoDB connection and index on date and document ID. |
| [tests](tests) | Node's test runner for unit and API tests, plus Playwright for Chrome workflows. |

The browser sends a decimal string such as `"15.75"`. The server converts it to `1575` integer paise before writing to MongoDB. Totals are calculated in paise. A purchase date is a calendar day stored as `YYYY-MM-DD`, so changing time zones does not move a purchase into another month.

## API

| Method and path | Successful response |
| --- | --- |
| `GET /api/expenses` | 200 and an array ordered by date, then ID, both descending |
| `POST /api/expenses` | 201 and the created document |
| `PUT /api/expenses/:id` | 200 and the edited document |
| `DELETE /api/expenses/:id` | 204 with no response body |

POST and PUT accept all four fields as JSON with the header `Content-Type: application/json`.

```json
{
  "title": "Bus pass",
  "amount": "15.75",
  "category": "Transport",
  "date": "2026-04-30"
}
```

Descriptions must contain 1–80 characters after trimming. Enter a positive amount with up to eight whole digits and two decimal places. Use Food & Dining, Shopping, Transport, Bills, Entertainment or Other. Responses include `_id` and `amountPaise`.

Errors include a readable `message` and, when applicable, per-field `errors`. Expect 400 for invalid fields, JSON or IDs, 404 for missing records, 413 for bodies over 8 KB and 415 for unsupported content types or encodings. Database connectivity failures return 503. Unexpected server errors return 500 with a generic message.

## Verification

Start local MongoDB on port 27017. The tests create temporary databases with unique names on localhost and clean them up afterward. They do not use the app's configured database. The browser test requires Google Chrome and a fresh build. Keep port 5199 free.

```sh
npm test
npm run build
npm run test:ui
```

The [API tests](tests/api.test.js) use HTTP requests and query MongoDB to check what persisted. They also simulate a database outage and an application error. The [browser tests](tests/browser.spec.js) cover desktop and mobile layouts, validation and focus, date boundaries in two time zones, filtering, pagination, CSV quoting across pages, network failure and retry, page reload, edits across months and deletion with cancellation.

## AI development experience

Development used OpenAI Codex for implementation and automated tests. The [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) helped review the local Git history and design regression tests. One Code0 chat through OpenRouter reviewed three questions about the expense form, API failures and calendar dates. The prompt described the behavior and asked for a fix and a test for each issue. The results below distinguish the suggestions from what the tests established.

| Activity | How Code0 helped | Independent check and outcome |
| --- | --- | --- |
| Make form errors accessible | Code0 chat suggested linking each error with `aria-describedby` and moving focus after validation. | Chrome reproduced the original focus failure. [ExpenseDialog](client/src/ExpenseDialog.jsx) now focuses the first invalid field after React renders its message. Playwright checks that focus moves from description to amount after a correction and that all four fields expose their error descriptions. |
| Distinguish API failures | Code0 chat suggested testing separate responses for connectivity failures and unexpected exceptions. Its advice to return 503 for parsing errors would misclassify invalid requests. | The original API returned 503 for a simulated `TypeError`. [Express](server/app.js) now returns 500 for that case and 503 for a simulated MongoDB network failure. Tests check that neither response exposes internal error details. Malformed JSON still returns 400. |
| Verify month boundaries | Code0 chat suggested testing New Year and daylight saving boundaries. It also proposed displaying UTC timestamps in local time. | Formatting midnight UTC on January 1 in Los Angeles produced December 31. ExpoMan therefore keeps date-only strings and UTC display. At the same simulated instant, Chrome in Los Angeles and Kolkata showed identical stored dates, including leap day, but different correct defaults for today's date. |
| Check money storage | Code0 Git Tree showed the changes to `shared/expenses.js` and `server/database.js` in `140fbb1`, making it possible to compare the parser's eight-digit limit with the schema's integer range. | Saved ₹0.01 and ₹9,99,99,999.99 via HTTP and read back 1 and 9,999,999,999 paise. A direct attempt to save fractional paise failed and preserved the stored value. |
| Debug expense pagination | Code0's diff viewer for `1e4b4d9` showed that `ExpenseTable` held the page number while `main.jsx` sorted edited rows. That split explained why a saved entry could disappear from view. | Reproduced the failure in Chrome when moving a ride from page one to page three. The dashboard now selects the page containing the saved record. The regression test checks the row and page range. |

## Known limitations

- One shared ledger, no login or authorization. Use this on a trusted local machine. Do not expose it publicly with personal financial data.
- INR only, with six predefined categories. There is no currency conversion or recurring payment scheduler.
- The browser loads the whole ledger and filters it locally. Large collections would benefit from server-side paging and aggregation. Reload to see changes made in a different browser tab.
