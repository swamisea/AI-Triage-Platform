"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
exports.PATCH = PATCH;
exports.DELETE = DELETE;
const express_1 = require("express");
const db_1 = require("../lib/db");
const Ticket_1 = __importDefault(require("../models/Ticket"));
const router = (0, express_1.Router)();
const PRIORITY_ORDER = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
};
async function GET(req, res) {
    try {
        await (0, db_1.connectDB)();
        const status = req.query.status;
        const category = req.query.category;
        const assigned_to = req.query.assigned_to;
        const filter = {};
        if (status)
            filter.status = status;
        if (category)
            filter.category = category;
        if (assigned_to)
            filter.assigned_to = assigned_to;
        const tickets = await Ticket_1.default.find(filter).sort({ received_at: 1 }).lean();
        const sorted = tickets.sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 4) - (PRIORITY_ORDER[b.priority] ?? 4) ||
            new Date(a.received_at).getTime() - new Date(b.received_at).getTime());
        return res.status(200).json(sorted);
    }
    catch (err) {
        console.error('GET /api/tickets error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
async function PATCH(req, res) {
    try {
        const { id } = req.params;
        const body = req.body;
        const { status, draft_reply, suggested_owner, assigned_to } = body;
        if (!status) {
            return res.status(400).json({ error: 'status is required' });
        }
        await (0, db_1.connectDB)();
        const update = { status, updated_at: new Date() };
        if (draft_reply !== undefined)
            update.draft_reply = draft_reply;
        if (suggested_owner !== undefined)
            update.suggested_owner = suggested_owner;
        if (assigned_to !== undefined)
            update.assigned_to = assigned_to;
        const ticket = await Ticket_1.default.findByIdAndUpdate(id, update, { new: true, runValidators: true }).lean();
        if (!ticket) {
            return res.status(404).json({ error: 'Ticket not found' });
        }
        return res.status(200).json(ticket);
    }
    catch (err) {
        console.error('PATCH /api/tickets/:id error:', err);
        if (err.name === 'ValidationError') {
            return res.status(400).json({ error: err.message || 'Validation failed' });
        }
        return res.status(500).json({ error: 'Internal server error' });
    }
}
async function DELETE(req, res) {
    try {
        const { id } = req.params;
        await (0, db_1.connectDB)();
        const ticket = await Ticket_1.default.findByIdAndDelete(id);
        if (!ticket) {
            return res.status(404).json({ error: 'Ticket not found' });
        }
        return res.status(200).json({ success: true });
    }
    catch (err) {
        console.error('DELETE /api/tickets/:id error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
router.get('/', GET);
router.patch('/:id', PATCH);
router.delete('/:id', DELETE);
exports.default = router;
