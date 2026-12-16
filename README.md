# Campus Study Space Finder

## Team

| Name | GitHub Username |
|---|---|
| Alexander Genov | Axgenov |
| Benjamin Hamilton | Benhammy96 |
| Mena Ibeku | MenaIbeku |

## Working Agreement

1. Communication will be done through iMessage. We have a dedicated group chat and will meet over FaceTime or in person depending on team availability.
2. Monday through Friday, the team will meet after 4:00 PM for daily scrum calls and code reviews to go over completed work and debugging.
3. PRs will be considered complete when the other two team members review and approve the PR.
4. Disagreements will be resolved by a team vote, with the majority deciding how to move forward.

## Project Domain and Finished Features

Campus Study Space Finder helps students discover and share places to study on campus. Listings describe a space's location, noise level, capacity, and suitability for group study.

| Feature | Current behavior |
|---|---|
| Browse | Anyone can open `/spaces`, see listings newest first, and follow a name to its detail page. |
| Accounts | Sign up, log in, view the current account's name and role, and log out. Public signup creates a member account. |
| Add a space | Signed-in users submit the form on `/spaces`. HTMX adds the new card without reloading the page. |
| Capacity | Optional number input and slider. Leave it unspecified or provide a positive whole number. Counts above 1,000 display as `1,000+`. |
| Group friendly | The checkbox saves a boolean; checked spaces show a Group friendly label on their list cards. |
| Delete a space | Owners and admins see a Delete button on list cards. Confirmation is required, and HTMX removes the card without a page reload. |
| Update a space | Owners and admins can edit allowed fields through `PATCH /spaces/:id`. |
| Admin accounts | A trusted operator creates an admin with `npm run create-admin`; the admin uses the normal login form. |

Updates are available through the API; there is no browser edit form. Capacity describes the size of a space, and live occupancy is not tracked. The unused `isAvailable` field has been removed from the model and accepted write fields.

## Getting Started

### 1. Prerequisites and dependencies

Use Node.js 22.16+ on the 22.x line or Node.js 24.x, npm, and a reachable MongoDB instance. The course dev container supplies the `dc-up` helper; it is not a standard command on a local computer.

```sh
git clone https://github.com/MenaIbeku/326project.git
cd 326project
npm ci --include=dev
cp .env.example .env
```

For an existing checkout, keep your current `.env`. Install development dependencies too: `npm start` uses the Tailwind CLI in its `prestart` script.

### 2. Configure MongoDB and sessions

Choose the MongoDB connection that matches where the app runs:

- **Inside the course dev container:** run `dc-up mongo`. The example `MONGODB_URI` connects to the container's `mongo` service and `devdb` database.
- **On your own computer:** start your MongoDB server and replace `MONGODB_URI` in `.env` with its connection string. For a local development server without authentication, use `mongodb://127.0.0.1:27017/study_spaces`. The container hostname `mongo` will not normally resolve on your host.
- **With a hosted MongoDB instance:** use its connection string and configure database credentials and network access for the machine running the app.

Generate a session secret:

```sh
node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))'
```

Paste the output into `SESSION_SECRET` in `.env`. Keep `.env` private; it is ignored by Git. Keep the secret stable across restarts and app instances, since changing it invalidates existing session cookies.

| Variable | Requirement / default |
|---|---|
| `MONGODB_URI` | Required; no fallback connection string. |
| `SESSION_SECRET` | Required; at least 32 UTF-8 bytes. Use the random value generated above. |
| `PORT` | Defaults to `3000`. |
| `NODE_ENV` | Defaults to `development`. Use this for local HTTP; `production` makes session cookies HTTPS-only. |
| `TRUST_PROXY` | Only `1` enables trust for one proxy hop; any other value leaves it disabled. Use `1` only behind one trusted reverse proxy. |

For production, use HTTPS and set `NODE_ENV=production`. If one trusted reverse proxy terminates HTTPS, set `TRUST_PROXY=1` so Express can recognize the original HTTPS request.

### 3. Start and open the app

```sh
npm start
```

`prestart` builds `public/styles.css`, then `server.js` validates the session secret, connects to MongoDB, initializes the User indexes (including unique email), and waits for the session collection and expiry index before listening. Startup exits with an error if those steps fail.

