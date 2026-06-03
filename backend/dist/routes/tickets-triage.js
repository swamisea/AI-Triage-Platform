"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = POST;
const express_1 = require("express");
const db_1 = require("../lib/db");
const Ticket_1 = __importDefault(require("../models/Ticket"));
const triage_1 = require("../lib/triage");
const router = (0, express_1.Router)();
async function POST(req, res) {
    try {
        const body = req.body;
        const { message_id, received_at, sender_name, sender_email, subject, body: messageBody } = body;
        if (!message_id || !received_at || !sender_name || !sender_email || !subject || !messageBody) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const triageResult = await (0, triage_1.triageMessage)({ sender_name, sender_email, subject, body: messageBody });
        await (0, db_1.connectDB)();
        const ticket = await Ticket_1.default.create({
            message_id,
            received_at: new Date(received_at),
            sender_name,
            sender_email,
            subject,
            body: messageBody,
            ...triageResult,
            status: 'pending',
        });
        return res.status(201).json(ticket);
    }
    catch (err) {
        console.error('POST /api/tickets/triage error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
router.post('/', POST);
exports.default = router;
