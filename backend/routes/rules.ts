import { Request, Response } from 'express';
import { connectDB } from '../lib/db';
import TriageRule from '../models/TriageRule';
import mongoose from 'mongoose';

export async function GET(req: Request, res: Response) {
  try {
    await connectDB();

    const rules = await TriageRule.find({})
      .sort({ createdAt: -1 })
      .select('_id ruleText feedback createdAt')
      .lean();

    return res.status(200).json(rules);
  } catch (err) {
    console.error('GET /api/triage/rules error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function POST(req: Request, res: Response) {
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
    if (ticketId && !mongoose.Types.ObjectId.isValid(ticketId)) {
      return res.status(400).json({ error: 'ticketId must be a valid MongoDB ObjectId' });
    }

    await connectDB();

    const rule = await TriageRule.create({
      ruleText: ruleText.trim(),
      feedback: feedback.trim(),
      ticketId: ticketId || new mongoose.Types.ObjectId(),
    });

    return res.status(201).json({
      _id: rule._id,
      ruleText: rule.ruleText,
      feedback: rule.feedback,
      createdAt: rule.createdAt,
    });
  } catch (err) {
    console.error('POST /api/triage/rules error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function PATCH(req: Request, res: Response) {
  try {
    await connectDB();

    const { id } = req.params;
    const { ruleText, feedback } = req.body;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid rule ID' });
    }

    // Validate provided fields are non-empty strings (skip validation for missing fields)
    const updates: Record<string, string> = {};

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

    const rule = await TriageRule.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    ).select('_id ruleText feedback createdAt updatedAt');

    if (!rule) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    return res.status(200).json(rule);
  } catch (err) {
    console.error('PATCH /api/triage/rules/:id error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function DELETE(req: Request, res: Response) {
  try {
    await connectDB();

    const { id } = req.params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    const result = await TriageRule.findByIdAndDelete(id);

    if (!result) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    return res.status(200).json({ success: true, message: 'Rule deleted' });
  } catch (err) {
    console.error('DELETE /api/triage/rules/:id error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