Open [http://localhost:3000/spaces](http://localhost:3000/spaces), or use your configured port. Browse publicly, then use **Sign up** or **Log in** before adding a space. The `/` route displays only the application name.

Check the HTTP server with:

```sh
curl -i http://localhost:3000/health
```

The public endpoint returns `200` with `{ "status": "ok" }`. It runs before session middleware and does not perform a live database check.

### 4. Create an admin when needed

With `MONGODB_URI` configured in `.env`, run from an interactive terminal:

```sh
npm run create-admin
```

Enter a name, email, password, and password confirmation. Password entry is hidden. The command validates and hashes the password, inserts an admin, then disconnects from MongoDB. It rejects an existing email without upgrading the account or changing its password. It accepts no arguments or piped input. Creating an admin does not log in; visit `/auth/login` afterward. There is no public admin-creation endpoint or default admin account.

### Styles during development

`styles/input.css` imports Tailwind and defines visible keyboard focus outlines. Utility classes in the EJS views produce a stacked mobile layout and two columns on the list page at medium widths and above.

```sh
npm run build:css
npm run watch:css
```

The first command builds once; the second watches for changes in a separate terminal. The browser loads `/styles.css`. The `/spaces` page also loads HTMX 2.0.11 from a pinned CDN URL, so its create/delete interactions require browser access to that CDN. Account forms and account controls use local JavaScript.

## System Diagram

```mermaid
flowchart TD
    Browser["Browser: EJS pages, HTMX, public/auth-client.js, public/app.js"]
    API["JSON API client with session cookie"]
    App["app.js: Express, body parsers, static files"]
    Health["GET /health: 200 JSON"]
    Session["config/session.js: express-session"]
    Store["connect-mongo: session storage"]
    AuthRoutes["routes/auth.js: JSON and origin checks for POST"]
    SpaceRoutes["routes/spaces.js: public GET; requireLogin for writes"]
    AuthController["authController.js: account responses and session lifecycle"]
    SpaceController["spacesController.js: EJS pages, create partial, JSON"]
    AuthService["authService.js: validation and bcrypt"]
    SpaceService["spacesService.js: validation and owner/admin checks"]
    UsersRepo["usersRepository.js"]
    SpacesRepo["spacesRepository.js"]
    UserModel["models/User.js: Mongoose"]
    SpaceModel["models/Space.js: Mongoose"]
    DB[("MongoDB: users, spaces, sessions")]
    Admin["scripts/createAdmin.js: interactive terminal"]
    CSS["Tailwind CLI: styles/input.css to public/styles.css"]

    Browser --> App
    API --> App
    App --> Health
    App --> Session
    Session <--> Store
    Store <--> DB
    Session --> AuthRoutes --> AuthController --> AuthService --> UsersRepo --> UserModel
    Session --> SpaceRoutes --> SpaceController --> SpaceService --> SpacesRepo --> SpaceModel
    AuthController -->|"GET /auth/me user lookup"| UsersRepo
    AuthController -->|"regenerate, save, destroy"| Session
    UserModel <--> DB
    SpaceModel <--> DB
    Admin --> AuthService
    CSS -->|"served by Express"| Browser
    AuthRoutes -->|"EJS account forms"| Browser
    AuthController -->|"JSON"| Browser
    SpaceController -->|"EJS pages, create partial, or JSON"| Browser
```

### Startup and request flow

- **Startup:** `server.js` loads `.env`, uses `config/database.js` to connect Mongoose, initializes indexes and the MongoDB session store, then creates the Express app and starts listening. The admin command connects separately to provision an account.
- **Sessions:** the browser sends a signed `study-space.sid` cookie. `express-session` loads the session from MongoDB before `/auth` and `/spaces` routes run. Signup/login regenerate the session, set `userId` and `role`, and save before responding. Logout destroys the stored session and clears the cookie.
- **Public pages:** list/detail requests pass through controller, service, repository, and Mongoose, then return server-rendered EJS. The list controller determines whether each card should show Delete for the current user.
- **Create:** HTMX sends URL-encoded form data to `POST /spaces`; `requireLogin` checks the session. The service validates input and assigns the owner from the session. A successful `201` EJS partial is inserted at the top of `#space-list`, and the form resets. Non-HTMX clients receive JSON.
- **Create errors:** validation and save failures return an HTML error partial with `HX-Retarget: #form-error`. `public/app.js` enables the error swap and handles JSON authentication errors, oversized submissions, and connection failures.
- **Update/delete:** `requireLogin` checks the session, then the service loads the record and permits only its owner or an admin. PATCH validates allowed changes; DELETE removes the record. Both return JSON. For browser deletion, HTMX's `hx-swap="delete"` removes the closest list item after the `200` response; `public/app.js` manages keyboard focus and displays failures beside the button.

## Routes and API Behavior

| Method and path | Access | Successful response |
|---|---|---|
| `GET /` | Public | Application-name text. |
| `GET /health` | Public | `200 { "status": "ok" }`. |
| `GET /auth/signup`, `GET /auth/login` | Public | EJS account forms. |
| `POST /auth/signup` | Public | `201 { "user": { ... } }`; creates a member and session. |
| `POST /auth/login` | Public | `200 { "user": { ... } }`; starts a new session. |
| `POST /auth/logout` | No login required | `204`; destroys any session and clears the cookie. |
| `GET /auth/me` | Signed in | `200 { "user": { ... } }`; otherwise `401`. |
| `GET /spaces` | Public | EJS list page, newest first. |
| `GET /spaces/:id` | Public | EJS detail page. |
| `POST /spaces` | Signed in | `201` saved-space JSON, or an EJS list-item partial with `HX-Request: true`. |
| `PATCH /spaces/:id` | Owner or admin | `200` updated-space JSON. |
| `DELETE /spaces/:id` | Owner or admin | `200 { "message": "Study space deleted successfully." }`. |

Authentication POST requests require `Content-Type: application/json` (`415` otherwise). A supplied `Origin` must match the app's origin (`403` otherwise). Signup takes `name`, `email`, and `password`; login takes `email` and `password`; logout takes `{}` or no body with the JSON header. Account responses never include passwords or password hashes.

For JSON space writes, send `Content-Type: application/json` and retain the session cookie from signup/login. For example, this is a valid create body:

```json
{
  "name": "Library Room 201",
  "location": "Main Library, second floor",
  "noiseLevel": "quiet",
  "groupFriendly": true,
  "capacity": 8
}
```

PATCH accepts any subset of `name`, `location`, `noiseLevel`, `groupFriendly`, and `capacity`. Sending only unsupported fields returns `400`. The server ignores supplied `owner` values and does not allow ownership changes.

Protected space writes return `401` without a login; unauthorized updates/deletes return `403`; malformed IDs or invalid input return `400`; missing records return `404`. Duplicate account emails return `409`, and incorrect login credentials return `401`. JSON and URL-encoded bodies are limited to 16 KiB (`413` when exceeded). JSON errors use `{ "error": "..." }`; space-detail errors use text, and HTMX create validation/save errors use HTML partials.

## Data and Authentication

### Study spaces

[`models/Space.js`](models/Space.js) defines the storage schema; [`services/spacesService.js`](services/spacesService.js) applies the request validation and authorization rules.

| Field | Behavior |
|---|---|
| `name`, `location`, `noiseLevel` | Required nonempty strings, trimmed by the service. Noise level is free text. |
| `groupFriendly` | Boolean, default `false`. JSON clients must use `true` or `false`; the HTMX controller converts the checkbox value. |
| `capacity` | Optional positive safe integer. The service accepts a number or numeric string. Omit it when unspecified; empty strings, `null`, zero, negatives, and fractions are rejected by the service. |
| `owner` | Required User ObjectId, assigned from the authenticated session. |
| `_id`, `createdAt`, `updatedAt` | MongoDB ID and Mongoose timestamps. |

The capacity slider's first position means unspecified; its last position submits `1001`, displayed as `1,000+`. Typed values above 1,000 are also accepted within the service's safe-integer limit. Cards show group-friendly status when true; detail pages show the name, location, noise level, and optional capacity.

[`repositories/spacesRepository.js`](repositories/spacesRepository.js) returns plain objects and provides:

| Method | Result |
|---|---|
| `listSpaces()` / `getAll()` | All spaces sorted newest first, or an empty array. |
| `findById(id)` | One space, or `null` if missing. |
| `createSpace(data)` / `create(data)` | Saved space with its ID and timestamps. |
| `updateById(id, changes)` | Updated space, or `null` if missing. |
| `removeById(id)` | Deleted space, or `null` if missing. |

Per-record methods accept MongoDB ObjectIds or 24-character hexadecimal ID strings and reject malformed IDs. Repository updates allow only editable fields and run schema validation; the service enforces the additional input and ownership rules.

### Users and sessions

[`models/User.js`](models/User.js) stores a name, normalized unique email, bcrypt `passwordHash`, `member` or `admin` role, and timestamps. The hash is excluded from ordinary reads and serialization. [`repositories/usersRepository.js`](repositories/usersRepository.js) supplies member/admin creation and ID/email lookups, including a dedicated lookup with the hash for authentication.

[`services/authService.js`](services/authService.js) trims names (1–100 characters), trims and lowercases emails (basic format validation, maximum 254 characters), and hashes passwords with bcrypt cost 12. Signup/admin passwords need at least 12 Unicode characters, cannot be entirely whitespace, and must fit within 72 UTF-8 bytes. Passwords are not trimmed. Public signup always creates a member, regardless of extra role or identity fields in the request.

Sessions store `req.session.userId` (the User ID as a string) and `req.session.role`. `/auth/me` retrieves the saved user and refreshes the session role. `connect-mongo` uses the existing database connection and the `sessions` collection. The cookie is HTTP-only, uses `SameSite=Lax`, has an eight-hour maximum age, and is secure in production. MongoDB uses a TTL index to remove expired sessions.

## Tests and Verification

### Automated tests

```sh
npm test
npm run test:node
```

| Command | Coverage | Requirements |
|---|---|---|
| `npm test` | Jest service tests in `_tests_/spacesService.test.js`: validation, defaults, capacity, removed availability field, ownership, permissions, and repository errors. | Installed dependencies; no MongoDB needed. Repository functions are mocked with `jest.unstable_mockModule`. |
| `npm run test:node` | Node tests in `test/`: schema defaults/validation, repository CRUD and protected fields, account hashing and roles, sessions, routes, HTMX capacity and deletion permissions. | A local `mongod` executable on `PATH`, plus permission to start processes and bind local ports. |

Integration tests start isolated temporary MongoDB instances on free ports and remove their data afterward. They do not use the app's `MONGODB_URI` or require an existing MongoDB server. If `mongod` is elsewhere, set its path in the shell:

```sh
MONGOD_BINARY=/full/path/to/mongod npm run test:node
```

The test command does not load `.env`, so setting `MONGOD_BINARY` only there will not work. To run only database-free schema checks, use `node --test test/spaces.test.js`.

### Browser checks

1. Start the app, open `/spaces` while logged out, and confirm existing listings and their detail links work. Submitting the add form should display a login message.
2. Sign up with a new email and a valid password. Confirm the browser returns to `/spaces` and shows your name and `(member)`. Reload, then open `/auth/me` to confirm the session persists without exposing a password/hash.
3. Submit an empty add form while signed in. Confirm an inline validation error. Then add a recognizable space with a location and noise level; it should appear first without reloading, and the form should reset.
4. Create spaces with capacity omitted, `1`, and the slider's `1,000+` position. Check the card and detail page displays. Toggle Group friendly and confirm its label appears only on checked cards.
5. Stop and restart the app while leaving MongoDB running and using the same `.env`. Confirm the saved spaces and login session persist.
6. Log out, then try an incorrect password and a correct password. Confirm error feedback, successful login, and `401` from `/auth/me` after another logout. Reusing a registered signup email should produce a duplicate-account error.
7. With two member accounts, create a space as User A and view it as User B. User B should have no Delete button for it. A PATCH or DELETE using User B's session should return `403`; logged-out writes should return `401`.
8. As the owner, send a PATCH with an allowed field and confirm the detail page reflects it. As an admin created through the terminal command, confirm another user's space can be updated/deleted. In the list UI, cancel a deletion first, then confirm it and verify the card disappears.
9. Use Tab/Shift+Tab through the form, capacity controls, links, account controls, and Delete buttons. Check visible focus, Space/Enter activation, inline alerts, and focus moving to an adjacent link or the add button after deletion. Successful create should keep focus on the add button so the next Tab reaches the new result.
10. Check `/spaces` at 375px and 1280px widths: the form and list should stack on mobile and sit side by side on desktop, without horizontal scrolling.

### Troubleshooting

| Symptom | Check |
|---|---|
| `dc-up` is not found | Use it inside the course dev container, or start MongoDB locally and update `MONGODB_URI`. |
| Startup fails | Check the URI, reachable MongoDB server, database permissions for indexes, and session secret length. |
| Local HTTP login does not persist | Use `NODE_ENV=development`; production cookies require HTTPS. |
| HTMX create/delete does not update the page | Check CDN access and browser network errors; log in before creating and use an owner/admin account for deletion. |
| Tailwind command is missing | Run `npm ci --include=dev` to include the Tailwind CLI. |
| Integration tests cannot start MongoDB | Install `mongod` or set `MONGOD_BINARY` in the shell, and allow local processes/ports. |

## Design Decisions

Benjamin Hamilton: I kept the validation in the service layer instead of putting it in spacesController.js. We could’ve validated everything in the controller, but that would’ve mixed the request handling with the actual app rules. Keeping it in the service makes the controller cleaner and the validation easier to reuse.

For Sprint 3, I used HTMX for the add-space form instead of keeping the fetch request and reloading the page. HTMX let the server return the new space directly, so I needed less frontend JavaScript and the page did not have to reload. Keeping fetch would have meant more JavaScript or a full-page reload after every submission.

For sprint 4, I used HTMX to block repeat submissions while keeping the Add study space button focusable. I could have kept disabling the button during each request. In testing that made the button lose keyboard focus on slower requests. Keeping focus on the button means the next Tab after a successful submission goes straight to the new study space.

Mena Ibeku: I decided to handle input validation in the service layer instead of the controller. An alternative would have been to validate the submitted study space information directly in the controller before passing it to the repository. However, this would mix HTTP request handling with business logic, making the controller more complex and reducing the reusability of the validation rules. By placing validation in the service layer, the controller can focus on handling requests and responses, while the service ensures that only valid study space information reaches the repository. This approach also makes it easier to modify validation rules as our application develops.

For Sprint 3, I decided to use Jest's unstable_mockModule to mock our repository when testing the service layer. An alternative would have been to run tests against our actual MongoDB database, but that would make the tests slower and dependent on a working database connection. Mocking the repository allows us to test our validation and business rules independently, making tests faster, more reliable, and easier to debug.

For Sprint 4, I decided to implement ownership-based authorization in the service layer to ensure that only the creator of a study-space listing or an admin can edit or delete it. An alternative would have been to handle authorization directly in the controllers, but that would duplicate logic across routes and make testing more difficult. Keeping authorization in the service layer allows us to enforce permissions consistently and test them independently using Jest with mocked repositories, making the code more secure, maintainable, and easier to debug.

**Alexander Genov:**
I kept the databases separate into spacesRepository.js, with listSpaces() and createSpace() providing the access to stored study spaces. This in turn keeps the storage code separate from request handling and validation so that database changes are much easier to maintain. Mongoose was the schema I used to define the fields and defaults, and I returned plain objects so that the service layer can use results without having to depend on Mongoose Documents. For sprint 3 I chose findByIdAndUpdate to update the individual study spaces, an alternative would be to retrieve the space with the findbyID and modify the mongoose document and call save() after. I rather decided to directly update in this case since it avoids a separate read and does the changes in one database operation. Updating a study space should only modify the specific record. Saving the entire list would unnecessarily read and write unrelated spaces and could overwrite another user's changes if the list is outdated. The implementation we decided on only selects the record's allowed fields and the integration tests verify that the ID and unchanged fields remain preserved.



**Alexander Genov — Sprint 4:** I chose `express-session` with `connect-mongo` instead of JWT access tokens for the purpose that the
sessions in MongoDB persist across server restarts and logout can invalidate a session by deleting it. JWTs can avoid a session lookup, but immediate logout needs extra tracking or waiting for tokens to expire. In this scenario, the database lookup allows for simpler session handling and sharing userID / role with the authorized code.

## Development Workflow

Update `main` before starting a new branch:

```sh
git switch main
git pull --ff-only origin main
git switch -c <branch-name>
```

If Git reports divergent branches, inspect the local commits and reconcile them before continuing. After changes, run the relevant verification commands and review the diff, then commit only the intended files:

```sh
git add <changed-files>
git commit -m "Describe your changes"
git push -u origin <branch-name>
```

Open a pull request using the repository's template and include the changes and verification results. The working agreement requires review and approval from the other two team members.
