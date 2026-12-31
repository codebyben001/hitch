# Hitch

The active product is one skill from `codebyben001/codebyben.dev`. For a new task, hand selected blocker reports to Resume on the verified site install page: https://codebyben.dev/plugin.

This repository keeps the standalone `SKILL.md` name and file for upgrades. Hosts that honor it should leave `disable-model-invocation: true`. New installs use CodeByBen 2.0.0. Start a fresh session and check that one CodeByBen skill is enabled. If you see an older copy, save your edits before disabling it.

## New task

Select the reports. Pass them to Resume as `[{id,scope,title,where,failed}]`. Use a stable id from source order when an id is absent. Scope identifies the work. Store no chat, absolute paths, or secrets.

If Resume is unavailable, preserve the original report and install the site skill from https://codebyben.dev/plugin.

Resume groups on the same scope by trimmed lower-case title, location, and failed step, with internal whitespace collapsed. Distinct report ids are sightings. Importing the same sighting again does not add a count.

If an import is interrupted, replay the original selection in its original order, or reuse the ids assigned before the interruption when retrying individual reports. Do not derive new positional ids from a subset or reordered selection. If the original identities cannot be recovered, leave the affected count unconfirmed.

The synthetic list in `examples/blockers.json` is invented:

```json
[
  {
    "id": "report-5",
    "scope": "invented-hitch-reports",
    "title": "Checkout test flakes on timeout",
    "where": "test/checkout.test.mjs",
    "failed": "The checkout test failed once, then passed on retry."
  },
  {
    "id": "report-6",
    "scope": "invented-hitch-reports",
    "title": "Checkout test flakes on timeout",
    "where": "test/checkout.test.mjs",
    "failed": "The checkout test failed once, then passed on retry."
  }
]
```

A private draft for that repeated flake:

- symptom: The checkout test failed once, then passed on retry.
- impact: The invented checkout path stays unreliable until a person reviews the flake.
- repeat count: 2
- evidence: report-5 and report-6
- next question: Should this invented checkout flake stay open?
- pull request: `https://github.com/example/invented-factory/pull/4` is text only for linked `hitch-1`. Hitch does not merge it.

The skill never starts this repository, uploads the person’s work here, or requires its checkout. Skills deliver instructions and bundled static resources. They do not install a CLI, provision a Worker, or run a checkout.

## Reproduce the example

These commands reproduce the historical sample. They are a deliberate local reference, not the path for a new task.

```bash
git clone https://github.com/codebyben001/hitch.git
cd hitch
node hitch.mjs demo
```

Expected: exit 0. Eight invented reports become seven issues. The checkout flake is reported twice and collapses to one item. The triage list groups the issues by priority. One item is linked to `https://github.com/example/invented-factory/pull/4`. Hitch does not merge that pull request.

```bash
node --test test/hitch.test.mjs
```

## Existing integrations

The Node tracker stays available for an existing local store. Pass `--store` to choose a file. Do not change reports already stored for a person.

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

```bash
node hitch.mjs triage
node hitch.mjs link --id hitch-1 --pr https://github.com/example/invented-factory/pull/4
```

The default store is `hitch-store.json` in the current directory.

## Limits

Hitch does not open, merge, or deploy a pull request. A person decides. Do not put secrets in a report. The historical tracker refuses a report that looks like a private key or token. Do not scan a system you were not asked to test.

Published samples are invented and scripted. No live model was scored. The invented migration stays BLOCK because its checkpoint is stale. A person decides production. Passing checks grant no release authority.

Source: https://github.com/codebyben001/hitch
Install: https://codebyben.dev/plugin
Walkthrough: https://codebyben.dev/hitch
Board: https://codebyben.dev/docs/hitch
Agent page: https://codebyben.dev/agents/hitch
