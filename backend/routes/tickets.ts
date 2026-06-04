import { Router, Request, Response } from 'express';
import { connectDB } from '../lib/db';
import Ticket from '../models/Ticket';

const router = Router();

const PRIORITY_ORDER: Record<string, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export async function GET(req: Request, res: Response) {
  try {
    await connectDB();

    const status = req.query.status as string | undefined;
    const category = req.query.category as string | undefined;
    const assigned_to = req.query.assigned_to as string | undefined;

    const filter: Record<string, string> = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (assigned_to) filter.assigned_to = assigned_to;

    const tickets = await Ticket.find(filter).sort({ received_at: 1 }).lean();

    const sorted = tickets.sort(
      (a, b) =>
        (PRIORITY_ORDER[a.priority] ?? 4) - (PRIORITY_ORDER[b.priority] ?? 4) ||
        new Date(a.received_at).getTime() - new Date(b.received_at).getTime()
    );

    return res.status(200).json(sorted);
  } catch (err) {
    console.error('GET /api/tickets error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function PATCH(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const body = req.body;
    const { status, draft_reply, suggested_owner, assigned_to } = body;

    if (!status) {
      return res.status(400).json({ error: 'status is required' });
    }

    await connectDB();

    const update: Record<string, string | Date> = { status, updated_at: new Date() };
    if (draft_reply !== undefined) update.draft_reply = draft_reply;
    if (suggested_owner !== undefined) update.suggested_owner = suggested_owner;
    if (assigned_to !== undefined) update.assigned_to = assigned_to;

    const ticket = await Ticket.findByIdAndUpdate(id, update, { new: true, runValidators: true }).lean();

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    return res.status(200).json(ticket);
  } catch (err: any) {
    console.error('PATCH /api/tickets/:id error:', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message || 'Validation failed' });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function DELETE(req: Request, res: Response) {
  try {
    const { id } = req.params;

    await connectDB();

    const ticket = await Ticket.findByIdAndDelete(id);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('DELETE /api/tickets/:id error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

router.get('/', GET);
router.patch('/:id', PATCH);
router.delete('/:id', DELETE);

export default router;
