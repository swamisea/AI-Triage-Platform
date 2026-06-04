"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = POST;
const express_1 = require("express");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const db_1 = require("../lib/db");
const Ticket_1 = __importDefault(require("../models/Ticket"));
const triage_1 = require("../lib/triage");
const router = (0, express_1.Router)();
function loadUsers() {
    try {
        const usersDir = path_1.default.join(__dirname, '..', '..', '..', 'backend', 'users');
        const files = fs_1.default.readdirSync(usersDir).filter(f => f.endsWith('.json'));
        const users = [];
        files.forEach(file => {
            const filePath = path_1.default.join(usersDir, file);
            const content = fs_1.default.readFileSync(filePath, 'utf-8');
            users.push(JSON.parse(content));
        });
        return users;
    }
    catch (error) {
        console.error('Error loading users:', error);
        return [];
    }
}
async function getAutoAssignSpecialist() {
    const users = loadUsers();
    const specialists = users.filter(u => u.title === 'Operations Specialist');
    if (specialists.length === 0)
        return '';
    const ticketCounts = await Promise.all(specialists.map(async (spec) => ({
        fullName: spec.fullName,
        count: await Ticket_1.default.countDocuments({ assigned_to: spec.fullName })
    })));
    ticketCounts.sort((a, b) => {
        if (a.count !== b.count)
            return a.count - b.count;
        return a.fullName.localeCompare(b.fullName);
    });
    return ticketCounts[0].fullName;
}
async function POST(req, res) {
    try {
        const body = req.body;
        const { message_id, received_at, sender_name, sender_email, subject, body: messageBody } = body;
        if (!message_id || !received_at || !sender_name || !sender_email || !subject || !messageBody) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const triageResult = await (0, triage_1.triageMessage)({ sender_name, sender_email, subject, body: messageBody });
        await (0, db_1.connectDB)();
        const assigned_to = await getAutoAssignSpecialist();
        const ticket = await Ticket_1.default.create({
            message_id,
            received_at: new Date(received_at),
            sender_name,
            sender_email,
            subject,
            body: messageBody,
            ...triageResult,
            status: 'open',
            assigned_to,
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
