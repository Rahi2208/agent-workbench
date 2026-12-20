import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  FolderOpen,
  Monitor,
  Plug,
  Terminal,
  Plus,
} from "lucide-react";
import { Shell, Gate, Steps, PageTitle, Avatar, Toggle, Choice } from "@/components/hustl/common";
import { useDemo } from "@/components/hustl/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
export const Route = createFileRoute("/setup/$projectId")({
  validateSearch: z.object({ step: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Team & runner setup — Hustl" },
      {
        name: "description",
        content: "Configure demo agent models, tools and a simulated local runner.",
      },
      { property: "og:title", content: "Team & runner setup — Hustl" },
      { property: "og:description", content: "Local demo configuration without real services." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Setup,
});
function Setup() {
  const { projectId } = Route.useParams();
  const { step } = Route.useSearch();
  const { store, editProject } = useDemo();
  const p = store.projects.find((p) => p.id === projectId);
  const [tool, setTool] = useState("");
  if (!p)
    return (
      <Shell>
        <h1>Project not found in this browser</h1>
        <Link to="/projects">Back to projects</Link>
      </Shell>
    );
  const runnerStep = step === "runner";
  const validTeam = p.agents
    .filter((a) => a.id !== "designer" || a.enabled)
    .every((a) => a.model.trim());
  const patch = (changes: Partial<typeof p>) => editProject(p.id, (v) => ({ ...v, ...changes }));
  return (
    <Shell>
      <Gate>
        <Steps current={runnerStep ? 3 : 2} />
        <PageTitle
          eyebrow={`${p.name.toUpperCase()} / ONBOARDING`}
          title={runnerStep ? "Give your team a workspace." : "Assemble your Dev Team."}
          subtitle={
            runnerStep
              ? "Simulate a local runner connection. No software is installed or folders accessed."
              : "Choose each agent's model label and the tools it can access. These labels do not invoke a provider."
          }
        />
        {!runnerStep ? (
          <>
            <div className="two-columns setup-columns">
              <section className="panel">
                <div className="panel-heading">
                  <h2>Agent configuration</h2>
                  <span className="tag">DEV TEAM</span>
                </div>
                {p.agents.map((a) => (
                  <div className={`config-agent ${!a.enabled ? "disabled-agent" : ""}`} key={a.id}>
                    <Avatar role={a.id} />
                    <div className="config-agent-text">
                      <strong>
                        {a.name}
                        <span className="tag">{a.role}</span>
                      </strong>
                      <span className="muted">
                        {a.id === "planner"
                          ? "Plans & coordinates handoffs"
                          : a.id === "designer"
                            ? "Optional · design & UX"
                            : a.id === "coder"
                              ? "Implementation & revisions"
                              : a.id === "tester"
                                ? "Tests & acceptance evidence"
                                : "Diff review & final verdict"}
                      </span>
                      <Input
                        aria-label={`${a.name} model`}
                        value={a.model}
                        disabled={!a.enabled}
                        maxLength={50}
                        onChange={(e) =>
                          patch({
                            agents: p.agents.map((v) =>
                              v.id === a.id ? { ...v, model: e.target.value } : v,
                            ),
                          })
                        }
                      />
                    </div>
                    {a.id === "designer" && (
                      <Toggle
                        label="Enable designer"
                        checked={a.enabled}
                        onChange={(enabled) =>
                          patch({
                            agents: p.agents.map((v) => (v.id === a.id ? { ...v, enabled } : v)),
                          })
                        }
                      />
                    )}
                  </div>
                ))}
                <p className="fineprint">
                  Model labels are editable presets, not vendor logos or live connections.
                </p>
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <Plug size={18} />
                  <h2>MCP integrations</h2>
                  <span className="tag">MOCK</span>
                </div>
                <p className="muted">Sample tool access. No endpoints are called.</p>
                {p.integrations.map((t) => (
                  <div className="integration" key={t.id}>
                    <Toggle
                      label={t.name}
                      checked={t.enabled}
                      onChange={(enabled) =>
                        patch({
                          integrations: p.integrations.map((v) =>
                            v.id === t.id ? { ...v, enabled } : v,
                          ),
                        })
                      }
                    />
                    <Choice
                      label={`${t.name} access`}
                      value={t.access === "read" ? "Read only" : "Ask before write"}
                      options={["Read only", "Ask before write"]}
                      onChange={(v) =>
                        patch({
                          integrations: p.integrations.map((i) =>
                            i.id === t.id
                              ? { ...i, access: v === "Read only" ? "read" : "ask" }
                              : i,
                          ),
                        })
                      }
                    />
                  </div>
                ))}
                <form
                  className="button-row tool-add"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (tool.trim()) {
                      patch({
                        integrations: [
                          ...p.integrations,
                          {
                            id: crypto.randomUUID(),
                            name: tool.trim(),
                            enabled: false,
                            access: "read",
                          },
                        ],
                      });
                      setTool("");
                    }
                  }}
                >
                  <Input
                    aria-label="Integration name"
                    placeholder="e.g. Documentation"
                    value={tool}
                    maxLength={50}
                    onChange={(e) => setTool(e.target.value)}
                  />
                  <Button variant="outline" disabled={!tool.trim()}>
                    <Plus />
                    Add
                  </Button>
                </form>
                <div className="subsection">
                  <h3>Runner permissions</h3>
                  <Toggle
                    label="Workspace file edits"
                    detail="Simulated changes confined to the project folder"
                    checked={p.permissions.files}
                    onChange={(files) => patch({ permissions: { ...p.permissions, files } })}
                  />
                  <Toggle
                    label="Run project tests"
                    detail="Demo evidence only; no commands execute"
                    checked={p.permissions.tests}
                    onChange={(tests) => patch({ permissions: { ...p.permissions, tests } })}
                  />
                  <Toggle
                    label="Allow push requests"
                    detail="Still requires explicit approval for every simulated push"
                    checked={p.permissions.push}
                    onChange={(push) => patch({ permissions: { ...p.permissions, push } })}
                  />
                </div>
              </section>
            </div>
            <div className="page-actions">
              <Button variant="ghost" asChild>
                <Link to="/projects">
                  <ArrowLeft />
                  Projects
                </Link>
              </Button>
              <Button asChild disabled={!validTeam}>
                <Link to="/setup/$projectId" params={{ projectId }} search={{ step: "runner" }}>
                  Continue to runner <ArrowRight />
                </Link>
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="two-columns">
              <section className="panel">
                <div className="panel-heading">
                  <Monitor size={20} />
                  <h2>Local runner</h2>
                  <span className="tag">SIMULATED</span>
                </div>
                <label className="field-label">Operating system</label>
                <div className="os-options">
                  {(["macOS", "Windows", "Linux"] as const).map((os) => (
                    <Button
                      variant={p.os === os ? "secondary" : "outline"}
                      key={os}
                      onClick={() =>
                        patch({
                          os,
                          runner: "offline",
                          folder:
                            os === "Windows"
                              ? `C:\\Projects\\${p.name.toLowerCase().replace(/\s+/g, "-")}`
                              : os === "Linux"
                                ? `/home/demo/projects/${p.name.toLowerCase().replace(/\s+/g, "-")}`
                                : `~/Projects/${p.name.toLowerCase().replace(/\s+/g, "-")}`,
                        })
                      }
                    >
                      {os}
                    </Button>
                  ))}
                </div>
                <label htmlFor="workspace-folder" className="field-label">
                  Simulated project folder
                </label>
                <Input
                  id="workspace-folder"
                  value={p.folder}
                  onChange={(e) => patch({ folder: e.target.value, runner: "offline" })}
                />
                <p className="fineprint">
                  <FolderOpen size={14} />
                  This is a label only. No filesystem access.
                </p>
                <div className="runner-terminal">
                  <span className="mono muted">$ hustl runner check --demo</span>
                  <p>
                    <Check size={14} /> {p.os} preset selected
                  </p>
                  <p>
                    <Check size={14} /> Project workspace configured
                  </p>
                  <p>
                    <Check size={14} /> Agent slots isolated (simulated)
                  </p>
                  <p className={p.runner === "connected" ? "mint" : "muted"}>
                    ● {p.runner === "connected" ? "Runner connected · demo" : "Runner offline"}
                  </p>
                </div>
                <Button
                  disabled={
                    !p.folder.trim() || !validTeam || !p.permissions.files || !p.permissions.tests
                  }
                  onClick={() =>
                    patch({ runner: p.runner === "connected" ? "offline" : "connected" })
                  }
                >
                  <Terminal />
                  {p.runner === "connected" ? "Disconnect demo runner" : "Connect demo runner"}
                </Button>
                {(!p.permissions.files || !p.permissions.tests) && (
                  <p className="warning">
                    Enable workspace edits and test permissions in Team & tools.
                  </p>
                )}
              </section>
              <aside className="panel quiet">
                <p className="eyebrow">ARCHITECTURE TARGET</p>
                <h2>
                  Local execution.
                  <br />
                  Remote intelligence.
                </h2>
                <div className="architecture-block">
                  <b>01 / React + TypeScript</b>
                  <p>Dashboard, group chat, decisions and approvals.</p>
                  <ArrowRight />
                  <b>02 / Go local runner</b>
                  <p>
                    REST/SSE · SQLite & filesystem as source of truth. Local Git and testing in the
                    later backend.
                  </p>
                  <ArrowRight />
                  <b>03 / VPS Go Agent API</b>
                  <p>Isolated agent sessions and model calls.</p>
                </div>
                <p className="fineprint">
                  This demo implements only the React dashboard. The Go runner and Agent API are not
                  connected.
                </p>
              </aside>
            </div>
            <div className="page-actions">
              <Button asChild variant="ghost">
                <Link to="/setup/$projectId" params={{ projectId }}>
                  <ArrowLeft />
                  Team & tools
                </Link>
              </Button>
              <Button asChild disabled={p.runner !== "connected" || !p.folder.trim() || !validTeam}>
                <Link
                  to="/workspace/$projectId/$threadId"
                  params={{ projectId, threadId: "group" }}
                  onClick={() => patch({ ready: true })}
                >
                  Enter workbench <ArrowRight />
                </Link>
              </Button>
            </div>
          </>
        )}
      </Gate>
    </Shell>
  );
}
