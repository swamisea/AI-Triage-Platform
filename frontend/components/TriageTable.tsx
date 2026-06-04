'use client';

import { useState } from 'react';
import { notifications } from '@mantine/notifications';
import type { Ticket } from './TriageCard';

interface TriageTableProps {
  tickets: Ticket[];
  onUpdate: (id: string, updates: Partial<Ticket>) => void;
}

const PRIORITY_ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;
const OWNER_OPTIONS = ['Onboarding Specialist', 'Technical Support', 'Manager', 'Wrong Team'];

function timeAgo(dateStr: string): string {
  const ms = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  if (Math.floor(hours / 24) === 1) return '1d';
  return `${Math.floor(hours / 24)}d`;
}

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

const AVATAR_COLORS: Record<string, { bg: string; color: string }> = {
  A: { bg: '#e8e3f8', color: '#5b46b0' },
  B: { bg: '#fde8e8', color: '#b03a3a' },
  C: { bg: '#e8f4fd', color: '#2b6fb0' },
  D: { bg: '#e8fdf0', color: '#2b8050' },
  E: { bg: '#fdf5e8', color: '#8c5e1a' },
  F: { bg: '#f8e8f8', color: '#8a3a8a' },
  G: { bg: '#e8fdf8', color: '#1a7a6e' },
  H: { bg: '#fdeee8', color: '#9c4a28' },
};

function avatarStyle(name: string) {
  const key = name[0]?.toUpperCase() ?? 'A';
  return AVATAR_COLORS[key] ?? { bg: '#e7e2d8', color: '#57534b' };
}

interface DataRowProps {
  ticket: Ticket;
  isExpanded: boolean;
  onExpand: () => void;
  onUpdate: (id: string, updates: Partial<Ticket>) => void;
}

