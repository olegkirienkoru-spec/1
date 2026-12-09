import { z } from "zod";

export const calculatorInputSchema = z.object({
  monthlyIncome: z.coerce.number().min(1000).max(10_000_000),
  workDaysPerMonth: z.coerce.number().min(1).max(31),
  hoursPerDay: z.coerce.number().min(0.5).max(16),
  taxPercent: z.coerce.number().min(0).max(90),
  downtimePercent: z.coerce.number().min(0).max(90),
  serviceMinutes: z.coerce.number().min(15).max(24 * 60),
  serviceName: z.string().trim().min(1).max(80),
  location: z.string().trim().max(80).optional(),
});

export const checkoutSchema = z.object({
  email: z.string().trim().email().max(120),
  input: calculatorInputSchema,
});
