import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITicket extends Document {
  message_id: string;
  received_at: Date;
  sender_name: string;
  sender_email: string;
  subject: string;
  body: string;
  category: string;
  signals: string[];
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  priority_reason: string;
  suggested_owner: string;
  draft_reply: string;
  status: 'pending' | 'approved' | 'edited' | 'reassigned';
  created_at: Date;
  updated_at: Date;
}

const TicketSchema = new Schema<ITicket>(
  {
    message_id: { type: String, required: true, unique: true, index: true },
    received_at: { type: Date, required: true },
    sender_name: { type: String, required: true },
    sender_email: { type: String, required: true },
    subject: { type: String, required: true },
    body: { type: String, required: true },
    category: { type: String, required: true },
    signals: { type: [String], required: true },
    priority: {
      type: String,
      enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
      required: true,
    },
    priority_reason: { type: String, required: true },
    suggested_owner: { type: String, required: true },
    draft_reply: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'edited', 'reassigned'],
      default: 'pending',
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

const Ticket: Model<ITicket> =
  mongoose.models.Ticket ?? mongoose.model<ITicket>('Ticket', TicketSchema);

export default Ticket;
