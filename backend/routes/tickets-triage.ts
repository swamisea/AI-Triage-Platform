import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { connectDB } from '../lib/db';
import Ticket from '../models/Ticket';
import { triageMessage } from '../lib/triage';

const router = Router();

interface User {
  id: string;
  fullName: string;
  title: string;
}

function loadUsers(): User[] {
  try {
    const usersDir = path.join(__dirname, '..', '..', '..', 'backend', 'users');
    const files = fs.readdirSync(usersDir).filter(f => f.endsWith('.json'));
    const users: User[] = [];

    files.forEach(file => {
      const filePath = path.join(usersDir, file);
      const content = fs.readFileSync(filePath, 'utf-8');
      users.push(JSON.parse(content));
    });

    return users;
  } catch (error) {
    console.error('Error loading users:', error);
    return [];
  }
}

async function getAutoAssignSpecialist(): Promise<string> {
  const users = loadUsers();
  const specialists = users.filter(u => u.title === 'Operations Specialist');

  if (specialists.length === 0) return '';

  const ticketCounts = await Promise.all(
    specialists.map(async spec => ({
      fullName: spec.fullName,
      count: await Ticket.countDocuments({ assigned_to: spec.fullName })
    }))
  );

  ticketCounts.sort((a, b) => {
    if (a.count !== b.count) return a.count - b.count;
    return a.fullName.localeCompare(b.fullName);
  });

  return ticketCounts[0].fullName;
}

export async function POST(req: Request, res: Response) {
  try {
    const body = req.body;
    const { message_id, received_at, sender_name, sender_email, subject, body: messageBody } = body;

    if (!message_id || !received_at || !sender_name || !sender_email || !subject || !messageBody) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const triageResult = await triageMessage({ sender_name, sender_email, subject, body: messageBody });

    await connectDB();

    const assigned_to = await getAutoAssignSpecialist();

    const ticket = await Ticket.create({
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
  } catch (err) {
    console.error('POST /api/tickets/triage error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

router.post('/', POST);

export default router;
