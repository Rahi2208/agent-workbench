import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, FolderGit2, Plus, GitBranch, Clock, ArrowRight } from "lucide-react";
import { Shell, Gate, Steps, PageTitle, Avatar } from "@/components/hustl/common";
import { useDemo } from "@/components/hustl/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createProject } from "@/lib/hustl";
import { useState } from "react";
export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: "Projects — Hustl" },
      { name: "description", content: "Create, import and resume locally saved demo projects." },
      { property: "og:title", content: "Projects — Hustl" },
      { property: "og:description", content: "Your saved agent workbenches." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Projects,
});
function Projects() {
  const { store, update } = useDemo();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const add = (imported: boolean) => {
    const id = crypto.randomUUID();
    const p = createProject(
      id,
      imported ? store.selectedRepo.split("/").at(-1) || "Imported project" : name.trim(),
      imported ? store.selectedRepo : "Local repository",
    );
    update((s) => ({ ...s, projects: [...s.projects, p] }));
    navigate({ to: "/setup/$projectId", params: { projectId: id } });
  };
  return (
    <Shell>
      <Gate>
        <Steps current={1} />
        <PageTitle
          eyebrow="YOUR WORKBENCHES"
          title="Pick up where you left off."
          subtitle={`${store.projects.length} local project${store.projects.length === 1 ? "" : "s"}. Conversations, plans and checkpoints stay in this browser.`}
          action={
            <Button onClick={() => setCreating(!creating)}>
              <Plus />
              New project
            </Button>
          }
        />
        {creating && (
          <form
            className="new-project panel"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) add(false);
            }}
          >
            <label htmlFor="new-name">Project name</label>
            <Input
              id="new-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your next project"
              maxLength={80}
            />
            <Button disabled={!name.trim()}>
              Create project <ArrowRight />
            </Button>
            <Button type="button" variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
          </form>
        )}
        <div className="projects-grid">
          {store.projects.map((p) => (
            <article className="project-card" key={p.id}>
              <div className="project-card-top">
                <span className="project-icon">
                  <FolderGit2 size={23} />
                </span>
                <span className="tag">
                  {p.pushed
                    ? "Simulated push complete"
                    : p.phase === "planning"
                      ? "Initial plan"
                      : p.phase}
                </span>
              </div>
              <h2>{p.name}</h2>
              <p className="muted">{p.description}</p>
              <p className="repo-caption">
                <GitBranch size={14} />
                {p.repo}
              </p>
              <div className="project-team">
                {p.agents
                  .filter((a) => a.enabled)
                  .map((a) => (
                    <Avatar key={a.id} role={a.id} small />
                  ))}
                <span className="muted">Dev Team</span>
              </div>
              <div className="project-card-footer">
                <span>
                  <Clock size={13} />
                  {p.ready ? "Checkpoint saved" : "Ready to configure"}
                </span>
                <Button variant="ghost" asChild>
                  <Link
                    to={p.ready ? "/workspace/$projectId/$threadId" : "/setup/$projectId"}
                    params={p.ready ? { projectId: p.id, threadId: "group" } : { projectId: p.id }}
                  >
                    {p.ready ? "Resume" : "Set up"}
                    <ArrowUpRight />
                  </Link>
                </Button>
              </div>
            </article>
          ))}
          <article className="project-card import-card">
            <GitBranch size={25} />
            <h2>Bring a repository</h2>
            <p className="muted">
              Start from the sample GitHub repositories. No source code is fetched.
            </p>
            {store.connected ? (
              <>
                <p className="mono">{store.selectedRepo || "Choose a repository first"}</p>
                <Button variant="outline" disabled={!store.selectedRepo} onClick={() => add(true)}>
                  Import selected repository <ArrowRight />
                </Button>
              </>
            ) : (
              <Button asChild variant="outline">
                <Link to="/connect">
                  Connect demo GitHub <ArrowRight />
                </Link>
              </Button>
            )}
            <Link className="text-link" to="/connect">
              Manage repository connection
            </Link>
          </article>
        </div>
        <div className="inline-note">
          <Clock size={17} />
          <p>
            Work History lives inside each project. Resume a workbench to view its Work Log and
            Artifacts.
          </p>
        </div>
      </Gate>
    </Shell>
  );
}
