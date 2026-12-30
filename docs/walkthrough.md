# ExpoMan walkthrough

## A short demo

1. With sample data loaded, note the monthly total and expense count.
2. Add **Bus pass** for ₹15.75 under Transport, using today's date. The total should rise by ₹15.75 and the count by one.
3. Search for **Bus pass** and export the results. The CSV contains the matching purchase. The chart still represents the entire month.
4. Change the purchase date to last month. The overview follows the edited entry. Refresh, select **All expenses**, and search again to check persistence.
5. Cancel a deletion, then confirm it. The first action leaves the expense intact. The second removes it from MongoDB.

## Follow one save through the code

1. [ExpenseDialog.jsx](../client/src/ExpenseDialog.jsx) collects the fields using FormData. The shared validator returns messages keyed by field name. A failed save keeps the dialog and the user's values open.
2. [utils.js](../client/src/utils.js) sends a POST for a new entry or PUT for an edit. It checks the HTTP status and handles a successful DELETE without trying to parse an empty body.
3. [app.js](../server/app.js) checks the request type, validates the fields again and builds a new object containing only the fields the API accepts. This prevents a submitted `amountPaise` field from overriding the computed value.
4. [database.js](../server/database.js) applies schema constraints. Mongoose writes the document and returns its MongoDB ID. Updates run validators too.
5. [main.jsx](../client/src/main.jsx) updates React state only after the API succeeds. It sorts the rows and chooses the month and page containing the saved expense.
6. [Summary.jsx](../client/src/Summary.jsx) derives totals and chart segments from the selected month's rows. [ExpenseTable.jsx](../client/src/ExpenseTable.jsx) paginates the filtered results.

## Decisions worth explaining

**Why store paise?** Parsing whole and fractional digits separately converts `"15.7"` to 1,570 paise. Summing integers avoids decimal rounding errors. Only the displayed average needs rounding to the nearest paisa.

**Why validate twice?** Browser validation gives immediate feedback. Direct API clients can skip the form. The server checks the same rules and the database schema also protects writes made by server-side scripts.

**Why not store a monthly total?** It can be derived from the expenses. Storing it separately would require keeping it synchronized after each edit or deletion. For a small ledger, a single pass over the month's expenses is enough.

**Why split the Express app from the server?** Tests import the app and listen on a temporary port. The normal startup file handles the configured port and waits for MongoDB before accepting requests.

**What would change for multiple users?** Add authentication, attach an owner to every expense, and restrict every read, update and deletion by the signed-in user's ID. Move pagination and monthly aggregation into MongoDB when the collection grows.
