---
name: hitch
description: Legacy pointer for selected blocker reports. Direct them to Resume. Do not invoke for a new task.
disable-model-invocation: true
---

# Hitch

Hand selected reports to Resume as a private draft. Do not file, post, or merge.

The standalone name and file stay for upgrades. Hosts that honor `disable-model-invocation` keep this skill from starting on its own.

## When

A person selected blocker reports and needs a private draft, not a new Hitch run.

## Run

1. Take only the selected reports. Do not collect a chat, scan a machine, or read a hosted store.
2. Pass those reports to Resume in the installed CodeByBen skill. Ask Resume with selected notes in this shape: `[{id,scope,title,where,failed}]`. Use a stable id from source order when an id is absent. Scope identifies the work. Store no chat, absolute paths, or secrets.
3. If Resume is unavailable, preserve the original report and obtain the site skill from https://codebyben.dev/plugin. New installs use CodeByBen 2.0.0. Start a fresh session and check that one CodeByBen skill is enabled. If you see an older copy, save your edits before disabling it.
4. Ask Resume for a private draft with symptom, impact, repeat count, evidence, and the next question. A pull request reference is text only.

Resume groups on the same scope by trimmed lower-case title, location, and failed step, with internal whitespace collapsed. Distinct report ids are sightings. Importing the same sighting again does not add a count.

If an import is interrupted, replay the original selection in its original order, or reuse the ids assigned before the interruption when retrying individual reports. Do not derive new positional ids from a subset or reordered selection. If the original identities cannot be recovered, leave the affected count unconfirmed.

The static synthetic list is `examples/blockers.json`. It is invented and scripted.

This skill never starts this repository, uploads the person’s work here, or requires its checkout. Skills deliver instructions and bundled static resources. They do not install a CLI, provision a Worker, or run a checkout.

## Expect

- eight invented reports become seven groups
- the checkout flake stays two observations
- location and scope variations stay separate
- repeated import does not inflate counts
- linked `hitch-1` is never merged
- the draft stays private and unfiled

## Stop

- Do not file, post, merge, deploy, or publish.
- Do not put secrets, chat, or absolute paths in a report.
- Do not scan a system you were not asked to test.
- Do not start a hosted collection.
- No live model was scored.
- The invented migration stays BLOCK because its checkpoint is stale.
- A person decides production. Passing checks grant no release authority.

Source: https://github.com/codebyben001/hitch
Install: https://codebyben.dev/plugin
Board: https://codebyben.dev/docs/hitch
Walkthrough: https://codebyben.dev/hitch
Agent page: https://codebyben.dev/agents/hitch
