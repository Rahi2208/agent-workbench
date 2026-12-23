import { useEffect, useRef, useState } from "react";

export type ProjectNotice = {
  key: string;
  target: string;
  title: string;
  label: string;
};

function focusNoticeTarget(target: string) {
  const element = document.getElementById(target);
  element?.focus({ preventScroll: true });
  element?.scrollIntoView?.({ block: "center" });
}

export function ProjectNotices({
  notices,
  onOpenTarget,
}: {
  notices: ProjectNotice[];
  onOpenTarget?: (() => void) | undefined;
}) {
  const [permission, setPermission] = useState<NotificationPermission | "unavailable">(() =>
    typeof Notification === "undefined" ? "unavailable" : Notification.permission,
  );
  const previous = useRef<Set<string> | null>(null);
  const open = useRef(new Map<string, Notification>());

  useEffect(() => {
    const active = new Set(notices.map(({ key }) => key));
    for (const [key, notification] of open.current) {
      if (!active.has(key)) {
        notification.close();
        open.current.delete(key);
      }
    }
    const before = previous.current;
    previous.current = active;
    if (!before || permission !== "granted") return;
    for (const { key, title, target } of notices) {
      if (before.has(key)) continue;
      try {
        const notification = new Notification(title, { tag: key });
        notification.onclick = () => {
          window.focus();
          if (onOpenTarget) {
            onOpenTarget();
            requestAnimationFrame(() => focusNoticeTarget(target));
          } else {
            focusNoticeTarget(target);
          }
          notification.close();
        };
        open.current.set(key, notification);
      } catch {
        setPermission("unavailable");
        break;
      }
    }
  }, [notices, onOpenTarget, permission]);

  useEffect(() => {
    const notifications = open.current;
    return () => {
      for (const notification of notifications.values()) notification.close();
      notifications.clear();
    };
  }, []);

  async function enable() {
    try {
      setPermission(await Notification.requestPermission());
    } catch {
      setPermission("unavailable");
    }
  }

  if (!notices.length && permission !== "default") return null;

  return (
    <section className="hs-context-card hs-pane" aria-label="Project notifications">
      {permission === "default" && (
        <button
          type="button"
          className="hs-action hs-action-secondary"
          onClick={() => void enable()}
        >
          Enable desktop notifications
        </button>
      )}
      <div role="status">
        {notices.map(({ key, label, target }) => (
          <p key={key}>
            <a
              href={`#${encodeURIComponent(target)}`}
              onClick={(event) => {
                event.preventDefault();
                if (onOpenTarget) {
                  onOpenTarget();
                  requestAnimationFrame(() => focusNoticeTarget(target));
                } else {
                  focusNoticeTarget(target);
                }
              }}
            >
              {label}
            </a>
          </p>
        ))}
      </div>
    </section>
  );
}
