import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { connectDB } from '../lib/db';
import Ticket from '../models/Ticket';
import { triageMessage } from '../lib/triage';
dotenv.config({ path: '.env' });

interface CsvRow {
  message_id: string;
  received_at: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  body: string;
}

async function seed() {
  await connectDB();

  const csvPath = path.join(__dirname, '../../data/bw_onboarding_tickets.csv');
  const raw = fs.readFileSync(csvPath, 'utf-8');
  const rows: CsvRow[] = parse(raw, { columns: true, skip_empty_lines: true });

  if (rows.length === 0) {
    console.log('No rows found in CSV — nothing to import.');
    process.exit(0);
  }

  let inserted = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of rows) {
    const existing = await Ticket.findOne({ message_id: row.message_id });
    if (existing) {
      console.log(`skip  ${row.message_id} (already exists)`);
      skipped++;
      continue;
    }

    try {
      console.log(`triage ${row.message_id} …`);
      const triageResult = await triageMessage({
        sender_name: row.sender_name,
        sender_email: row.sender_email,
        subject: row.subject,
        body: row.body,
      });

      await Ticket.create({
        message_id: row.message_id,
        received_at: new Date(row.received_at),
        sender_name: row.sender_name,
        sender_email: row.sender_email,
        subject: row.subject,
        body: row.body,
        ...triageResult,
        status: 'pending',
      });

      console.log(`  ok   ${row.message_id} → ${triageResult.priority} / ${triageResult.category}`);
      inserted++;
    } catch (err) {
      console.error(`  fail ${row.message_id}:`, err);
      failed++;
    }
  }

  console.log(`\nDone. inserted=${inserted} skipped=${skipped} failed=${failed}`);
  process.exit(failed > 0 ? 1 : 0);
}

seed();
