"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const sync_1 = require("csv-parse/sync");
const db_1 = require("../lib/db");
const Ticket_1 = __importDefault(require("../models/Ticket"));
const triage_1 = require("../lib/triage");
dotenv_1.default.config({ path: '.env' });
async function seed() {
    await (0, db_1.connectDB)();
    const csvPath = path_1.default.join(__dirname, '../../data/bw_onboarding_tickets.csv');
    const raw = fs_1.default.readFileSync(csvPath, 'utf-8');
    const rows = (0, sync_1.parse)(raw, { columns: true, skip_empty_lines: true });
    if (rows.length === 0) {
        console.log('No rows found in CSV — nothing to import.');
        process.exit(0);
    }
    let inserted = 0;
    let skipped = 0;
    let failed = 0;
    for (const row of rows) {
        const existing = await Ticket_1.default.findOne({ message_id: row.message_id });
        if (existing) {
            console.log(`skip  ${row.message_id} (already exists)`);
            skipped++;
            continue;
        }
        try {
            console.log(`triage ${row.message_id} …`);
            const triageResult = await (0, triage_1.triageMessage)({
                sender_name: row.sender_name,
                sender_email: row.sender_email,
                subject: row.subject,
                body: row.body,
            });
            await Ticket_1.default.create({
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
        }
        catch (err) {
            console.error(`  fail ${row.message_id}:`, err);
            failed++;
        }
    }
    console.log(`\nDone. inserted=${inserted} skipped=${skipped} failed=${failed}`);
    process.exit(failed > 0 ? 1 : 0);
}
seed();
