"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = POST;
const express_1 = require("express");
const openai_1 = __importDefault(require("openai"));
const db_1 = require("../lib/db");
const Ticket_1 = __importDefault(require("../models/Ticket"));
const TriageRule_1 = __importDefault(require("../models/TriageRule"));
const router = (0, express_1.Router)();
let _client = null;
function getClient() {
    if (!_client)
        _client = new openai_1.default({ apiKey: process.env.OPENAI_API_KEY });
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
async function POST(req, res) {
    try {
        const body = req.body;
        const { ticketId, feedback, triageResult } = body;
        if (!ticketId || !feedback || !triageResult) {
            return res.status(400).json({ error: 'Missing required fields: ticketId, feedback, triageResult' });
        }
        await (0, db_1.connectDB)();
        const ticket = await Ticket_1.default.findById(ticketId);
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
        const rule = await TriageRule_1.default.create({ ticketId, feedback, ruleText });
        return res.status(201).json({ rule });
    }
    catch (err) {
        console.error('POST /api/triage/feedback error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
router.post('/', POST);
exports.default = router;
