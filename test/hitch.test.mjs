import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runDemo } from "../hitch.mjs";

const cli = fileURLToPath(new URL("../hitch.mjs", import.meta.url));
const samplePath = fileURLToPath(new URL("../samples/invented-reports.json", import.meta.url));
const blockersPath = fileURLToPath(new URL("../examples/blockers.json", import.meta.url));
const skillPath = fileURLToPath(new URL("../SKILL.md", import.meta.url));
const readmePath = fileURLToPath(new URL("../README.md", import.meta.url));
const fixtureScope = "invented-hitch-reports";

function run(args, cwd) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: "utf8",
  });
}

test("demo files invented reports, collapses a repeat, and links a pull request without merging", () => {
  const result = runDemo();
  assert.equal(result.liveModelScored, false);
  assert.equal(result.hostedFleet, false);
  assert.equal(result.merged, false);
  assert.equal(result.reports, 8);
  assert.equal(result.uniqueIssues, 7);
  assert.equal(result.duplicatesCollapsed, 1);
  assert.equal(result.workaroundRate, 88);
  assert.deepEqual(result.duplicateIds, ["hitch-5"]);
  assert.equal(result.linked.id, "hitch-1");
  assert.equal(result.linked.status, "linked");
  assert.match(result.triage, /Staging deploy dropped/);
  assert.match(result.triage, /Package mirror failed/);
  assert.match(result.triage, /Firewall blocked the registry/);
  assert.match(result.triage, /Sentry events missed the project slug/);
  assert.match(result.triage, /Checkout test flakes on timeout/);
  assert.match(result.triage, /Skill still names the old clone command/);
  assert.match(result.triage, /Grafana dashboard drifted from the repo/);
  assert.match(result.triage, /sightings 2/);
  assert.match(result.triage, /https:\/\/github.com\/example\/invented-factory\/pull\/4/);
  assert.match(result.triage, /not merged/);
  assert.match(result.triage, /Hitch does not merge/);
});

