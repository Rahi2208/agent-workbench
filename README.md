# Agent Workbench

jadi gua pengen bikin app/open source project buat bikin platform pipeline antar ai agents buat kerja bareng, gua pengen bikinnya dashboard gitu kayak di cli. terus nanti agents, pilot, dan user bakal ngobrol disana. setiap hal bakal di chat gitu sama ai nya, kayak group whatsapp aja. nanti ada beberapa role with different model, setiap agent nya ngechat nanti muncul prodile role dia+logo ai di samping nya dan tulisan "model_role" misal "coder_opus5.5" gitu. di pojok atas ada garis 3 terus ada bagian worklog dan artiffacts. 

tuh biar jelas. coba bikin demo nya. tp mulai di dashboard nya aja yang main tools nya

This project was built with [Lovable](https://lovable.dev).

## Hustl design reference

Use `Hustl_V6_Design_Source.zip` as the visual reference for Hustl demos and the production UI. The original HTML, CSS, JavaScript, and artwork are served at `/design/` in the packaged runner. Use `/` for the React workspace backed by the runner's REST and SSE APIs.

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/cc5bec77-bb04-4784-acde-2b5e9e3ad10d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Project setup demo

Open **Workspace → Setup demo** to try project and Dev Team selection. **Hustl Pilot**
starts with a ready workspace. **Queue Demo** starts with an unavailable repository and
offers a simulated repair. The Hustl AI team requires a simulated connection before
Start. The local fixture team can start as soon as its workspace is ready.

### Local runner progress

Start the Hustl Go runner on `127.0.0.1:7331`. Then enable the local workspace panel in this dev server.

```sh
VITE_HUSTL_LOCAL_PROGRESS=1 npm run dev -- --host 127.0.0.1
```

Open **Workspace menu → Local progress**. Enter the absolute path to a Git checkout and select **Open repository**. Hustl saves the checkout locally, verifies that HEAD resolves to a commit, and opens the project for live progress. Use **Check again** after fixing a workspace issue.

Configure the local Go runner with `HUSTL_ACCOUNT_URL` and `HUSTL_ACCOUNT_TOKEN`. Select **Check Hustl AI**, then **Start** once the account and workspace are ready. The runner opens **Initial Plan** in the dashboard via SSE. The HTTPS account fixture carries a fixture label.

Set **Architecture** before **Fiksasi ide**, then open each remaining decision and save it with **/fix**. The dashboard tracks the three required decisions and shows when all five are fixed. Reopening a project restores saved decisions from SQLite.

With `HUSTL_PLANNER_URL` configured on the runner, Start opens an Architecture question in **LeBron · Planner**. Use **Retry LeBron** after fixing an account or service issue. The local HTTPS fixture serves this question at `/v1/plan`.

Use **Add planned unit** to set acceptance criteria, mark whether the unit needs Nama or Design, and select any prerequisite units. The runner queues the first Coder job when those conditions are met and shows what each waiting unit needs.

**Project notifications** link to pending decisions, recoverable sessions, and workspace or account checks that need attention. Select **Enable desktop notifications** to receive new alerts while the local project panel is open. Handoffs and checkpoints appear in **Progress chat**.

Open **Work History** on a unit to review its candidates, including earlier revisions. Expand a candidate to see its commit, spec, decisions, and Work Log. Available test logs and documents can be opened or downloaded from **Artifacts** on that candidate.

For a unit marked **Done**, enter the push branch and merge target branch. Select **Preview push** to inspect the remote, branch, commit, and spec version. **Approve and push** publishes the previewed commit. **Check merge** records Git evidence when the target branch contains that commit. Earlier push and merge receipts appear under **Git** in Work History.

To reproduce the progress demo with an empty database, start the runner with a
temporary database path, then run the following against that same database after
`GET /healthz` returns 204.

```sh
sqlite3 /path/to/temporary-hustl.db <<'SQL'
INSERT INTO projects VALUES ('pilot one', '/demo/live-one'), ('pilot two', '/demo/live-two');
INSERT INTO specs VALUES ('pilot one', 1, 'Local progress demo');
INSERT INTO units (id, project_id, spec_version) VALUES ('U07-DEMO', 'pilot one', 1);
SQL
```

With **pilot one** selected, update its unit to see a live snapshot.

```sh
sqlite3 /path/to/temporary-hustl.db "UPDATE units SET status = 'checking' WHERE id = 'U07-DEMO';"
```

## License

The Hustl dashboard is licensed under the [Apache License 2.0](LICENSE). See also [NOTICE](NOTICE).
