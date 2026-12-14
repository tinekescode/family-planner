# Home

Our family app for the phones (Android) and the kitchen iPad: meal planning first,
then groceries, todos and family planning.

- **Backend:** Java 25 + Quarkus (REST, Hibernate/Panache, Flyway, WebSockets for live updates)
- **Frontend:** React + TypeScript + Vite in `src/main/webui`, served by Quarkus through Quinoa
- **Database:** PostgreSQL on the home server; an embedded H2 file database (`./data`) during development

## Run it while developing

```bash
./mvnw quarkus:dev
```

Open <http://localhost:8080>. Quarkus starts the Vite dev server itself, so Java and React changes
both reload on save. Phones and the iPad on the home Wi-Fi can open `http://<this-pc's-ip>:8080`.

Run the backend tests:

```bash
./mvnw test
```

## What's there

- **Meal plan** — a week view (Monday–Sunday) with lunch and dinner. Tap **+** to add a dish;
  dishes you've had before appear as one-tap suggestions. Tap a meal to change, move or remove it.
- **Dishes** — every dish you've planned, with ingredients (for the grocery list, later) and notes.
- **Live updates** — a change on one screen shows up on the others right away (the dot at the top
  right is green when connected).

## API

| Method | Path | |
| --- | --- | --- |
| GET | `/api/meal-plan?from=yyyy-mm-dd&to=yyyy-mm-dd` | entries in a date range (max 62 days) |
| POST / PUT / DELETE | `/api/meal-plan`, `/api/meal-plan/{id}` | `{date, slot: LUNCH\|DINNER, dishId or dishName, note}` |
| GET / POST / PUT / DELETE | `/api/dishes`, `/api/dishes/{id}` | `{name, ingredients: [..], notes}` |
| WebSocket | `/ws/updates` | sends `{"changed": ["meal-plan", "dishes"]}` after each change |

## Notes for this machine

Java on this Windows PC can't create its internal Unix socket under the user profile
("Unable to establish loopback connection"), so `pom.xml` points `jdk.net.unixdomain.tmpdir`
at the project's `.mvn` folder for tests and dev mode.

## Still to do before it runs on the home server

- Install Linux on the old laptop, plus Docker and PostgreSQL.
- Make it reachable outside the house for the two of us only: Tailscale, with HTTPS from Tailscale.
- Add logins (one account each) on top of that.
- Back up the database every night.
