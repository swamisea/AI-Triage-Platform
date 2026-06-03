import OpenAI from 'openai';
import { connectDB } from './db';
import TriageRule from '../models/TriageRule';

let _client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!_client) _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return _client;
}

const SYSTEM_PROMPT = `
You are a triage assistant for Brightwheel's onboarding team.
Brightwheel is a childcare management platform. When schools sign a contract,
they have 30 days to go live. Inbound messages come from school directors,
admins, and teachers who need help getting set up.

Classify each message using ONLY these categories:
- Setup & Configuration
- Billing & Payments
- Login & Access
- Technical Error
- Urgent Escalation
- Wrong Team / Misdirected

Priority rules:
- CRITICAL: explicit time pressure ("open Monday", "parents arrive", "48 hours",
  "this week") OR complete blocker (can't log in at all, no access to anything)
- HIGH: functional blocker without a stated deadline, or escalating/frustrated tone
- MEDIUM: setup question, how-to request, configuration help
- LOW: general inquiry, no urgency signals, or message belongs to another team

Routing rules:
- "Onboarding Specialist" — default for Setup, Billing, general questions
- "Technical Support" — Technical Error, Login & Access issues
- "Manager" — CRITICAL priority or highly escalated tone
- "Wrong Team" — messages that don't belong to onboarding at all

Respond ONLY with valid JSON. No markdown, no explanation, no preamble.
The signals array must contain 2-4 short phrases copied verbatim from the
message body — not generated keywords, actual words the sender wrote.
The priority_reason must be a direct quote from the message, not a description.

{
  "category": "string",
  "signals": ["exact phrase from message", "another exact phrase"],
  "priority": "CRITICAL | HIGH | MEDIUM | LOW",
  "priority_reason": "exact short quote from message body",
  "suggested_owner": "Onboarding Specialist | Technical Support | Manager | Wrong Team",
  "draft_reply": "full friendly draft reply"
}
`.trim();

export interface TriageInput {
  sender_name: string;
  sender_email: string;
  subject: string;
  body: string;
}

export interface TriageResult {
  category: string;
  signals: string[];
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  priority_reason: string;
  suggested_owner: string;
  draft_reply: string;
}

export async function getActiveRules(): Promise<string[]> {
  await connectDB();
  const rules = await TriageRule.find({}).sort({ createdAt: 1 }).select('ruleText').lean();
  return rules.map((r) => r.ruleText);
}

export async function triageMessage(message: TriageInput): Promise<TriageResult> {
  const rules = await getActiveRules();
  const rulesBlock =
    rules.length > 0
      ? `\n\nLearned rules (apply these as hard constraints):\n${rules.map((r, i) => `${i + 1}. ${r}`).join('\n')}`
      : '';

  const systemPrompt = SYSTEM_PROMPT + rulesBlock;

  const userContent = `
Sender: ${message.sender_name} (${message.sender_email})
Subject: ${message.subject}
Message: ${message.body}
  `.trim();

  const response = await getClient().chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
    response_format: { type: 'json_object' },
  });

  const result = JSON.parse(response.choices[0].message.content ?? '{}') as TriageResult;
  return result;
}
