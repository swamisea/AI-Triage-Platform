import { Router, Request, Response } from 'express';
import { connectDB } from '../lib/db';
import Ticket from '../models/Ticket';
import { triageMessage } from '../lib/triage';

const router = Router();

export async function POST(req: Request, res: Response) {
  try {
    const body = req.body;
    const { message_id, received_at, sender_name, sender_email, subject, body: messageBody } = body;

    if (!message_id || !received_at || !sender_name || !sender_email || !subject || !messageBody) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const triageResult = await triageMessage({ sender_name, sender_email, subject, body: messageBody });

    await connectDB();

    const ticket = await Ticket.create({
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
  } catch (err) {
    console.error('POST /api/tickets/triage error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

router.post('/', POST);

export default router;
