"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
exports.POST = POST;
exports.PATCH = PATCH;
exports.DELETE = DELETE;
const db_1 = require("../lib/db");
const TriageRule_1 = __importDefault(require("../models/TriageRule"));
const mongoose_1 = __importDefault(require("mongoose"));
async function GET(req, res) {
    try {
        await (0, db_1.connectDB)();
        const rules = await TriageRule_1.default.find({})
            .sort({ createdAt: -1 })
            .select('_id ruleText feedback createdAt')
            .lean();
        return res.status(200).json(rules);
    }
    catch (err) {
        console.error('GET /api/triage/rules error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
async function POST(req, res) {
    try {
        const { ruleText, feedback, ticketId } = req.body;
        // Validate both fields are non-empty strings
        if (!ruleText || typeof ruleText !== 'string' || ruleText.trim() === '') {
            return res.status(400).json({ error: 'ruleText is required and must be a non-empty string' });
        }
        if (!feedback || typeof feedback !== 'string' || feedback.trim() === '') {
            return res.status(400).json({ error: 'feedback is required and must be a non-empty string' });
        }
        // Validate ticketId if provided
        if (ticketId && !mongoose_1.default.Types.ObjectId.isValid(ticketId)) {
            return res.status(400).json({ error: 'ticketId must be a valid MongoDB ObjectId' });
        }
        await (0, db_1.connectDB)();
        const rule = await TriageRule_1.default.create({
            ruleText: ruleText.trim(),
            feedback: feedback.trim(),
            ticketId: ticketId || new mongoose_1.default.Types.ObjectId(),
        });
        return res.status(201).json({
            _id: rule._id,
            ruleText: rule.ruleText,
            feedback: rule.feedback,
            createdAt: rule.createdAt,
        });
    }
    catch (err) {
        console.error('POST /api/triage/rules error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
async function PATCH(req, res) {
    try {
        await (0, db_1.connectDB)();
        const { id } = req.params;
        const { ruleText, feedback } = req.body;
        // Validate ObjectId
        if (!mongoose_1.default.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid rule ID' });
        }
        // Validate provided fields are non-empty strings (skip validation for missing fields)
        const updates = {};
        if (ruleText !== undefined) {
            if (typeof ruleText !== 'string' || ruleText.trim() === '') {
                return res.status(400).json({ error: 'ruleText must be a non-empty string' });
            }
            updates.ruleText = ruleText;
        }
        if (feedback !== undefined) {
            if (typeof feedback !== 'string' || feedback.trim() === '') {
                return res.status(400).json({ error: 'feedback must be a non-empty string' });
            }
            updates.feedback = feedback;
        }
        // Return 400 if no valid fields to update
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'At least one valid field (ruleText or feedback) must be provided' });
        }
        const rule = await TriageRule_1.default.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).select('_id ruleText feedback createdAt updatedAt');
        if (!rule) {
            return res.status(404).json({ error: 'Rule not found' });
        }
        return res.status(200).json(rule);
    }
    catch (err) {
        console.error('PATCH /api/triage/rules/:id error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
async function DELETE(req, res) {
    try {
        await (0, db_1.connectDB)();
        const { id } = req.params;
        // Validate ObjectId format
        if (!mongoose_1.default.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ error: 'Rule not found' });
        }
        const result = await TriageRule_1.default.findByIdAndDelete(id);
        if (!result) {
            return res.status(404).json({ error: 'Rule not found' });
        }
        return res.status(200).json({ success: true, message: 'Rule deleted' });
    }
    catch (err) {
        console.error('DELETE /api/triage/rules/:id error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
