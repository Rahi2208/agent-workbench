import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ArtifactPreview } from "./artifact-preview";

afterEach(() => vi.unstubAllGlobals());

it("retries the selected artifact and displays its contents as literal text", async () => {
  const url = "/api/projects/p/units/export/history/revision-a/files/tester?name=test.log";
  const contents = "<b>draft</b>\nfailed\n";
  const request = vi.fn(async (_url: string, _options?: RequestInit) => new Response(contents));
  request.mockResolvedValueOnce(new Response("temporarily unavailable", { status: 503 }));
  vi.stubGlobal("fetch", request);
  const prototype = HTMLDialogElement.prototype;
  const original = Object.getOwnPropertyDescriptor(prototype, "showModal");
  Object.defineProperty(prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = true;
    },
  });

  try {
    const preview = render(
      <ArtifactPreview
        artifact={{
          url,
          name: "test.log",
          unitTitle: "Export",
          commitSHA: "a".repeat(40),
          specVersion: 1,
          origin: "Tester job tester",
        }}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/Spec 1 · Tester job tester/)).toBeVisible();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the file.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    const text = await screen.findByLabelText("File content");
    expect(text.textContent).toBe(contents);
    expect(text.querySelector("b")).toBeNull();
    expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute(
      "href",
      `${url}&download=1`,
    );
    expect(request.mock.calls.map(([target]) => target)).toEqual([url, url]);
    preview.unmount();
    expect(request.mock.calls[1]?.[1]?.signal?.aborted).toBe(true);
  } finally {
    if (original) Object.defineProperty(prototype, "showModal", original);
    else Reflect.deleteProperty(prototype, "showModal");
  }
});
