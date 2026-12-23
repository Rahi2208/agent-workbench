import { useState, type FormEvent } from "react";

type Prerequisite = { id: string; title: string };

export function PlanUnitForm({
  projectID,
  prerequisites,
}: {
  projectID: string;
  prerequisites: Prerequisite[];
}) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch(`/api/projects/${encodeURIComponent(projectID)}/plan/units`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Hustl-Local": "1" },
        body: JSON.stringify({
          title: fields.get("title"),
          criteria: fields.get("criteria"),
          needs_name: fields.has("needs_name"),
          needs_design: fields.has("needs_design"),
          depends_on: fields.getAll("depends_on"),
        }),
      });
      if (response.status === 400 || response.status === 409) {
        setError((await response.text()).trim());
        return;
      }
      if (!response.ok) throw new Error("Unit plan unavailable");
      form.reset();
      setMessage("Unit saved.");
    } catch {
      setError("Could not add the unit. Check the local runner and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="hs-context-card">
      <summary>Add planned unit</summary>
      <form className="hs-pane" onSubmit={save}>
        <fieldset className="hs-pane" disabled={saving}>
          <label className="hs-local-project">
            Unit title
            <input name="title" type="text" required />
          </label>
          <label className="hs-local-project">
            Acceptance criteria
            <textarea name="criteria" rows={3} required />
          </label>
          <label>
            <input type="checkbox" name="needs_name" /> Requires Nama
          </label>
          <label>
            <input type="checkbox" name="needs_design" /> Requires Design
          </label>
          {prerequisites.length > 0 && (
            <fieldset className="hs-pane">
              <legend>Prerequisite units</legend>
              {prerequisites.map(({ id, title }) => (
                <label key={id}>
                  <input type="checkbox" name="depends_on" value={id} /> {title}
                </label>
              ))}
            </fieldset>
          )}
          <div className="hs-pane-actions">
            <button type="submit" className="hs-action">
              {saving ? "Saving…" : "Add unit"}
            </button>
          </div>
        </fieldset>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}
