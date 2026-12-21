---
name: hitch
description: File the hitch an agent hit while working, then hand a triage list to a person.
---

# Hitch

File the hitch an agent hit.

This skill is included in the default site skills install. Running Hitch stays optional. This standalone path stays available. Review local skill customizations before switching origins.

## When

An agent hit a problem while working, or a coordinator needs a triage list of those reports.

## Run

```
git clone https://github.com/codebyben001/hitch.git
cd hitch
node hitch.mjs demo
node --test test/*.test.mjs
```

## Expect

- eight invented reports become seven issues
- the checkout flake collapses to one item with two sightings
- the triage list names what failed, where, the workaround, and the evidence
- hitch-1 is linked to a pull request and is not merged

## Stop

- Do not merge or deploy.
- Do not put secrets in a report.
- Do not scan a system you were not asked to test.
- Do not start a hosted fleet service.
- No live model was scored.

Source: https://github.com/codebyben001/hitch
Board: https://codebyben.dev/docs/hitch
Walkthrough: https://codebyben.dev/hitch
