import { z } from "zod";

export const projectPlanSchema = z.object({
  points: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      required: z.boolean(),
      version: z.number().int(),
      value: z.string(),
    }),
  ),
  revision: z.number().int(),
  build_ready: z.boolean(),
  decisions_complete: z.boolean(),
});

export type ProjectPlan = z.infer<typeof projectPlanSchema>;

export const plannerKickoffSchema = z.object({
  id: z.string(),
  attempt: z.number().int(),
  status: z.enum(["starting", "ready", "failed"]),
  message: z.string(),
});

export type PlannerKickoff = z.infer<typeof plannerKickoffSchema>;
