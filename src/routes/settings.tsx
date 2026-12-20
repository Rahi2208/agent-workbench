import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { GitBranch, LogOut, ShieldCheck, ArrowRight } from "lucide-react";
import { Shell, Gate, PageTitle } from "@/components/hustl/common";
import { useDemo } from "@/components/hustl/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Profile & settings — Hustl" },
      { name: "description", content: "Manage your demo identity and local connections." },
      { property: "og:title", content: "Profile & settings — Hustl" },
      { property: "og:description", content: "Browser-local demo settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Settings,
});
function Settings() {
  const { store, update } = useDemo();
  const navigate = useNavigate();
  return (
    <Shell>
      <Gate>
        <PageTitle
          eyebrow="YOUR WORKBENCH / SETTINGS"
          title="Profile & connections"
          subtitle="A sample identity, local settings, and no real credentials."
        />
        <div className="two-columns">
          <section className="panel">
            <div className="identity-card">
              <span className="profile-avatar">RR</span>
              <div>
                <h2>Demo profile</h2>
                <span className="tag">LOCAL IDENTITY</span>
              </div>
            </div>
            <label className="field-label" htmlFor="display-name">
              Display name
            </label>
            <Input
              id="display-name"
              value={store.identity}
              maxLength={60}
              onChange={(e) => update((s) => ({ ...s, identity: e.target.value }))}
            />
            <p className="fineprint">Saved in this browser. No real account profile is changed.</p>
            <Button
              variant="outline"
              onClick={() => {
                update((s) => ({
                  ...s,
                  signedIn: false,
                  projects: s.projects.map((p) =>
                    p.approved && !["done", "blocked"].includes(p.phase)
                      ? { ...p, paused: true }
                      : p,
                  ),
                }));
                navigate({ to: "/" });
              }}
            >
              <LogOut />
              Sign out of demo
            </Button>
            <p className="muted">
              Signing out keeps projects and checkpoints; active simulations pause.
            </p>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <GitBranch size={20} />
              <h2>GitHub connection</h2>
              <span className="tag">{store.connected ? "Connected · demo" : "Disconnected"}</span>
            </div>
            <p className="muted">
              {store.connected
                ? "Sample repository access is enabled. Real GitHub is not connected."
                : "Connect the sample identity to browse mock repositories."}
            </p>
            <div className="button-row">
              <Button asChild variant="outline">
                <Link to="/connect">
                  Manage connection <ArrowRight />
                </Link>
              </Button>
              {store.connected && (
                <Button
                  variant="ghost"
                  onClick={() => update((s) => ({ ...s, connected: false, selectedRepo: "" }))}
                >
                  Disconnect GitHub
                </Button>
              )}
            </div>
            <div className="subsection">
              <ShieldCheck size={22} />
              <h3>Demo boundaries</h3>
              <p className="muted">
                No passwords, keys, OAuth tokens or external writes. Model labels and tool
                permissions are configuration examples.
              </p>
              <p className="muted">
                Project state is kept in browser storage, not SQLite. Only the future Go runner will
                own real project execution and storage.
              </p>
            </div>
          </section>
        </div>
        <div className="page-actions">
          <Button asChild variant="ghost">
            <Link to="/projects">
              Back to projects <ArrowRight />
            </Link>
          </Button>
        </div>
      </Gate>
    </Shell>
  );
}
