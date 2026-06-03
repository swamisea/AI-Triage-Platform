import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { connectDB } from '../lib/db';
import { POST as triageTicketsPOST } from '../routes/tickets-triage';
import { POST as feedbackPOST } from '../routes/triage-feedback';
import { GET as ticketsGET, PATCH as ticketsPATCH } from '../routes/tickets';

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
app.post('/api/tickets/triage', triageTicketsPOST);
app.post('/api/triage/feedback', feedbackPOST);
app.get('/api/tickets', ticketsGET);
app.patch('/api/tickets/:id', ticketsPATCH);

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
