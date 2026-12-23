import { UserRound, X } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { z } from "zod";

const avatarNames = {
  default: "Default",
  portrait: "V6 portrait",
  planner: "Planner",
  designer: "Designer",
  coder: "Coder",
  tester: "Tester",
  reviewer: "Reviewer",
} as const;
const avatarIDs = Object.keys(avatarNames) as (keyof typeof avatarNames)[];
const storageKey = "hustl-studio-lead-profile";
const maxNameLength = 30;
const profileSchema = z.object({
  name: z.string().trim().min(1).max(maxNameLength),
  avatar: z.enum(avatarIDs),
});
export type LeadProfile = z.infer<typeof profileSchema>;

export function readLeadProfile(): LeadProfile {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) return profileSchema.parse(JSON.parse(stored));
  } catch {
    // A fresh profile is available when browser storage is unavailable or unreadable.
  }
  return { name: "Lead", avatar: "default" };
}

export function LeadAvatar({ avatar, size }: { avatar: LeadProfile["avatar"]; size: number }) {
  return (
    <span className="hs-lead-avatar" style={{ width: size, height: size }} aria-hidden="true">
      {avatar === "default" ? (
        <UserRound size={Math.round(size * 0.52)} aria-hidden="true" />
      ) : (
        <img
          className={avatar === "portrait" ? "hs-lead-portrait" : undefined}
          src={avatar === "portrait" ? "/design/rahi.png" : `/team-v6/${avatar}.svg`}
          alt=""
          width={size}
          height={size}
        />
      )}
    </span>
  );
}

export function StudioLeadProfile({
  profile,
  onSave,
}: {
  profile: LeadProfile;
  onSave: (profile: LeadProfile) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const displayName = useRef<HTMLInputElement>(null);
  const titleID = useId();
  const errorID = useId();
  const [draft, setDraft] = useState(profile);
  const [error, setError] = useState("");

  function open() {
    setDraft(profile);
    setError("");
    dialog.current?.showModal();
    displayName.current?.focus();
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = profileSchema.safeParse(draft);
    if (!result.success) {
      setError("Enter a display name between 1 and 30 characters.");
      displayName.current?.focus();
      return;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(result.data));
    } catch {
      setError("Could not save the profile in browser storage.");
      return;
    }
    onSave(result.data);
    dialog.current?.close();
  }

  return (
    <div className="hs-lead-tool">
      <button
        className="hs-studio-tool"
        type="button"
        aria-label={
          profile.name === "Lead" ? "Edit Lead profile" : `Edit Lead profile for ${profile.name}`
        }
        aria-haspopup="dialog"
        title={profile.name}
        onClick={open}
      >
        <LeadAvatar avatar={profile.avatar} size={36} />
      </button>
      <dialog ref={dialog} className="hs-studio-dialog hs-lead-profile" aria-labelledby={titleID}>
        <header>
          <h2 id={titleID}>Lead profile</h2>
          <button type="button" aria-label="Close profile" onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <form className="hs-lead-form" onSubmit={save}>
          <div className="hs-lead-preview">
            <LeadAvatar avatar={draft.avatar} size={96} />
          </div>
          <fieldset className="hs-lead-choices">
            <legend className="sr-only">Avatar</legend>
            {avatarIDs.map((id) => (
              <label key={id} className="hs-lead-choice" title={avatarNames[id]}>
                <input
                  type="radio"
                  className="sr-only"
                  name="lead-avatar"
                  value={id}
                  aria-label={avatarNames[id]}
                  checked={draft.avatar === id}
                  onChange={() => setDraft((value) => ({ ...value, avatar: id }))}
                />
                <LeadAvatar avatar={id} size={44} />
              </label>
            ))}
          </fieldset>
          <label className="hs-local-project">
            Display name
            <input
              ref={displayName}
              type="text"
              value={draft.name}
              autoComplete="off"
              maxLength={maxNameLength}
              required
              aria-describedby={error ? errorID : undefined}
              onChange={(event) => {
                setDraft({ ...draft, name: event.target.value });
                setError("");
              }}
            />
          </label>
          {error && (
            <p id={errorID} role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="hs-studio-cta hs-lead-save">
            Save profile
          </button>
        </form>
      </dialog>
    </div>
  );
}
