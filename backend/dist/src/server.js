"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
require("dotenv/config");
const db_1 = require("../lib/db");
const tickets_triage_1 = require("../routes/tickets-triage");
const triage_feedback_1 = require("../routes/triage-feedback");
const tickets_1 = require("../routes/tickets");
const rules_1 = require("../routes/rules");
const auth_1 = require("../routes/auth");
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
const PORT = process.env.PORT || 3001;
// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});
// Database connection
(0, db_1.connectDB)()
    .then(() => {
    console.log('MongoDB connected');
})
    .catch((err) => {
    console.error('MongoDB connection failed:', err);
});
// API Routes
app.post('/api/auth/login', auth_1.POST);
app.post('/api/tickets/triage', tickets_triage_1.POST);
app.post('/api/triage/feedback', triage_feedback_1.POST);
app.get('/api/tickets', tickets_1.GET);
app.patch('/api/tickets/:id', tickets_1.PATCH);
app.delete('/api/tickets/:id', tickets_1.DELETE);
app.get('/api/triage/rules', rules_1.GET);
app.post('/api/triage/rules', rules_1.POST);
app.patch('/api/triage/rules/:id', rules_1.PATCH);
app.delete('/api/triage/rules/:id', rules_1.DELETE);
app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
});
