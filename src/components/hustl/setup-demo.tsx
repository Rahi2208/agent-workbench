import { useState } from "react";

const projects = [
  { id: "pilot", name: "Hustl Pilot", repoPath: "/demo/hustl-pilot", workspaceReady: true },
  { id: "queue", name: "Queue Demo", repoPath: "/demo/queue", workspaceReady: false },
] as const;

const teams = [
  { id: "hosted", name: "Dev Team · Hustl AI" },
  { id: "local", name: "Dev Team · Local fixture" },
] as const;

export function SetupDemo() {
  const [projectID, setProjectID] = useState<string>(projects[0].id);
  const [connected, setConnected] = useState(false);
  const [repairedProjects, setRepairedProjects] = useState<string[]>([]);
  const [startedProjects, setStartedProjects] = useState<string[]>([]);
  const [projectTeams, setProjectTeams] = useState<Record<string, string>>({});

  const project = projects.find(({ id }) => id === projectID) ?? projects[0];
  const team = projectTeams[project.id] ?? teams[0].id;
  const workspaceReady = project.workspaceReady || repairedProjects.includes(project.id);
  const accountReady = team === "local" || connected;
  const started = startedProjects.includes(project.id);

  return (
    <section className="hs-pane" aria-label="Project setup demo">
      <p className="hs-context-note">Fixture mode. Setup actions and Start are simulated.</p>
      <label className="hs-local-project">
        Project
        <select value={project.id} onChange={(event) => setProjectID(event.target.value)}>
          {projects.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <p className="hs-context-note">{project.repoPath}</p>
      <label className="hs-local-project">
        Dev Team
        <select
          value={team}
          disabled={started}
          onChange={(event) =>
            setProjectTeams({ ...projectTeams, [project.id]: event.target.value })
          }
        >
          {teams.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div className="hs-context-card hs-setup-check">
        <div>
          <h3>Workspace</h3>
          <p>{workspaceReady ? "Ready" : "Repository path unavailable."}</p>
        </div>
        {!workspaceReady && (
          <button
            type="button"
            className="hs-action hs-action-secondary"
            onClick={() => setRepairedProjects([...repairedProjects, project.id])}
          >
            Repair demo workspace
          </button>
        )}
      </div>
      <div className="hs-context-card hs-setup-check">
        <div>
          <h3>Hustl AI</h3>
          <p>
            {team === "local"
              ? "Local fixture selected"
              : connected
                ? "Connected in demo"
                : "Connect Hustl AI to use this team."}
          </p>
        </div>
        {!accountReady && (
          <button
            type="button"
            className="hs-action hs-action-secondary"
            onClick={() => setConnected(true)}
          >
            Connect in demo
          </button>
        )}
      </div>
      <div className="hs-setup-check">
        <p role="status">
          {started
            ? "Demo started."
            : workspaceReady && accountReady
              ? "Ready to start."
              : "Complete the setup checks to start."}
        </p>
        <button
          type="button"
          className="hs-action"
          disabled={!workspaceReady || !accountReady || started}
          onClick={() => setStartedProjects([...startedProjects, project.id])}
        >
          Start demo
        </button>
      </div>
    </section>
  );
}
