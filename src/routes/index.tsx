import { createFileRoute } from "@tanstack/react-router";
import { HustlDashboard } from "@/components/hustl/dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hustl · Dev Team" },
      {
        name: "description",
        content: "Project chat and pipeline dashboard for the Hustl Dev Team.",
      },
    ],
  }),
  component: HustlDashboard,
});
