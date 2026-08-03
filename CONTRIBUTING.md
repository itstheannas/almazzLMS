# Contributing

Almazz LMS is a proprietary Noetivum product. Access to this repository does
not grant a licence to the software — see [`LICENSE`](LICENSE). These notes are
for people Noetivum has authorised to work on it.

## Getting set up

Follow the quick start in the [README](README.md). You need a Supabase project
of your own; never point a development machine at the production one.

```bash
npm install
cp .env.example .env.local
npm run seed
npm run dev
```

Node is pinned in [`.nvmrc`](.nvmrc). CI reads the same file, so the version
cannot drift between a laptop and the runner.

**Next 16 is not the Next.js you remember.** Route handlers, the proxy and
middleware conventions, caching defaults and several APIs changed. Before
reaching for a pattern from an older project, check the guides shipped inside
the installed package at `node_modules/next/dist/docs/`, and take deprecation
warnings seriously — one of them is why the session guard is named
`middleware.ts` (see [`docs/architecture.md`](docs/architecture.md)).

## Before you open a pull request

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

CI runs all four. A red pipeline is not a formality — the build failing on a
missing dictionary key is the compiler catching an Uzbek page that would have
shipped an English string.

## House rules

**No inline comments.** The codebase carries none, on purpose. If a line needs
explaining, the name is wrong; if a decision needs explaining, it belongs in
`docs/`. The only comments in the tree are in configuration files, where there
is nowhere else to put them.

**Every input crosses a Zod boundary.** Server actions parse before they touch
Postgres. Never trust a form field, a URL parameter, or anything a client sends.

**The database is the last line of defence.** A permission check in the
interface is convenience. The check that matters is the Row Level Security
policy, because it holds even when the interface is wrong. Add both.

**Strings go in all three dictionaries.** `src/lib/i18n/dictionaries/` holds
`uz`, `en` and `ru`. `en` defines the shape; the other two are declared
`satisfies Dict`, so a missing key is a compile error rather than an English
word in an Uzbek sentence. Uzbek is the default language — write it first.

**Migrations are append-only.** Add the next number in
`supabase/migrations/`. Never edit a migration that has shipped: production has
already run it, and the file is the only record of what it did. If a change is
destructive, say so in the pull request.

**Secrets never enter the repository.** `.env.local` is ignored;
`.env.example` carries names and shapes only. `SUPABASE_SERVICE_ROLE_KEY`
bypasses Row Level Security entirely — it belongs on the server and in the seed
script, never in anything prefixed `NEXT_PUBLIC_`.

## Branches and commits

Work on a branch named for the thing it delivers — `speaking-reminders`, not
`fix-2`. Merge into `main` with a merge commit, so the branch stays legible in
the history.

Commit messages are prose, not labels. The subject line says what changed in the
imperative mood, under about 72 characters, with no trailing full stop. The body
explains **why** — what was wrong, what was traded away, what you deliberately
left out. Assume the reader is you in a year, with no memory of this week.

```
Lock speaking seats when a slot fills

Two students clicking Book at the same moment could both be given the last
seat, because occupancy was counted in the action and written back without a
lock. Counting and inserting now happen inside book_speaking_slot, so the
database decides who was first.
```

Do not attribute commits to anyone who did not write them, and do not add
co-author trailers for tooling.

## Pull requests

The [template](.github/pull_request_template.md) asks the questions that matter
here: did a migration land, did a Row Level Security policy move, and did new
strings reach all three dictionaries. Fill it in — especially the RLS section,
which is where a mistake becomes a data leak rather than a bug.

## Security

Never open a public issue for a vulnerability. See [`SECURITY.md`](SECURITY.md).
