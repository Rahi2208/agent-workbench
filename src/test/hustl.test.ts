import { describe, expect, it } from "vitest";
import {
  advance,
  approvePlan,
  canCommit,
  canStart,
  commit,
  createProject,
  lockDecision,
  parseStore,
  push,
  retry,
  type Project,
} from "@/lib/hustl";
function ready(): Project {
  let p = createProject("test", "Test");
  p = { ...p, ready: true, runner: "connected" };
  for (const d of p.decisions.filter((d) => d.required)) p = lockDecision(p, d.id);
  return p;
}
describe("Hustl demo rules", () => {
  it("requires the three core fixed decisions and runner permissions before approval", () => {
    const p = ready();
    expect(canStart(p)).toBe(true);
    expect(canStart({ ...p, runner: "offline" })).toBe(false);
    expect(canStart({ ...p, permissions: { ...p.permissions, tests: false } })).toBe(false);
    expect(
      canStart({
        ...p,
        decisions: p.decisions.map((d) => (d.id === "idea" ? { ...d, locked: false } : d)),
      }),
    ).toBe(false);
  });
  it("allows deferring name and design, but requires them before commit", () => {
    let p = approvePlan(ready());
    while (p.phase !== "done") p = advance(p);
    expect(canCommit(p)).toBe(false);
    p = lockDecision(lockDecision(p, "name"), "design");
    expect(canCommit(p)).toBe(true);
  });
  it("does not lock an empty decision or start without explicit approval", () => {
    const p = createProject("test", "Test");
    expect(
      lockDecision({ ...p, decisions: p.decisions.map((d) => ({ ...d, value: "" })) }, "idea")
        .decisions[0]?.locked,
    ).toBe(false);
    expect(advance(ready())).toEqual(ready());
  });
  it("automatically hands off through the enabled designer, coder, tester and reviewer", () => {
    let p = approvePlan(ready());
    expect(p.phase).toBe("designer");
    p = advance(p);
    expect(p.phase).toBe("coder");
    p = advance(p);
    expect(p.phase).toBe("tester");
    p = advance(p);
    expect(p.phase).toBe("reviewer");
    p = advance(p);
    expect(p.phase).toBe("done");
    expect(p.artifacts.map((a) => a.name)).toContain("review-evidence.md");
  });
  it("preserves checkpoints while paused or disconnected", () => {
    const p = approvePlan(ready());
    expect(advance({ ...p, paused: true }).checkpoint).toBe(p.checkpoint);
    expect(advance({ ...p, runner: "offline" }).phase).toBe(p.phase);
  });
  it("fails once and retries one revision from the checkpoint", () => {
    let p = approvePlan({ ...ready(), simulateFailure: true });
    while (p.phase !== "blocked") p = advance(p);
    expect(p.attempt).toBe(1);
    p = retry(p);
    expect(p.phase).toBe("coder");
    expect(p.attempt).toBe(2);
    while (p.phase !== "done") p = advance(p);
    expect(p.phase).toBe("done");
  });
  it("requires explicit commit and push approvals and connection", () => {
    let p = ready();
    p = {
      ...p,
      phase: "done",
      decisions: p.decisions.map((d) => ({ ...d, locked: true })),
      permissions: { ...p.permissions, push: true },
    };
    expect(commit(p, false).committed).toBe(false);
    p = commit(p, true);
    expect(p.committed).toBe(true);
    expect(push(p, true, false).pushed).toBe(false);
    expect(push(p, false, true).pushed).toBe(false);
    expect(push({ ...p, permissions: { ...p.permissions, push: false } }, true, true).pushed).toBe(
      false,
    );
    expect(push(p, true, true).pushed).toBe(true);
  });
  it("safely falls back when browser data is corrupt", () => {
    expect(parseStore("broken").projects[0]?.name).toBe("System Atlas");
    expect(parseStore('{"version":1}').signedIn).toBe(false);
  });
});
