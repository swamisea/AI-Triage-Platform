import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { connectDB } from '../lib/db';
import { POST as ticketsPOST } from '../routes/tickets-triage';
import { POST as feedbackPOST } from '../routes/triage-feedback';
import { GET as ticketsGET, PATCH as ticketsPATCH, DELETE as ticketsDELETE } from '../routes/tickets';
import { GET as rulesGET, POST as rulesPOST, PATCH as rulesPATCH, DELETE as rulesDELETE } from '../routes/rules';
import { POST as loginPOST } from '../routes/auth';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Database connection
connectDB()
  .then(() => {
    console.log('MongoDB connected');
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err);
  });

// API Routes
app.post('/api/auth/login', loginPOST);
app.post('/api/tickets/triage', ticketsPOST);
app.post('/api/triage/feedback', feedbackPOST);
app.get('/api/tickets', ticketsGET);
app.patch('/api/tickets/:id', ticketsPATCH);
app.delete('/api/tickets/:id', ticketsDELETE);
app.get('/api/triage/rules', rulesGET);
app.post('/api/triage/rules', rulesPOST);
app.patch('/api/triage/rules/:id', rulesPATCH);
app.delete('/api/triage/rules/:id', rulesDELETE);

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
