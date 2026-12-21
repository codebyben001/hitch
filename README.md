# Hitch

## Beside the factory

Hitch is an optional add-on. The skill is included in the site skills install. Running Hitch stays optional, and it is not one of the eleven-tool checkouts. The [release path](https://codebyben.dev/path) still ends at the human gate. Install the skills with `npx skills@latest add codebyben001/codebyben.dev`. This standalone `SKILL.md` stays available. Review local skill customizations before switching origins.

This tool has one job: file the hitch an agent hit. An agent reports what failed, where, a workaround if there is one, and evidence. Hitch collapses repeats, prints a triage list a person or coordinator can hand to fixers, and can point a fixed item at a pull request URL. It does not merge.

This is not a hosted fleet service. It does not scan machines. The published sample is invented and scripted. No live model was scored.

## One command

```bash
git clone https://github.com/codebyben001/hitch.git
cd hitch
node hitch.mjs demo
```

Expected: exit 0. Eight invented reports become seven issues. The checkout flake is reported twice and collapses to one item. The triage list groups the issues by priority. One item is linked to `https://github.com/example/invented-factory/pull/4`. Hitch does not merge that pull request.

```bash
node --test test/*.test.mjs
```

## File a report

```bash
node hitch.mjs report \
  --title "Staging deploy dropped" \
  --failed "The staging deploy exited before the worker published." \
  --where "staging-west deploy" \
  --evidence "wrangler deploy ended with timeout waiting for the publish step" \
  --workaround "Retry the staging deploy once." \
  --agent "Codex" \
  --machine "north-1" \
  --priority high \
  --tags deploy
```

A later report with the same title, place, and failure is stored as another sighting of the same issue.

## Triage and link

```bash
node hitch.mjs triage
node hitch.mjs link --id hitch-1 --pr https://github.com/example/invented-factory/pull/4
```

The default store is `hitch-store.json` in the current directory. Pass `--store` to choose another file.

## Limits

Hitch does not open, merge, or deploy a pull request. A person decides. Do not put secrets in a report. Hitch refuses a report that looks like a private key or token. Do not scan a system you were not asked to test.
