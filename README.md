# Production Order Dashboard

A small ERP screen where a manufacturing manager can view production orders, add new ones, and update their status. 

## Setup 

Requires Node.js 20 or newer. Run the backend and frontend in two separate terminals. 

```bash
# Terminal 1: backend, runs on http://localhost:3000
cd backend
npm install
npm run seed
npm run dev

# Terminal 2: frontend, runs on http://localhost:5173
cd frontend
npm install
npm run dev
```

`npm run seed` is optional and adds three sample orders. Run `npm test` inside each folder to run the tests.

## Technical choices

I used Vue 3 with Pinia because Pinia is the official, lightweight state library for Vue 3. Express keeps the API small and easy to follow. SQLite needs no database server, so the project runs after a clone and `npm install`, and it also generates the Order ID automatically. The Add new form uses the native `<dialog>` element, which handles keyboard focus and the Esc key without an extra library. The Vite dev server forwards `/api` requests to the backend, so no CORS setup is needed.

## Architecture

```
Vue page + Pinia store -> /api -> Express routes (app.js) -> SQLite
``` 

The Vue page shows the orders and passes user actions to the Pinia store, which calls the REST API. Express validates each request and reads or writes SQLite. The frontend and backend only communicate through the three `/api/orders` endpoints, so either side can change without touching the other.

## Scalability and performance 

Today the app is one Express server backed by one SQLite file, which comfortably handles a few thousand orders. It is built so it can grow in stages rather than being rewritten. 

**Database.** SQLite allows only one write at a time, so I would move to PostgreSQL once several managers are editing orders together. All the SQL currently sits in `app.js`, so the first step would be moving it into its own file, and the switch would only touch that file.

**Speed.** `GET /api/orders` returns every order, so I would add pagination and filtering, with database indexes on `status` and `due_date`. Because the list is read far more often than it changes, caching it, for example in Redis, would take most of the load off the database.

**Separate services.** As traffic grows or teams split up, order management can become its own Order Service with its own database, handling creating, updating and validating orders. The dashboard would then focus on the UI and views, acting as a lightweight backend-for-frontend that talks to that service over REST or GraphQL. Once the database is shared, several copies of the API can run behind a load balancer.

## Testing Strategy

The backend tests use Jest and Supertest to send real HTTP requests to the app. Each test gets a fresh in-memory SQLite database, so no test depends on another. Six tests cover creating an order (auto-generated ID and default Pending status), rejecting bad input (a quantity of zero and a date that does not exist), changing a status, reopening a Completed order, and returning 404 for an unknown order.

On the frontend, Vitest and Vue Test Utils run three tests on the status control, which holds the only real logic in the UI. The buttons stay enabled while an order is open, they disable when an order is Completed while the checkbox stays usable, and unticking the checkbox requests In Progress. Run them with `npm test` in each folder. The form dialog and page layout are not covered by automated tests, and component and end-to-end tests would be the next step. 

## Assumptions

- A Completed order can be reopened by unticking the checkbox, which sets it to In Progress.
- The due date is a plain date with no time zone.
- There is one kind of user and no login. 

## For non-technical readers

Many factories track production orders in spreadsheets and chat messages, and managers spend time asking what the status of an order is. This dashboard puts every order in one place, with its quantity, due date and status visible to everyone, and a status can be changed with one click. That removes much of the copying, re-typing and chasing that make up routine operations, which is the work SuDu AI aims to automate (80% of it). It also keeps order data clean and consistent, so later automation can build on it.

## AI Usage Log
I used Claude (Anthropic) throughout this task. I started by uploading the task brief and a hand-drawn sketch of the layout. I then described the screen I wanted: an Add new button at the top right, a table of orders with an auto-generated Order ID, and a status column with a red Pending and yellow In Progress segmented control plus a Completed checkbox. I then asked for changes: allow unticking Completed to reopen an order, stop the quantity box accepting e, +, -, and ., and clean up and polish the interface. I ran the generated setup script, started both servers, and checked the result in the browser. 

**1. First build**
- **Exact prompt:** "i want you to put a add new button on the top right. beneath it, should be the columns of whatever they need. order id must be auto generated. status should include segmented button for in progress and pending with red for pending and yellow for in progress but also include checkbox for completed. once user hit the checkbox, segmented button should be disabled. follows best practices as in the instruction. The code should be efficient." 
- **Response:** A step-by-step guide with a full backend and frontend.
- **How I used it:** This set the structure of the project and the design of the status control, which carried into the final code.

**2. Reopening completed orders**
- **Exact prompt:** "should allow me to unclick the complete checkbox whenever i want thus enabling the in progress."
- **Response:** Claude removed the backend rule that refused changes to a Completed order, kept the checkbox always usable, and made unticking it set the status to In Progress. It also updated the tests to match.
- **How I used it:** This change is part of the final code. The code that changed:

In `backend/src/app.js`, this block was removed:

```diff
-    // Completed is final. The UI locks it too, but the API shouldn't rely on that.
-    if (row.status === 'Completed') {
-      return res.status(409).json({ message: 'Completed orders cannot be changed.' });
-    }
```

In `frontend/src/components/StatusButtons.vue`, the checkbox handler changed:

```diff
-function tickCompleted(event) {
-  event.target.checked = false;
-  emit('change', 'Completed');
-}
+function toggleCompleted(event) {
+  const wantsCompleted = event.target.checked;
+  event.target.checked = isCompleted.value;
+  emit('change', wantsCompleted ? 'Completed' : 'In Progress');
+}
```

```diff
-      <input type="checkbox" :checked="isCompleted" :disabled="isCompleted" @change="tickCompleted" />
+      <input type="checkbox" :checked="isCompleted" @change="toggleCompleted" />
```

**3. Quantity input bug**
- **Exact prompt:** "fix the code. i am able to type e, -, ., + for the numeric, though it doesnt let me enter"
- **Response:** Claude explained that browsers allow those characters in a number box because they are valid in scientific notation. It added two functions to the Add new form: one blocks the keys e, E, +, -, . and , as they are typed, and the other only allows pasting digits. It also noted that the server still validates quantity, because browser checks can be bypassed.
- **How I used it:** This change is part of `frontend/src/components/OrderForm.vue` in the final code. The code that changed:

```diff
+function blockNonDigits(event) {
+  if (['e', 'E', '+', '-', '.', ','].includes(event.key)) {
+    event.preventDefault();
+  }
+}
+
+function blockBadPaste(event) {
+  const text = event.clipboardData.getData('text');
+  if (!/^\d+$/.test(text)) {
+    event.preventDefault();
+  }
+}
```

```diff
-      <input id="quantity" v-model="quantity" type="number" min="1" step="1" required />
+      <input
+        id="quantity"
+        v-model="quantity"
+        type="number"
+        inputmode="numeric"
+        min="1"
+        step="1"
+        required
+        @keydown="blockNonDigits"
+        @paste="blockBadPaste"
+      />
```