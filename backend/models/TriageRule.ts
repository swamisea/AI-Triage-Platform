import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITriageRule extends Document {
  ticketId: mongoose.Types.ObjectId;
  feedback: string;
  ruleText: string;
  createdAt: Date;
  updatedAt: Date;
}

const TriageRuleSchema = new Schema<ITriageRule>(
  {
    ticketId: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
    feedback: { type: String, required: true },
    ruleText: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

TriageRuleSchema.index({ createdAt: 1 });

const TriageRule: Model<ITriageRule> =
  mongoose.models.TriageRule ?? mongoose.model<ITriageRule>('TriageRule', TriageRuleSchema);

export default TriageRule;
