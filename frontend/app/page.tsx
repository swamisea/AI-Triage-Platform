'use client';

import { useEffect, useState } from 'react';
import { useDisclosure } from '@mantine/hooks';
import type { Ticket } from '@/components/TriageCard';
import TriageTable from '@/components/TriageTable';
import NewTicketModal from '@/components/NewTicketModal';
import RulesModal from '@/components/RulesModal';

const PRIORITY_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
type QueueView = 'all' | 'pending' | 'approved';

export default function Home() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [queueView, setQueueView] = useState<QueueView>('pending');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [opened, { open, close }] = useDisclosure(false);
  const [rulesOpened, { open: openRules, close: closeRules }] = useDisclosure(false);
  const [rules, setRules] = useState<Array<{ _id: string; ruleText: string; feedback: string; createdAt: string }>>([]);
  const [rulesLoading, setRulesLoading] = useState(false);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    fetch(`${apiUrl}/api/tickets`)
      .then((r) => r.json())
      .then((data) => setTickets(Array.isArray(data) ? data : []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  async function fetchRules() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    setRulesLoading(true);
    try {
      const response = await fetch(`${apiUrl}/api/triage/rules`);
      const data = await response.json();
      setRules(Array.isArray(data) ? data : []);
      openRules();
    } catch (error) {
      console.error('Failed to fetch rules:', error);
    } finally {
      setRulesLoading(false);
    }
  }

  function handleUpdate(id: string, updates: Partial<Ticket>) {
    // If the update indicates a deletion (status: 'deleted'), remove the ticket from the list
    if (updates.status === 'deleted') {
      setTickets((prev) => prev.filter((t) => t._id !== id));
    } else {
      setTickets((prev) => prev.map((t) => (t._id === id ? { ...t, ...updates } : t)));
    }
  }

  function handleCreated(ticket: Ticket) {
    setTickets((prev) => [ticket, ...prev]);
  }

  const pending  = tickets.filter((t) => t.status === 'pending');
  const approved = tickets.filter((t) => t.status !== 'pending');

  const priCounts: Record<string, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  pending.forEach((t) => { priCounts[t.priority] = (priCounts[t.priority] ?? 0) + 1; });

  const catCounts: Record<string, number> = {};
  tickets.forEach((t) => { catCounts[t.category] = (catCounts[t.category] ?? 0) + 1; });
  const categories = Object.keys(catCounts).sort();

  const base = queueView === 'pending' ? pending : queueView === 'approved' ? approved : tickets;
  const visible = base
    .filter((t) => !filterPriority || t.priority === filterPriority)
    .filter((t) => !filterCategory || t.category === filterCategory)
    .sort(
      (a, b) =>
        (PRIORITY_ORDER[a.priority] ?? 4) - (PRIORITY_ORDER[b.priority] ?? 4) ||
        new Date(a.received_at).getTime() - new Date(b.received_at).getTime()
    );

  const mainTitle =
    queueView === 'all' ? 'All tickets' : queueView === 'pending' ? 'Pending' : 'Approved';

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">bw / triage</div>

        <div className="sidebar-group">
          <div className="sidebar-section-label">Queue</div>
          <div
            className={`sidebar-item${queueView === 'all' ? ' active' : ''}`}
            onClick={() => { setQueueView('all'); setFilterPriority(''); setFilterCategory(''); }}
          >
            All tickets
            <span className="sidebar-count">{tickets.length}</span>
          </div>
          <div
            className={`sidebar-item${queueView === 'pending' ? ' active' : ''}`}
            onClick={() => { setQueueView('pending'); setFilterPriority(''); setFilterCategory(''); }}
          >
            Pending
            <span className={`sidebar-count${pending.length > 0 ? ' urgent' : ''}`}>
              {pending.length}
            </span>
          </div>
          <div
            className={`sidebar-item${queueView === 'approved' ? ' active' : ''}`}
            onClick={() => { setQueueView('approved'); setFilterPriority(''); setFilterCategory(''); }}
          >
            Approved
            <span className="sidebar-count">{approved.length}</span>
          </div>
        </div>

        <div className="sidebar-group">
          <div className="sidebar-section-label">Priority</div>
          {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((p) => (
            <div
              key={p}
              className={`sidebar-item${filterPriority === p ? ' active' : ''}`}
              onClick={() => setFilterPriority((prev) => (prev === p ? '' : p))}
            >
              {p.charAt(0) + p.slice(1).toLowerCase()}
              <span className={`sidebar-count${p === 'CRITICAL' && priCounts[p] > 0 ? ' urgent' : ''}`}>
                {priCounts[p] ?? 0}
              </span>
            </div>
          ))}
        </div>

        {categories.length > 0 && (
          <div className="sidebar-group">
            <div className="sidebar-section-label">Category</div>
            {categories.map((cat) => (
              <div
                key={cat}
                className={`sidebar-item${filterCategory === cat ? ' active' : ''}`}
                onClick={() => setFilterCategory((prev) => (prev === cat ? '' : cat))}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
                  {cat}
                </span>
                <span className="sidebar-count">{catCounts[cat] ?? 0}</span>
              </div>
            ))}
          </div>
        )}
      </aside>

      {/* Main */}
      <div className="main">
        <div className="main-header">
          <div className="main-title">
            {mainTitle}
            <span className="main-title-count">· {visible.length}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="btn btn-primary"
              onClick={fetchRules}
              disabled={rulesLoading}
            >
              Rules
            </button>
            <button className="btn btn-primary" onClick={open}>
              + New ticket
            </button>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading…</div>
        ) : (
          <TriageTable tickets={visible} onUpdate={handleUpdate} />
        )}
      </div>

      <RulesModal opened={rulesOpened} onClose={closeRules} rules={rules} />
      <NewTicketModal opened={opened} onClose={close} onCreated={handleCreated} />
    </div>
  );
}
