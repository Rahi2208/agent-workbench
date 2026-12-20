import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronRight,
  Command,
  FolderGit2,
  Settings,
  Terminal,
  Check,
} from "lucide-react";
import type { ReactNode } from "react";
import { useDemo } from "./store";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-icon">
        <Terminal size={20} />
      </span>
      hustl<span className="brand-sub">/ agent workbench</span>
    </span>
  );
}
export function DemoBadge() {
  return (
    <span className="demo-badge">
      <span />
      LOCAL DEMO
    </span>
  );
}
export function Avatar({ role, small = false }: { role: string; small?: boolean }) {
  return (
    <span
      className={`mascot mascot-${role} ${small ? "mascot-small" : ""}`}
      aria-label={`${role} avatar`}
    >
      <span className="mascot-head">
        <i />
        <i />
      </span>
      <span className="mascot-feet" />
    </span>
  );
}
export function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function Shell({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  const { store, ready, storageError } = useDemo();
  return (
    <div className="hustl-app dark">
      <header className="app-header">
        <Link to="/" aria-label="Hustl home">
          <Brand />
        </Link>
        <nav>
          <DemoBadge />
          {ready && store.signedIn && (
            <>
              <Link to="/projects">
                <FolderGit2 size={15} />
                Projects
              </Link>
              <Link to="/settings" aria-label="Profile and settings">
                <Settings size={17} />
                <span className="profile-mini">RR</span>
              </Link>
            </>
          )}
        </nav>
      </header>
      <div className="demo-strip">
        <span className="status-dot" />
        Interactive prototype. Identity, GitHub, runner and AI are simulated. No credentials or
        external writes.<span className="strip-right">v0.1 / browser only</span>
      </div>
      {storageError && (
        <p role="alert" className="warning">
          {storageError}
        </p>
      )}
      {ready ? (
        <main className={compact ? "workspace-main" : "page-main"}>{children}</main>
      ) : (
        <main className="page-main">
          <p>Restoring your local workbench…</p>
        </main>
      )}
      <footer className="app-footer">
        <span>
          <Command size={13} /> Your workspace. Your agents. One conversation.
        </span>
        <span>
          React dashboard <ChevronRight size={12} /> Go runner <ChevronRight size={12} /> Agent API{" "}
          <span className="muted">(architecture target)</span>
        </span>
      </footer>
    </div>
  );
}
export function Gate({ children }: { children: ReactNode }) {
  const { store } = useDemo();
  return store.signedIn ? (
    children
  ) : (
    <div className="empty-panel">
      <Terminal size={28} />
      <h1>Enter your demo workbench</h1>
      <p>No account or password needed. Use the sample identity to continue.</p>
      <Button asChild>
        <Link to="/">
          Back to welcome <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}
export function PageTitle({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
export function Steps({ current }: { current: number }) {
  return (
    <div className="steps">
      {["Identity", "Project", "Team & tools", "Runner", "Workbench"].map((s, i) => (
        <span key={s} className={i === current ? "step-active" : i < current ? "step-done" : ""}>
          <b>{i < current ? <Check size={12} /> : `0${i + 1}`}</b>
          {s}
          {i < 4 && <ChevronRight size={13} />}
        </span>
      ))}
    </div>
  );
}
export function Toggle({
  label,
  checked,
  onChange,
  disabled = false,
  detail,
}: {
  label: string;
  checked: boolean;
  onChange: (b: boolean) => void;
  disabled?: boolean;
  detail?: string;
}) {
  return (
    <label className="toggle-row">
      <span>
        {label}
        {detail && <small>{detail}</small>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="toggle-visual" aria-hidden="true" />
    </label>
  );
}
