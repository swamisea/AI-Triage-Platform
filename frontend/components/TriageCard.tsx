'use client';

import { useState } from 'react';
import { notifications } from '@mantine/notifications';

export interface Ticket {
  _id: string;
  message_id: string;
  received_at: string;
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
  status: 'pending' | 'approved' | 'edited' | 'reassigned' | 'deleted';
}

interface TriageCardProps {
  ticket: Ticket;
  expanded: boolean;
  onToggle: () => void;
  onUpdate: (id: string, updates: Partial<Ticket>) => void;
}

const OWNER_OPTIONS = ['Onboarding Specialist', 'Technical Support', 'Manager', 'Wrong Team'];

function timeAgo(dateStr: string): string {
  const ms = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  if (Math.floor(hours / 24) === 1) return 'Yesterday';
  return `${Math.floor(hours / 24)}d ago`;
}

function priorityLabel(p: string): string {
  return p.charAt(0) + p.slice(1).toLowerCase();
}

export default function TriageCard({ ticket, expanded, onToggle, onUpdate }: TriageCardProps) {
  const [draft, setDraft] = useState(ticket.draft_reply);
  const [owner, setOwner] = useState(ticket.suggested_owner);
  const [loading, setLoading] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [synthesizedRule, setSynthesizedRule] = useState<string | null>(null);

  const isPending = ticket.status === 'pending';
  const pClass = ticket.priority.toLowerCase();

  async function patch(status: string) {
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const res = await fetch(`${apiUrl}/api/tickets/${ticket._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, draft_reply: draft, suggested_owner: owner }),
      });
      if (!res.ok) throw new Error('Update failed');
      const updated = await res.json();
      onUpdate(ticket._id, updated);
      notifications.show({ message: `Ticket ${status}`, color: 'teal', autoClose: 2500 });
    } catch {
      notifications.show({ message: 'Failed to update ticket', color: 'red' });
    } finally {
      setLoading(false);
    }
  }

  async function deleteTicket() {
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const res = await fetch(`${apiUrl}/api/tickets/${ticket._id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Delete failed');
      // Notify parent with deleted flag so it can remove the card
      onUpdate(ticket._id, { status: 'deleted' } as Partial<Ticket>);
      notifications.show({ message: 'Ticket deleted', color: 'teal', autoClose: 2500 });
    } catch {
      notifications.show({ message: 'Failed to delete ticket', color: 'red' });
    } finally {
      setLoading(false);
    }
  }

  // Approved / resolved — collapse to dim row
  if (!isPending) {
    return (
      <div className="approved-card">
        <div className="approved-row">
          <div className="approved-left">
            <div className="check-circle">✓</div>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              <span className={`badge badge-${pClass}`} style={{ marginRight: 5 }}>
                {priorityLabel(ticket.priority)}
              </span>
              {ticket.category} · {ticket.sender_name} — {ticket.sender_email}
            </span>
          </div>
          <span className="summary-time">{timeAgo(ticket.received_at)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`card priority-${pClass}${expanded ? ' expanded' : ''}`}>
      {/* Collapsed summary row */}
      <div className="card-summary" onClick={onToggle}>
        <div className="summary-badges">
          <span className={`badge badge-${pClass}`}>{priorityLabel(ticket.priority)}</span>
          <span className="badge badge-cat">{ticket.category}</span>
        </div>
        <div className="summary-info">
          <div className="summary-sender">{ticket.sender_name} — {ticket.sender_email}</div>
          <div className="summary-subject">&ldquo;{ticket.subject}&rdquo;</div>
        </div>
        <span className="summary-time">{timeAgo(ticket.received_at)}</span>
        <span className="chevron">&#9660;</span>
      </div>

      {/* Expanded detail */}
      <div className="card-detail">
        <div className="detail-inner">
          {/* Message body */}
          <div className="meta-row">
            <span className="meta-key">Message</span>
            <div style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word', padding: '8px 12px', backgroundColor: 'var(--panel-2)', borderRadius: '4px', fontSize: '13px', lineHeight: '1.5' }}>
              {ticket.body}
            </div>
          </div>

          {/* Signals */}
          <div className="meta-row">
            <span className="meta-key">Signals</span>
            <div className="pills">
              {ticket.signals.map((s) => (
                <span key={s} className="pill">{s}</span>
              ))}
            </div>
          </div>

          {/* Reason */}
          <div className="meta-row">
            <span className="meta-key">Reason</span>
            <span className="reason-text">&ldquo;{ticket.priority_reason}&rdquo;</span>
          </div>

          {/* Route to */}
          <div className="meta-row">
            <span className="meta-key">Route to</span>
            <select
              className="owner-select"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
            >
              {OWNER_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          {/* Draft reply — inline editable */}
          <div className="draft-block">
            <div className="draft-label">Draft reply — click to edit</div>
            <textarea
              className="draft-text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={4}
            />
          </div>

          {/* Actions */}
          <div className="card-actions">
            <button
              className="btn btn-approve btn-sm"
              disabled={loading}
              onClick={() => patch('approved')}
            >
              ✓ Approve &amp; send
            </button>
            <button
              className="btn btn-ghost"
              disabled={loading}
              onClick={() => patch('approved')}
            >
              Dismiss
            </button>
            {isPending && (
              <button
                className="btn btn-ghost"
                disabled={loading}
                onClick={deleteTicket}
                style={{ color: '#e03131' }}
              >
                Delete
              </button>
            )}
            <button
              className="btn btn-ghost"
              style={{ marginLeft: 'auto', fontSize: 12 }}
              onClick={() => setFeedbackOpen((o) => !o)}
            >
              {feedbackOpen ? 'Cancel feedback' : 'Provide feedback'}
            </button>
          </div>

          {/* Feedback form */}
          {feedbackOpen && (
            <div className="feedback-block">
              {synthesizedRule ? (
                <div className="feedback-rule">
                  <span className="meta-key">Rule learned:</span>
                  <span className="reason-text">{synthesizedRule}</span>
                </div>
              ) : (
                <>
                  <textarea
                    className="draft-text"
                    placeholder="Describe what went wrong (e.g. 'This should have gone to the legal team')"
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    rows={2}
                  />
                  <button
                    className="btn btn-approve btn-sm"
                    style={{ marginTop: 6 }}
                    disabled={feedbackLoading || !feedbackText.trim()}
                    onClick={async () => {
                      setFeedbackLoading(true);
                      try {
                        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
                        const res = await fetch(`${apiUrl}/api/triage/feedback`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            ticketId: ticket._id,
                            feedback: feedbackText,
                            triageResult: {
                              category: ticket.category,
                              priority: ticket.priority,
                              suggested_owner: owner,
                            },
                          }),
                        });
                        if (!res.ok) throw new Error('Feedback failed');
                        const data = await res.json();
                        setSynthesizedRule(data.rule.ruleText);
                        notifications.show({ message: 'Rule synthesized and saved', color: 'teal', autoClose: 3000 });
                      } catch {
                        notifications.show({ message: 'Failed to submit feedback', color: 'red' });
                      } finally {
                        setFeedbackLoading(false);
                      }
                    }}
                  >
                    {feedbackLoading ? 'Synthesizing…' : 'Submit feedback'}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
