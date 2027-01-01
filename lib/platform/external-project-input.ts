import { z } from "zod";

export const externalProjectInput = z.object({
  clientEmail: z.string().trim().email().max(254).transform(v => v.toLowerCase()),
  title: z.string().trim().min(3).max(180),
  type: z.enum(["romanzo", "saggio", "memoir", "libro-professionale", "solo-grafica"]),
  coordinatorId: z.string().min(1).max(100),
  brief: z.string().trim().min(10).max(4000),
  externalReference: z.string().trim().min(3).max(100).transform(v => v.toLowerCase()),
  contractualDueAt: z.string().datetime().optional(),
  agreementVerified: z.literal(true),
  externalPaymentVerified: z.literal(true),
}).strict();

