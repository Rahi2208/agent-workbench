import { useEffect, useRef, useState, type KeyboardEvent } from "react";

export type ChatCommand = "Plan" | "Files" | "History" | "Initial Plan";

const commands = [
  { name: "plan", label: "View project progress", target: "Plan" },
  { name: "files", label: "Open project files", target: "Files" },
  { name: "history", label: "Open candidate history", target: "History" },
  { name: "fix", label: "Open Initial Plan decisions", target: "Initial Plan" },
] as const satisfies readonly { name: string; label: string; target: ChatCommand }[];

export function ChatCommands({
  id,
  hasInitialPlan,
  onSelect,
}: {
  id: string;
  hasInitialPlan: boolean;
  onSelect: (target: ChatCommand) => void;
}) {
  const [query, setQuery] = useState("/");
  const input = useRef<HTMLInputElement>(null);
  const term = query.trim().replace(/^\//, "").toLowerCase();
  const matches = commands.filter(
    ({ name, target }) => (target !== "Initial Plan" || hasInitialPlan) && name.startsWith(term),
  );

  useEffect(() => {
    input.current?.focus();
    input.current?.setSelectionRange(1, 1);
  }, []);

  function handleKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && event.target === input.current) {
      event.preventDefault();
      if (matches[0]) onSelect(matches[0].target);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const choices = Array.from(event.currentTarget.querySelectorAll("button"));
    if (!choices.length) return;
    const current = choices.findIndex((choice) => choice === document.activeElement);
    const next =
      event.key === "ArrowDown" ? current + 1 : current === -1 ? choices.length - 1 : current - 1;
    event.preventDefault();
    if (next < 0 || next === choices.length) input.current?.focus();
    else choices[next]?.focus();
  }

  return (
    <section
      id={id}
      className="hs-chat-command-menu"
      aria-label="Chat commands"
      onKeyDown={handleKeys}
    >
      <input
        ref={input}
        type="text"
        aria-label="Filter commands"
        placeholder="Filter commands"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {matches.length ? (
        <ul aria-label="Available commands">
          {matches.map(({ name, label, target }) => (
            <li key={name}>
              <button type="button" onClick={() => onSelect(target)}>
                <strong>/{name}</strong>
                <small>{label}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status">No matching commands.</p>
      )}
    </section>
  );
}