test("report requires the failure, the place, and the evidence", () => {
  const dir = mkdtempSync(join(tmpdir(), "hitch-test-"));
  try {
    const store = join(dir, "store.json");
    const missing = run(
      ["report", "--store", store, "--title", "Broken deploy", "--failed", "publish stopped"],
      dir,
    );
    assert.equal(missing.status, 2);
    assert.match(missing.stderr, /Missing where, evidence/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("report rejects bare value options without creating a store", () => {
  const dir = mkdtempSync(join(tmpdir(), "hitch-test-"));
  try {
    const store = join(dir, "store.json");
    const required = [
      ["--title", "Broken deploy"],
      ["--failed", "publish stopped"],
      ["--where", "staging deploy"],
      ["--evidence", "publish returned 503"],
      ["--store", store],
    ];
    for (const [option] of [...required, ["--workaround"], ["--agent"], ["--machine"], ["--priority"], ["--tags"]]) {
      const args = required.filter(([key]) => key !== option).flat();
      const result = run(["report", ...args, option], dir);
      assert.equal(result.status, 2, option);
      assert.match(result.stderr, new RegExp(`Missing value for ${option}`));
      assert.deepEqual(readdirSync(dir), [], option);
    }
    const result = run(["report", "--title", ...required.slice(1).flat()], dir);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /Missing value for --title/);
    assert.deepEqual(readdirSync(dir), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("link and read commands reject bare value options without changing the existing store", () => {
  const dir = mkdtempSync(join(tmpdir(), "hitch-test-"));
  try {
    const store = join(dir, "store.json");
    const report = run([
      "report", "--store", store, "--title", "Broken deploy", "--where", "staging",
      "--failed", "publish stopped", "--evidence", "publish returned 503",
    ], dir);
    assert.equal(report.status, 0);
    const before = readFileSync(store, "utf8");
    const pr = "https://github.com/example/invented-factory/pull/9";
    for (const [command, option] of [
      [["link", "--store", store, "--pr", pr], "--id"],
      [["link", "--store", store, "--id", "hitch-1"], "--pr"],
      [["link", "--id", "hitch-1", "--pr", pr], "--store"],
      [["list"], "--store"],
      [["triage"], "--store"],
    ]) {
      const result = run([...command, option], dir);
      assert.equal(result.status, 2, option);
      assert.match(result.stderr, new RegExp(`Missing value for ${option}`));
      assert.deepEqual(readdirSync(dir), ["store.json"]);
      assert.equal(readFileSync(store, "utf8"), before);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("repeat reports collapse and triage stays handoff-ready", () => {
  const dir = mkdtempSync(join(tmpdir(), "hitch-test-"));
  try {
    const store = join(dir, "store.json");
    const first = run(
      [
        "report",
        "--store",
        store,
        "--title",
        "Mirror down",
        "--failed",
        "install returned 503",
        "--where",
        "package mirror",
        "--evidence",
        "npm ERR 503",
        "--workaround",
        "retry",
        "--agent",
        "Codex",
        "--machine",
        "north-1",
        "--priority",
        "high",
        "--tags",
        "mirror",
      ],
      dir,
    );
    const second = run(
      [
        "report",
        "--store",
        store,
        "--title",
        "Mirror down",
        "--failed",
        "install returned 503",
        "--where",
        "package mirror",
        "--evidence",
        "npm ERR 503 again",
        "--agent",
        "Claude Code",
        "--machine",
        "north-2",
        "--priority",
        "high",
      ],
      dir,
    );
    assert.equal(first.status, 0);
    assert.equal(second.status, 0);
    assert.match(first.stdout, /Filed hitch-1/);
    assert.match(second.stdout, /Duplicate of hitch-1/);
    const saved = JSON.parse(readFileSync(store, "utf8"));
    assert.equal(saved.issues.length, 1);
    assert.equal(saved.issues[0].sightings.length, 2);
    const triage = run(["triage", "--store", store], dir);
    assert.equal(triage.status, 0);
    assert.match(triage.stdout, /unique issues: 1/);
    assert.match(triage.stdout, /duplicates collapsed: 1/);
    assert.match(triage.stdout, /Claude Code/);
    const linked = run(
      [
        "link",
        "--store",
        store,
        "--id",
        "hitch-1",
        "--pr",
        "https://github.com/example/invented-factory/pull/9",
      ],
      dir,
    );
    assert.equal(linked.status, 0);
    assert.match(linked.stdout, /Hitch does not merge/);
    const after = JSON.parse(readFileSync(store, "utf8"));
    assert.equal(after.issues[0].status, "linked");
    assert.equal(after.issues[0].pr, "https://github.com/example/invented-factory/pull/9");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("link refuses a URL that is not a pull request", () => {
  const dir = mkdtempSync(join(tmpdir(), "hitch-test-"));
  try {
    const store = join(dir, "store.json");
    run(
      [
        "report",
        "--store",
        store,
        "--title",
        "Flaky test",
        "--failed",
        "timeout",
        "--where",
        "test/a.mjs",
        "--evidence",
        "timed out",
      ],
      dir,
    );
    const bad = run(
      ["link", "--store", store, "--id", "hitch-1", "--pr", "https://example.com/fix"],
      dir,
    );
    assert.equal(bad.status, 2);
    assert.match(bad.stderr, /PR URL must be an https link/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function collapse(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function nonempty(value) {
  return typeof value === "string" && value.trim() !== "";
}

function stableId(report, index, explicitIds) {
  if (nonempty(report.id)) return String(report.id).trim();
  const base = `report-${index + 1}`;
  let id = base;
  for (let suffix = 2; explicitIds.has(id); suffix += 1) {
    id = `${base}-${suffix}`;
  }
  return id;
}

// Illustrative fixture oracle: generated ids are stable for the same selected batch, not across unrelated batches.
function projectResume(reports, imported = []) {
  const groups = new Map();
  const order = [];
  const seen = new Set(imported);
  const explicitIds = new Set(
    reports.filter((report) => nonempty(report.id)).map((report) => report.id.trim()),
  );
  reports.forEach((report, index) => {
    if (!nonempty(report.title) || !nonempty(report.where) || !nonempty(report.failed)) return;
    const scope = nonempty(report.scope) ? String(report.scope).trim() : fixtureScope;
    const id = stableId(report, index, explicitIds);
    if (seen.has(id)) return;
    seen.add(id);
    const key = [scope, collapse(report.title), collapse(report.where), collapse(report.failed)].join(
      "\0",
    );
    if (!groups.has(key)) {
      order.push(key);
      groups.set(key, {
        scope,
        title: String(report.title).trim(),
        where: String(report.where).trim(),
        failed: String(report.failed).trim(),
        sightings: [],
      });
    }
    const group = groups.get(key);
    if (!group.sightings.includes(id)) group.sightings.push(id);
  });
  return {
    groups: order.map((key) => groups.get(key)),
    imported: [...seen],
  };
}

function sampleReports() {
  return JSON.parse(readFileSync(samplePath, "utf8")).reports.map((report, index) => ({
    id: `report-${index + 1}`,
    scope: fixtureScope,
    title: report.title,
    where: report.where,
    failed: report.failed,
  }));
}

function assertNoSensitive(text) {
  assert.equal(/BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY/.test(text), false);
  assert.equal(/ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}/.test(text), false);
  assert.equal(/AKIA[0-9A-Z]{16}/.test(text), false);
  assert.equal(/\/(?:Users|home|tmp|var|opt)\//.test(text), false);
}

test("Resume projection of the eight invented reports yields seven groups", () => {
  const sample = JSON.parse(readFileSync(samplePath, "utf8"));
  const blockers = JSON.parse(readFileSync(blockersPath, "utf8"));
  assert.equal(sample.reports.length, 8);
  assert.equal(blockers.length, 8);
  assert.deepEqual(
    blockers,
    sample.reports.map((report, index) => ({
      id: `report-${index + 1}`,
      scope: fixtureScope,
      title: report.title,
      where: report.where,
      failed: report.failed,
    })),
  );
  for (const row of blockers) {
    assert.deepEqual(Object.keys(row).sort(), ["failed", "id", "scope", "title", "where"]);
  }
  const projected = projectResume(blockers);
  assert.equal(projected.groups.length, 7);
  const flake = projected.groups.find((group) => group.title === "Checkout test flakes on timeout");
  assert.equal(flake.sightings.length, 2);
  assert.deepEqual(flake.sightings, ["report-5", "report-6"]);
  const fromSample = projectResume(sampleReports());
  assert.deepEqual(
    fromSample.groups.map((group) => group.sightings),
    projected.groups.map((group) => group.sightings),
  );
  const serialized = JSON.stringify({ blockers, projected });
  assertNoSensitive(serialized);
  assert.equal(serialized.includes("chat"), false);
});

test("location and scope variations stay separate in the Resume projection", () => {
  const location = projectResume([
    {
      id: "report-1",
      scope: fixtureScope,
      title: "Checkout test flakes on timeout",
      where: "test/checkout.test.mjs",
      failed: "The checkout test failed once, then passed on retry.",
    },
    {
      id: "report-2",
      scope: fixtureScope,
      title: "  Checkout   test flakes on timeout ",
      where: "TEST/checkout.test.mjs",
      failed: "The checkout test failed once, then passed on retry.",
    },
    {
      id: "report-3",
      scope: fixtureScope,
      title: "Checkout test flakes on timeout",
      where: "test/other.test.mjs",
      failed: "The checkout test failed once, then passed on retry.",
    },
  ]);
  assert.equal(location.groups.length, 2);
  assert.deepEqual(location.groups[0].sightings, ["report-1", "report-2"]);
  assert.deepEqual(location.groups[1].sightings, ["report-3"]);

  const scoped = projectResume([
    {
      id: "report-1",
      scope: "invented-hitch-reports",
      title: "Checkout test flakes on timeout",
      where: "test/checkout.test.mjs",
      failed: "The checkout test failed once, then passed on retry.",
    },
    {
      id: "report-2",
      scope: "other-invented-fixture",
      title: "Checkout test flakes on timeout",
      where: "test/checkout.test.mjs",
      failed: "The checkout test failed once, then passed on retry.",
    },
  ]);
  assert.equal(scoped.groups.length, 2);
});

test("absent ids come from source order and a repeated import stays idempotent", () => {
  const reports = JSON.parse(readFileSync(samplePath, "utf8")).reports.map((report) => ({
    scope: fixtureScope,
    title: report.title,
    where: report.where,
    failed: report.failed,
  }));
  const first = projectResume(reports);
  assert.equal(first.groups.length, 7);
  assert.deepEqual(first.groups.find((group) => group.sightings.length === 2).sightings, [
    "report-5",
    "report-6",
  ]);
  const again = projectResume(reports, first.imported);
  assert.equal(again.groups.length, 0);
  const replay = projectResume(
    first.groups.flatMap((group) =>
      group.sightings.map((id) => ({
        id,
        scope: group.scope,
        title: group.title,
        where: group.where,
        failed: group.failed,
      })),
    ),
    first.imported,
  );
  assert.equal(replay.groups.length, 0);
  const recount = projectResume(sampleReports());
  const secondPass = projectResume(sampleReports(), recount.imported);
  assert.equal(recount.groups.length, 7);
  assert.equal(secondPass.groups.length, 0);
  assert.deepEqual(
    recount.groups.map((group) => group.sightings.length).sort(),
    [1, 1, 1, 1, 1, 1, 2],
  );
});

test("interrupted ID-less import recovers by original order or assigned ids", () => {
  const [first, second] = sampleReports().slice(0, 2).map(({ id, ...report }) => report);
  const partial = projectResume([first]);
  assert.deepEqual(partial.imported, ["report-1"]);

  // Model only the original batch's assigned ids, not a live Resume import.
  // Retrying a narrowed ID-less selection loses the original position.
  const narrowed = projectResume([second], partial.imported);
  assert.deepEqual(narrowed.groups, []);
  assert.deepEqual(narrowed.imported, ["report-1"]);

  const replay = projectResume([first, second], partial.imported);
  assert.deepEqual(replay.groups, [{ ...second, sightings: ["report-2"] }]);
  assert.deepEqual(replay.imported, ["report-1", "report-2"]);

  const explicit = projectResume([{ ...second, id: "report-2" }], partial.imported);
  assert.deepEqual(explicit, replay);
  assert.deepEqual(projectResume([first, second], replay.imported).groups, []);

  for (const copy of [readFileSync(readmePath, "utf8"), readFileSync(skillPath, "utf8")]) {
    assert.match(copy, /replay the original selection in its original order, or reuse the ids assigned before the interruption/);
    assert.match(copy, /Do not derive new positional ids from a subset or reordered selection/);
    assert.match(copy, /leave the affected count unconfirmed/);
  }
});

test("mixed fallback and explicit report identities preserve distinct sightings and replay", () => {
  const checkout = {
    scope: fixtureScope, title: "Timeout", where: "test/checkout.mjs", failed: "retry",
  };
  const payment = { ...checkout, id: "report-1", where: "test/payment.mjs" };
  for (const reports of [[checkout, payment], [payment, checkout]]) {
    const first = projectResume(reports);
    assert.equal(first.groups.length, 2);
    assert.deepEqual(first.groups.find((group) => group.where === payment.where).sightings, [
      "report-1",
    ]);
    const checkoutIds = first.groups.find((group) => group.where === checkout.where).sightings;
    assert.equal(checkoutIds.length, 1);
    assert.notEqual(checkoutIds[0], "report-1");
    assert.equal(new Set(first.imported).size, 2);
    assert.deepEqual(projectResume(reports, first.imported).groups, []);
  }

  const sameLocation = projectResume([checkout, { ...checkout, id: "report-1" }]);
  assert.equal(sameLocation.groups.length, 1);
  assert.equal(sameLocation.groups[0].sightings.length, 2);
  assert.equal(projectResume([payment, payment]).groups[0].sightings.length, 1);

  const reservedSuffix = projectResume([checkout, payment, { ...payment, id: "report-1-2" }]);
  assert.equal(reservedSuffix.groups.length, 2);
  assert.deepEqual(reservedSuffix.groups.find((group) => group.where === payment.where).sightings, [
    "report-1", "report-1-2",
  ]);
  assert.equal(new Set(reservedSuffix.imported).size, 3);
  assert.deepEqual(
    projectResume([checkout, payment, { ...payment, id: "report-1-2" }], reservedSuffix.imported)
      .groups,
    [],
  );
});

test("linked hitch-1 stays unmerged and the skill hands reports to Resume", () => {
  const result = runDemo();
  assert.equal(result.linked.id, "hitch-1");
  assert.equal(result.merged, false);
  assert.equal(result.linked.status, "linked");
  assert.match(result.triage, /not merged/);
  const skill = readFileSync(skillPath, "utf8");
  const readme = readFileSync(readmePath, "utf8");
  const example = readFileSync(blockersPath, "utf8");
  assert.match(skill, /^name: hitch$/m);
  assert.match(skill, /^disable-model-invocation: true$/m);
  assert.match(skill, /Resume/);
  assert.match(skill, /https:\/\/codebyben\.dev\/plugin/);
  assert.match(skill, /preserve the original report|keep the original report/i);
  assert.match(skill, /examples\/blockers\.json/);
  for (const copy of [skill, readme]) {
    assert.match(copy, /New installs use CodeByBen 2\.0\.0/);
    assert.match(copy, /Start a fresh session and check that one CodeByBen skill is enabled/);
    assert.match(copy, /If you see an older copy, save your edits before disabling it/);
    assert.doesNotMatch(copy, /marketplace commands still install v1|do not claim v2 is already live|does not claim v2 is already live/i);
  }
  assert.equal(/git clone/.test(skill), false);
  assert.equal(/npx /.test(skill), false);
  assert.equal(/npm /.test(skill), false);
  assert.match(readme, /## Reproduce the example/);
  assert.match(readme, /## Existing integrations/);
  assert.match(readme, /https:\/\/codebyben\.dev\/plugin/);
  assert.match(readme, /https:\/\/codebyben\.dev\/hitch/);
  assert.match(readme, /https:\/\/codebyben\.dev\/docs\/hitch/);
  assert.match(readme, /https:\/\/codebyben\.dev\/agents\/hitch/);
  assert.match(readme, /repeat count: 2/);
  assert.match(readme, /next question:/);
  assert.equal(/npx /.test(readme), false);
  assert.equal(/npm /.test(readme), false);
  assertNoSensitive(skill);
  assertNoSensitive(readme);
  assertNoSensitive(example);
});

test("an existing stored user report stays on the historical tracker", () => {
  const dir = mkdtempSync(join(tmpdir(), "hitch-store-"));
  try {
    const store = join(dir, "store.json");
    const filed = run(
      [
        "report",
        "--store",
        store,
        "--title",
        "Mirror down",
        "--failed",
        "install returned 503",
        "--where",
        "package mirror",
        "--evidence",
        "npm ERR 503",
      ],
      dir,
    );
    assert.equal(filed.status, 0);
    const saved = JSON.parse(readFileSync(store, "utf8"));
    assert.equal(saved.issues.length, 1);
    assert.equal(saved.issues[0].id, "hitch-1");
    assert.equal(saved.issues[0].sightings.length, 1);
    assert.equal(saved.issues[0].status, "open");
    assert.equal(saved.issues[0].pr, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});


test("delimiter-bearing title and location are distinct issues, including in an old store", () => {
  const dir = mkdtempSync(join(tmpdir(), "hitch-tuple-"));
  try {
    const store = join(dir, "store.json");
    const report = (title, where, failed, evidence) => run([
      "report", "--store", store, "--title", title, "--where", where,
      "--failed", failed, "--evidence", evidence,
    ], dir);
    assert.match(report("parse|normalize", "cli", "invalid input", "invented A").stdout, /Filed hitch-1/);
    // Reproduce the persisted shape created by older releases; no migration is needed.
    const old = JSON.parse(readFileSync(store, "utf8"));
    old.issues[0].fingerprint = "parse|normalize|cli|invalid input";
    writeFileSync(store, JSON.stringify(old));

    const other = report("parse", "normalize|cli", "invalid input", "invented B");
    assert.equal(other.status, 0);
    assert.match(other.stdout, /Filed hitch-2/);
    const distinct = JSON.parse(readFileSync(store, "utf8"));
    assert.deepEqual(distinct.issues[0], old.issues[0]);
    // Retain the historic persisted shape for rollback compatibility. The
    // equal strings are no longer used as evidence that the reports match.
    assert.equal(distinct.issues[0].fingerprint, distinct.issues[1].fingerprint);
    assert.equal(distinct.issues.length, 2);
    assert.equal(distinct.nextId, 3);

    // Matching normalization is unchanged, and the previous issue's identity is preserved.
    const repeated = report(" PARSE|NORMALIZE ", "CLI", "INVALID  INPUT", "invented A again");
    assert.equal(repeated.status, 0);
    assert.match(repeated.stdout, /Duplicate of hitch-1/);
    const repeatedOther = report("PARSE", "NORMALIZE|CLI", "invalid  input", "invented B again");
    assert.equal(repeatedOther.status, 0);
    assert.match(repeatedOther.stdout, /Duplicate of hitch-2/);
    const after = JSON.parse(readFileSync(store, "utf8"));
    assert.equal(after.nextId, 3);
    assert.deepEqual(after.issues.map(issue => issue.sightings.length), [2, 2]);
    assert.equal(after.issues[0].fingerprint, old.issues[0].fingerprint);
    assert.equal(after.issues[0].evidence, old.issues[0].evidence);
    assert.match(run(["triage", "--store", store], dir).stdout, /unique issues: 2/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a stale or corrupt issue ID allocator never opens an ambiguous store", () => {
  const dir = mkdtempSync(join(tmpdir(), "hitch-id-"));
  try {
    const store = join(dir, "store.json");
    const report = (title) => run(["report", "--store", store, "--title", title,
      "--where", "invented checkout", "--failed", "timeout", "--evidence", "example timeout"], dir);
    assert.equal(report("First").status, 0);
    const valid = JSON.parse(readFileSync(store, "utf8"));
    const mutations = [
      { ...valid, nextId: 1 },
      { ...valid, nextId: "2" },
      { ...valid, nextId: undefined },
      { ...valid, nextId: 3, issues: [valid.issues[0], { ...valid.issues[0], title: "Another" }] },
      { ...valid, nextId: 3, issues: [{ ...valid.issues[0], id: "hitch-x" }] },
    ];
    for (const corrupt of mutations) {
      const bytes = JSON.stringify(corrupt, null, 2) + "\n";
      writeFileSync(store, bytes);
      for (const [command, result] of [
        ["report", () => report("Second")],
        ["link", () => run(["link", "--store", store, "--id", "hitch-1", "--pr", "https://github.com/example/invented/pull/42"], dir)],
        ["list", () => run(["list", "--store", store], dir)],
        ["triage", () => run(["triage", "--store", store], dir)],
      ]) {
        const response = result();
        assert.equal(response.status, 2, command);
        assert.match(response.stderr, /Invalid Hitch store.*issue ID|Invalid Hitch store.*nextId/);
        assert.equal(readFileSync(store, "utf8"), bytes, command);
      }
    }
    const exhausted = JSON.stringify({ ...valid, nextId: Number.MAX_SAFE_INTEGER }) + "\n";
    writeFileSync(store, exhausted);
    assert.equal(run(["list", "--store", store], dir).status, 0);
    const exhaustedReport = report("Second");
    assert.equal(exhaustedReport.status, 2);
    assert.match(exhaustedReport.stderr, /issue ID space exhausted/);
    assert.equal(readFileSync(store, "utf8"), exhausted);
    writeFileSync(store, JSON.stringify({ ...valid, nextId: 8 }) + "\n");
    assert.match(report("Second").stdout, /Filed hitch-8/);
    const after = JSON.parse(readFileSync(store, "utf8"));
    assert.deepEqual(after.issues.map((issue) => issue.id), ["hitch-1", "hitch-8"]);
    assert.equal(after.nextId, 9);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("ambiguous legacy normalized identity refuses a new sighting without changing any record", () => {
  const dir = mkdtempSync(join(tmpdir(), "hitch-legacy-ambiguity-"));
  try {
    const store = join(dir, "store.json");
    const report = (title, where, failed, evidence) => run([
      "report", "--store", store, "--title", title, "--where", where,
      "--failed", failed, "--evidence", evidence, "--priority", "high", "--tags", "new",
    ], dir);
    assert.equal(report("Network failure", "Synthetic checkout", "Timed out", "invented one").status, 0);
    assert.equal(report("Other failure", "Synthetic checkout", "Disk full", "invented other").status, 0);
    const valid = JSON.parse(readFileSync(store, "utf8"));
    const duplicate = {...structuredClone(valid.issues[0]), id:"hitch-3", title:" NETWORK  FAILURE ",
      where:"SYNTHETIC CHECKOUT", failed:"TIMED  OUT", evidence:"invented legacy",
      sightings:[{agent:"invented historical agent", machine:"local", workaround:"", evidence:"invented legacy"}]};
    const ambiguous = {...valid, nextId:4, issues:[valid.issues[0], valid.issues[1], duplicate]};
    for (const issues of [ambiguous.issues, [...ambiguous.issues].reverse()]) {
      const fixture = {...ambiguous, issues};
      const bytes = JSON.stringify(fixture, null, 2)+"\n";
      writeFileSync(store, bytes);
      assert.equal(run(["list", "--store", store],dir).status, 0);
      assert.equal(run(["triage", "--store", store],dir).status, 0);
      const rejected = report("network failure", "synthetic checkout", "timed out", "invented new");
      assert.equal(rejected.status, 2, rejected.stdout);
      assert.equal(rejected.stdout, "");
      assert.match(rejected.stderr, /ambiguous.*identity.*do not.*write/i);
      assert.equal(readFileSync(store, "utf8"), bytes);
    }
    const before = JSON.parse(readFileSync(store,"utf8"));
    const unaffected = report("Other failure", "Synthetic checkout", "Disk full", "invented new other");
    assert.equal(unaffected.status,0);
    assert.match(unaffected.stdout,/Duplicate of hitch-2/);
    const after = JSON.parse(readFileSync(store,"utf8"));
    assert.deepEqual(after.issues.filter(issue=>issue.id!=="hitch-2"),before.issues.filter(issue=>issue.id!=="hitch-2"));
    assert.equal(after.nextId, before.nextId);
    assert.equal(after.issues.find(issue=>issue.id==="hitch-2").sightings.length,2);
    assert.equal(run(["link","--store",store,"--id","hitch-3","--pr","https://example.invalid/pull/42"],dir).status,0);
    const linked=JSON.parse(readFileSync(store,"utf8"));
    assert.deepEqual(linked.issues.filter(issue=>issue.id!=="hitch-3"),after.issues.filter(issue=>issue.id!=="hitch-3"));
    assert.equal(linked.issues.find(issue=>issue.id==="hitch-3").pr,"https://example.invalid/pull/42");
    const fresh=report("New failure","Synthetic checkout","Unrelated condition","invented fresh");
    assert.equal(fresh.status,0);assert.match(fresh.stdout,/Filed hitch-4/);
    const repeated=report(" NEW  FAILURE ","SYNTHETIC CHECKOUT","UNRELATED CONDITION","invented repeat");
    assert.equal(repeated.status,0);assert.match(repeated.stdout,/Duplicate of hitch-4/);
    const final=JSON.parse(readFileSync(store,"utf8"));
    assert.deepEqual(final.issues.filter(issue=>issue.id!=="hitch-4"),linked.issues);
    assert.equal(final.nextId,5);
    assert.equal(final.issues.find(issue=>issue.id==="hitch-4").sightings.length,2);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