function DataRow({ ticket, isExpanded, onExpand, onUpdate }: DataRowProps) {
  const [loading, setLoading] = useState(false);
  const isApproved = ticket.status === 'closed';
  const av = avatarStyle(ticket.sender_name);

  async function requeue() {
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const res = await fetch(`${apiUrl}/api/tickets/${ticket._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'pending' }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      onUpdate(ticket._id, updated);
      notifications.show({ message: 'Ticket returned to queue', color: 'blue', autoClose: 2500 });
    } catch {
      notifications.show({ message: 'Failed to re-queue ticket', color: 'red' });
    } finally {
      setLoading(false);
    }
  }

  function statusBadgeStyle(status: string) {
    if (status === 'in_progress') return { background: '#fff3bf', color: '#856404' };
    if (status === 'open') return { background: '#e7f5ff', color: '#004085' };
    return { background: '#f1f3f5', color: '#495057' };
  }

  function statusLabel(status: string) {
    return status === 'in_progress' ? 'In Progress' : status === 'open' ? 'Open' : 'Closed';
  }

  return (
    <tr
      className={`data-row${isExpanded ? ' is-expanded' : ''}${isApproved ? ' is-approved' : ''}`}
      onClick={() => {
        if (!isApproved) onExpand();
      }}
    >
      <td>
        <div className="requester-cell">
          <div className="avatar" style={{ background: av.bg, color: av.color }}>
            {initials(ticket.sender_name)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="requester-name">{ticket.sender_name}</div>
            <div className="requester-sub">{ticket.sender_email}</div>
          </div>
        </div>
      </td>
      <td className={`col-question${isApproved ? ' dimmed' : ''}`}>{ticket.subject}</td>
      <td className="col-category">{ticket.category}</td>
      <td className="col-category">{ticket.suggested_owner}</td>
      <td className="col-category" style={{ fontSize: '12px' }}>
        <span style={{ ...statusBadgeStyle(ticket.status), padding: '4px 8px', borderRadius: '3px', display: 'inline-block' }}>
          {statusLabel(ticket.status)}
        </span>
      </td>
      <td className="col-category" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
        {ticket.assigned_to || '—'}
      </td>
      <td className="col-age">{timeAgo(ticket.received_at)}</td>
      <td>
        {isApproved ? (
          <button
            className="btn btn-ghost"
            disabled={loading}
            onClick={(e) => { e.stopPropagation(); requeue(); }}
          >
            ↩ Re-queue
          </button>
        ) : (
          <button
            className="btn btn-approve"
            onClick={(e) => { e.stopPropagation(); onExpand(); }}
          >
            Review
          </button>
        )}
      </td>
    </tr>
  );
}

interface ExpandedRowProps {
  ticket: Ticket;
  onUpdate: (id: string, updates: Partial<Ticket>) => void;
  onCollapse: () => void;
}

const EMPLOYEE_NAMES = ['Sarah Johnson', 'Michael Chen', 'Emma Rodriguez'];

function ExpandedRow({ ticket, onUpdate, onCollapse }: ExpandedRowProps) {
  const [draft, setDraft] = useState(ticket.draft_reply);
  const [owner, setOwner] = useState(ticket.suggested_owner);
  const [status, setStatus] = useState(ticket.status);
  const [assigned, setAssigned] = useState(ticket.assigned_to || '');
  const [loading, setLoading] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [synthesizedRule, setSynthesizedRule] = useState<string | null>(null);

  async function patch(newStatus: string) {
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const res = await fetch(`${apiUrl}/api/tickets/${ticket._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, draft_reply: draft, suggested_owner: owner, assigned_to: assigned || null }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      onUpdate(ticket._id, updated);
      onCollapse();
      notifications.show({
        message: newStatus === 'approved' ? 'Reply approved and sent' : 'Ticket dismissed',
        color: 'teal',
        autoClose: 2500,
      });
    } catch {
      notifications.show({ message: 'Failed to update ticket', color: 'red' });
    } finally {
      setLoading(false);
    }
  }

  async function updateTicketStatus(newStatus: 'open' | 'in_progress' | 'closed') {
    setStatus(newStatus);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const res = await fetch(`${apiUrl}/api/tickets/${ticket._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, draft_reply: draft, suggested_owner: owner, assigned_to: assigned || null }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      onUpdate(ticket._id, updated);
      notifications.show({ message: `Status updated to ${newStatus}`, color: 'teal', autoClose: 2500 });
    } catch {
      notifications.show({ message: 'Failed to update status', color: 'red' });
      setStatus(ticket.status);
    }
  }

  async function updateAssignedTo(newAssigned: string) {
    setAssigned(newAssigned);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const res = await fetch(`${apiUrl}/api/tickets/${ticket._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: status, draft_reply: draft, suggested_owner: owner, assigned_to: newAssigned || null }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      onUpdate(ticket._id, updated);
      notifications.show({ message: 'Assignee updated', color: 'teal', autoClose: 2500 });
    } catch {
      notifications.show({ message: 'Failed to update assignee', color: 'red' });
      setAssigned(ticket.assigned_to || '');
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
      if (!res.ok) throw new Error();
      onUpdate(ticket._id, { _deleted: true } as Partial<Ticket>);
      onCollapse();
      notifications.show({ message: 'Ticket deleted', color: 'teal', autoClose: 2500 });
    } catch {
      notifications.show({ message: 'Failed to delete ticket', color: 'red' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <tr className="expand-row">
      <td colSpan={8}>
        <div style={{ borderTop: '1px solid var(--line-soft)', gridTemplateColumns: '1fr', gap: '20px', padding: '14px 20px 16px', display: 'grid' }}>
          <div>
            <div className="expand-row-label">Message</div>
            <div style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word', padding: '8px 12px', backgroundColor: 'var(--panel-2)', borderRadius: '4px', fontSize: '13px', lineHeight: '1.5', border: '1px solid var(--line)' }}>
              {ticket.body}
            </div>
          </div>
        </div>
        <div className="expand-inner">
          <div className="expand-meta">
            <div>
              <div className="expand-row-label">Signals</div>
              <div className="pills">
                {ticket.signals.map((s) => (
                  <span key={s} className="pill">{s}</span>
                ))}
              </div>
            </div>
            <div>
              <div className="expand-row-label">Reason</div>
              <div className="reason-text">"{ticket.priority_reason}"</div>
            </div>
            <div>
              <div className="expand-row-label">Status</div>
              <select
                className="owner-select"
                value={status}
                onChange={(e) => updateTicketStatus(e.target.value as 'open' | 'in_progress' | 'closed')}
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div>
              <div className="expand-row-label">Assigned to</div>
              <select
                className="owner-select"
                value={assigned}
                onChange={(e) => updateAssignedTo(e.target.value)}
              >
                <option value="">— Unassigned —</option>
                {EMPLOYEE_NAMES.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
            <div>
              <div className="expand-row-label">Route to</div>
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
          </div>

          <div className="draft-section">
            <div className="expand-row-label">Draft reply — click to edit</div>
            <textarea
              className="draft-textarea"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={5}
            />
            <div className="expand-actions">
              <button
                className="btn btn-approve"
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
              <button
                className="btn btn-ghost"
                disabled={loading}
                onClick={deleteTicket}
                style={{ color: '#e03131' }}
              >
                Delete
              </button>
              <button
                className="btn btn-ghost"
                style={{ marginLeft: 'auto', fontSize: 12 }}
                onClick={() => setFeedbackOpen((o) => !o)}
              >
                {feedbackOpen ? 'Cancel feedback' : 'Provide feedback'}
              </button>
            </div>

            {feedbackOpen && (
              <div className="feedback-block">
                {synthesizedRule ? (
                  <div className="feedback-rule">
                    <span className="expand-row-label">Rule learned:</span>
                    <span className="reason-text">{synthesizedRule}</span>
                  </div>
                ) : (
                  <>
                    <textarea
                      className="draft-textarea"
                      placeholder="Describe what went wrong (e.g. 'This should have gone to the legal team')"
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      rows={2}
                    />
                    <button
                      className="btn btn-approve"
                      style={{ marginTop: 6, alignSelf: 'flex-start' }}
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
                              triageResult: { category: ticket.category, priority: ticket.priority, suggested_owner: owner },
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
      </td>
    </tr>
  );
}

export default function TriageTable({ tickets, onUpdate }: TriageTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (tickets.length === 0) {
    return <div className="empty-state">Queue is clear ✓</div>;
  }

  const groups = PRIORITY_ORDER.map((p) => ({
    priority: p,
    rows: tickets.filter((t) => t.priority === p),
  })).filter((g) => g.rows.length > 0);

  return (
    <div className="table-wrap">
      <table className="triage-table">
        <thead>
          <tr>
            <th style={{ width: 220 }}>Requester</th>
            <th>Question</th>
            <th style={{ width: 160 }}>Category</th>
            <th style={{ width: 170 }}>Owner</th>
            <th style={{ width: 110 }}>Status</th>
            <th style={{ width: 120 }}>Assigned to</th>
            <th className="col-age" style={{ width: 64 }}>Age</th>
            <th style={{ width: 100 }}></th>
          </tr>
        </thead>
        <tbody>
          {groups.flatMap(({ priority, rows }) => {
            const groupHeader = (
              <tr key={`group-${priority}`} className="group-row">
                <td colSpan={8}>
                  <span className={`priority-chip ${priority.toLowerCase()}`}>
                    <span>●</span>
                    {priority.charAt(0) + priority.slice(1).toLowerCase()}
                  </span>
                  <span className="group-chip-count">{rows.length}</span>
                </td>
              </tr>
            );

            const dataRows = rows.flatMap((ticket) => {
              const isExpanded = expandedId === ticket._id;
              const isApproved = ticket.status === 'closed';

              const dataRow = (
                <DataRow
                  key={ticket._id}
                  ticket={ticket}
                  isExpanded={isExpanded}
                  onExpand={() => setExpandedId((prev) => (prev === ticket._id ? null : ticket._id))}
                  onUpdate={onUpdate}
                />
              );

              return isExpanded && !isApproved
                ? [
                    dataRow,
                    <ExpandedRow
                      key={`expand-${ticket._id}`}
                      ticket={ticket}
                      onUpdate={onUpdate}
                      onCollapse={() => setExpandedId(null)}
                    />,
                  ]
                : [dataRow];
            });

            return [groupHeader, ...dataRows];
          })}
        </tbody>
      </table>
    </div>
  );
}
