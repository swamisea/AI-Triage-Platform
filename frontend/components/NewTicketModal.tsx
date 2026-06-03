'use client';

import { useState } from 'react';
import { notifications } from '@mantine/notifications';
import type { Ticket } from './TriageCard';

interface NewTicketModalProps {
  opened: boolean;
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}

const EMPTY = { message_id: '', received_at: '', sender_name: '', sender_email: '', subject: '', body: '' };

export default function NewTicketModal({ opened, onClose, onCreated }: NewTicketModalProps) {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function set(field: keyof typeof EMPTY) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const res = await fetch(`${apiUrl}/api/tickets/triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? 'Triage failed');
        return;
      }
      const ticket: Ticket = await res.json();
      onCreated(ticket);
      setForm(EMPTY);
      onClose();
      notifications.show({ message: 'Ticket triaged and added to queue', color: 'teal', autoClose: 3000 });
    } catch {
      setError('Network error — please try again');
    } finally {
      setLoading(false);
    }
  }

  if (!opened) return null;

  return (
    <div
      className="modal-backdrop open"
      onClick={(e) => { if (!loading && e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">New ticket</div>
          <button className="modal-close" onClick={onClose} disabled={loading}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group no-mb">
              <label className="form-label">Message ID</label>
              <input type="text" className="form-input" required placeholder="MSG-026" value={form.message_id} onChange={set('message_id')} />
            </div>
            <div className="form-group no-mb">
              <label className="form-label">Received at</label>
              <input type="datetime-local" className="form-input" required value={form.received_at} onChange={set('received_at')} />
            </div>
          </div>

          <div className="form-grid" style={{ marginTop: 10 }}>
            <div className="form-group no-mb">
              <label className="form-label">Sender name</label>
              <input type="text" className="form-input" required placeholder="Jane Smith" value={form.sender_name} onChange={set('sender_name')} />
            </div>
            <div className="form-group no-mb">
              <label className="form-label">Sender email</label>
              <input type="email" className="form-input" required placeholder="jane@school.com" value={form.sender_email} onChange={set('sender_email')} />
            </div>
          </div>

          <div className="form-group" style={{ marginTop: 10 }}>
            <label className="form-label">Subject</label>
            <input type="text" className="form-input" required placeholder="Can't access my account" value={form.subject} onChange={set('subject')} />
          </div>

          <div className="form-group">
            <label className="form-label">Message body</label>
            <textarea className="form-input" required placeholder="Paste the full message here…" value={form.body} onChange={set('body')} />
          </div>

          {error && <div className="modal-error">{error}</div>}

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose} disabled={loading}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <>Triaging<span className="loading-dots" /></> : 'Triage message'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
