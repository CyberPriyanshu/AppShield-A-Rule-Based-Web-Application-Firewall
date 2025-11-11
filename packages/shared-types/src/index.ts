// @packages/shared-types/src/index.ts
import { z } from 'zod';

export const WafRuleSchema = z.object({
  id: z.string(),
  description: z.string(),
  target: z.string(),
  fields: z.string().optional().nullable(),
  pattern: z.string(),
  action: z.string(),
  priority: z.number().int().min(1).max(100),
  enabled: z.boolean(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const WafEventSchema = z.object({
  id: z.string(),
  ts: z.date().optional(),
  request_id: z.string(),
  src_ip: z.string().optional(),
  method: z.string(),
  path: z.string(),
  query_json: z.string().optional().nullable(),
  headers_json: z.string().optional().nullable(),
  body_text: z.string().optional(),
  matched_rules: z.string().optional().nullable(),
  action: z.string(),
  status_code: z.number().optional(),
  latency_ms: z.number().optional(),
  notes: z.string().optional(),
});

export type WafRule = z.infer<typeof WafRuleSchema>;
export type WafEvent = z.infer<typeof WafEventSchema>;