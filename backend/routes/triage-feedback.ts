import { Router, Request, Response } from 'express';
import OpenAI from 'openai';
import { connectDB } from '../lib/db';
import Ticket from '../models/Ticket';
import TriageRule from '../models/TriageRule';

const router = Router();

let _client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!_client) _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return _client;
}

const RULE_SYNTHESIS_PROMPT = `
You are a triage rule synthesizer. Given a support ticket and user feedback about
how it was incorrectly triaged, write a single concise rule that would prevent the
same mistake in the future.

The rule must:
- Start with "When" or "If"
- Be specific about the signal pattern to look for
- State the correct action (category, priority, or routing)
- Be one sentence only

Respond ONLY with the rule text. No explanation, no preamble.
`.trim();

export async function POST(req: Request, res: Response) {
  try {
    const body = req.body;
    const { ticketId, feedback, triageResult } = body;

    if (!ticketId || !feedback || !triageResult) {
      return res.status(400).json({ error: 'Missing required fields: ticketId, feedback, triageResult' });
    }

    await connectDB();

    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    const userContent = `
Original ticket:
Sender: ${ticket.sender_name} (${ticket.sender_email})
Subject: ${ticket.subject}
Message: ${ticket.body}

Agent's triage decision:
- Category: ${triageResult.category}
- Priority: ${triageResult.priority}
- Routed to: ${triageResult.suggested_owner}

User feedback: ${feedback}
    `.trim();

    const response = await getClient().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: RULE_SYNTHESIS_PROMPT },
        { role: 'user', content: userContent },
      ],
    });

    const ruleText = response.choices[0].message.content?.trim() ?? '';

    const rule = await TriageRule.create({ ticketId, feedback, ruleText });

    return res.status(201).json({ rule });
  } catch (err) {
    console.error('POST /api/triage/feedback error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

router.post('/', POST);

export default router;
