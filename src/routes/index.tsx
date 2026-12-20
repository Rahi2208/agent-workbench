import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, GitBranch, GitPullRequest, Terminal, ShieldCheck } from "lucide-react";
import { Shell, Avatar, Steps } from "@/components/hustl/common";
import { useDemo } from "@/components/hustl/store";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hustl — Agent Workbench" },
      {
        name: "description",
        content: "A local interactive demo for collaborative AI agent pipelines.",
      },
      { property: "og:title", content: "Hustl — Agent Workbench" },
      {
        property: "og:description",
        content: "Plan, build, test and review in one shared agent workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Welcome,
});
function Welcome() {
  const { store, update } = useDemo();
  return (
    <Shell>
      <Steps current={0} />
      <div className="welcome-grid">
        <section className="welcome-copy">
          <p className="eyebrow">THE DEV TEAM / V0.1</p>
          <h1>
            One project.
            <br />A whole team.
            <br />
            <span className="mint">Your workbench.</span>
          </h1>
          <p className="welcome-description">
            Plan with LeBron. Build with Mr. Robot. Test with Senku. Review with Gus. Keep every
            decision, handoff and artifact in one conversation.
          </p>
          <div className="welcome-actions">
            <Button size="lg" asChild>
              <Link to={store.signedIn ? "/projects" : "/connect"}>
                <GitBranch />
                {store.signedIn ? "Open your projects" : "Continue with GitHub"}
                <ArrowRight />
              </Link>
            </Button>
            {!store.signedIn && (
              <Button variant="outline" size="lg" asChild>
                <Link to="/projects" onClick={() => update((s) => ({ ...s, signedIn: true }))}>
                  Use demo identity <ArrowRight />
                </Link>
              </Button>
            )}
          </div>
          <p className="fineprint">
            <ShieldCheck size={14} />
            Demo sign-in only. No OAuth, passwords or real permissions.
          </p>
        </section>
        <section className="welcome-terminal" aria-label="Team demo preview">
          <div className="terminal-title">
            <span className="window-dots">● ● ●</span>
            <span>hustl / system-atlas</span>
            <span className="mint">●</span>
          </div>
          <div className="terminal-body">
            <p className="mono muted">$ hustl team --workflow dev-team</p>
            {store.projects[0]?.agents.map((a) => (
              <div className="terminal-agent" key={a.id}>
                <Avatar role={a.id} />
                <div>
                  <strong>{a.name}</strong>
                  <span className="mono muted">
                    {a.role}_{a.model}
                  </span>
                </div>
                <span className="agent-status">ready</span>
              </div>
            ))}
            <div className="terminal-summary">
              <GitPullRequest size={16} />
              <span>plan → code → test → review</span>
              <span className="mint">↵</span>
            </div>
            <p className="fineprint">Sample team · configurable models · simulated activity</p>
          </div>
        </section>
      </div>
      <div className="welcome-bottom">
        <Terminal size={18} />
        <div>
          <strong>A workbench, not another agent window.</strong>
          <p className="muted">
            Browse the complete flow. Your demo projects and conversation stay in this browser.
          </p>
        </div>
        <span className="mono muted">LOCAL FIRST / OPEN SOURCE</span>
      </div>
    </Shell>
  );
}
