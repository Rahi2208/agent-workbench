import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { GitBranch, ShieldCheck, ArrowRight, Check, Unplug } from "lucide-react";
import { Shell, Steps, PageTitle, Toggle } from "@/components/hustl/common";
import { useDemo } from "@/components/hustl/store";
import { repos } from "@/lib/hustl";
import { Button } from "@/components/ui/button";
import { useState } from "react";
export const Route = createFileRoute("/connect")({
  head: () => ({
    meta: [
      { title: "Demo GitHub connection — Hustl" },
      {
        name: "description",
        content: "Review sample GitHub identity and mock repository permissions.",
      },
      { property: "og:title", content: "Demo GitHub connection — Hustl" },
      {
        property: "og:description",
        content: "Simulated identity and repository access; no OAuth.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Connect,
});
function Connect() {
  const { store, update } = useDemo();
  const navigate = useNavigate();
  const [consent, setConsent] = useState(false);
  return (
    <Shell>
      <Steps current={0} />
      <PageTitle
        eyebrow="GITHUB / SIMULATED CONNECTION"
        title={store.connected ? "Your demo repositories" : "Connect the sample identity"}
        subtitle="This screen does not contact GitHub or grant real account access."
      />
      <div className="two-columns">
        <section className="panel">
          <div className="panel-heading">
            <GitBranch size={20} />
            <h2>{store.connected ? "Repository access" : "Identity & permissions"}</h2>
            <span className="tag">DEMO</span>
          </div>
          <div className="identity-card">
            <span className="profile-avatar">RR</span>
            <div>
              <strong>{store.identity}</strong>
              <p className="mono muted">@rahi-demo · sample identity</p>
            </div>
            <span className="tag">Not a real account</span>
          </div>
          {!store.connected ? (
            <>
              <div className="permission-list">
                <p>
                  <Check size={15} />
                  View sample repository names
                </p>
                <p>
                  <Check size={15} />
                  Select one demo project repository
                </p>
                <p>
                  <ShieldCheck size={15} />
                  Every commit & push requires manual demo approval
                </p>
              </div>
              <Toggle
                label="I understand this is a simulated connection"
                checked={consent}
                onChange={setConsent}
              />
              <Button
                disabled={!consent}
                onClick={() => update((s) => ({ ...s, signedIn: true, connected: true }))}
              >
                Authorize demo connection <ArrowRight />
              </Button>
            </>
          ) : (
            <>
              <p className="muted">Select the repository to use when importing a project.</p>
              <div className="repo-list">
                {repos.map((r) => (
                  <button
                    key={r}
                    className={store.selectedRepo === r ? "repo selected" : "repo"}
                    onClick={() => update((s) => ({ ...s, selectedRepo: r }))}
                  >
                    <GitBranch size={18} />
                    <span>
                      <strong>{r}</strong>
                      <small>TypeScript · sample repository</small>
                    </span>
                    {store.selectedRepo === r && <Check size={17} />}
                  </button>
                ))}
              </div>
              <div className="button-row">
                <Button onClick={() => navigate({ to: "/projects" })}>
                  Continue to projects <ArrowRight />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => update((s) => ({ ...s, connected: false, selectedRepo: "" }))}
                >
                  <Unplug />
                  Disconnect
                </Button>
              </div>
            </>
          )}
        </section>
        <aside className="panel quiet">
          <p className="eyebrow">BOUNDARIES</p>
          <h2>Your permission, every time.</h2>
          <p className="muted">
            The demo stores only local project configuration. It never asks for a password, access
            token or private key.
          </p>
          <div className="boundary">
            <b>01</b>
            <p>Repository data is sample content.</p>
          </div>
          <div className="boundary">
            <b>02</b>
            <p>Diffs and commit references are simulated.</p>
          </div>
          <div className="boundary">
            <b>03</b>
            <p>No branch is created, pushed or merged.</p>
          </div>
          <Button variant="ghost" asChild>
            <Link to="/projects" onClick={() => update((s) => ({ ...s, signedIn: true }))}>
              Skip GitHub, use local demo <ArrowRight />
            </Link>
          </Button>
        </aside>
      </div>
    </Shell>
  );
}
