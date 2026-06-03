'use client';

import { useMemo, useState } from 'react';

interface Rule {
  _id: string;
  ruleText: string;
  feedback: string;
  createdAt: string;
}

interface RulesModalProps {
  opened: boolean;
  onClose: () => void;
  rules: Rule[];
}

interface Toast {
  message: string;
  type: 'error' | 'success';
  id: string;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

export default function RulesModal({ opened, onClose, rules: externalRules }: RulesModalProps) {
  const [localRules, setLocalRules] = useState<Rule[]>(externalRules);
  const [newRuleText, setNewRuleText] = useState('');
  const [newFeedback, setNewFeedback] = useState('');
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [editRuleText, setEditRuleText] = useState('');
  const [editFeedback, setEditFeedback] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Sync external rules when they change
  useMemo(() => {
    setLocalRules(externalRules);
  }, [externalRules]);

  const sortedRules = useMemo(() => {
    return [...localRules].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [localRules]);

  const showToast = (message: string, type: 'error' | 'success') => {
    const id = Math.random().toString();
    setToasts((prev) => [...prev, { message, type, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const handleAddRule = async () => {
    if (!newRuleText.trim() || !newFeedback.trim()) {
      showToast('Please fill in both fields', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/api/triage/rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ruleText: newRuleText.trim(),
          feedback: newFeedback.trim(),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        showToast(error.error || 'Failed to add rule', 'error');
        return;
      }

      const newRule = await response.json();
      setLocalRules((prev) => [newRule, ...prev]);
      setNewRuleText('');
      setNewFeedback('');
      showToast('Rule added successfully', 'success');
    } catch (err) {
      console.error('Error adding rule:', err);
      showToast('Network error: failed to add rule', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartEdit = (rule: Rule) => {
    setEditingRuleId(rule._id);
    setEditRuleText(rule.ruleText);
    setEditFeedback(rule.feedback);
  };

  const handleCancelEdit = () => {
    setEditingRuleId(null);
    setEditRuleText('');
    setEditFeedback('');
  };

  const handleSaveEdit = async () => {
    if (!editRuleText.trim() || !editFeedback.trim()) {
      showToast('Please fill in both fields', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/api/triage/rules/${editingRuleId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ruleText: editRuleText.trim(),
          feedback: editFeedback.trim(),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        showToast(error.error || 'Failed to update rule', 'error');
        return;
      }

      const updatedRule = await response.json();
      setLocalRules((prev) =>
        prev.map((r) => (r._id === editingRuleId ? updatedRule : r))
      );
      setEditingRuleId(null);
      setEditRuleText('');
      setEditFeedback('');
      showToast('Rule updated successfully', 'success');
    } catch (err) {
      console.error('Error updating rule:', err);
      showToast('Network error: failed to update rule', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!confirm('Are you sure you want to delete this rule?')) {
      return;
    }

    setIsLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/api/triage/rules/${ruleId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        showToast(error.error || 'Failed to delete rule', 'error');
        return;
      }

      setLocalRules((prev) => prev.filter((r) => r._id !== ruleId));
      showToast('Rule deleted successfully', 'success');
    } catch (err) {
      console.error('Error deleting rule:', err);
      showToast('Network error: failed to delete rule', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  if (!opened) return null;

  return (
    <div
      className="modal-backdrop open"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal" style={{ maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <div className="modal-title">Triage Rules</div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', marginBottom: '18px' }}>
          {sortedRules.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--ink-4)', padding: '40px 20px', fontSize: '13px' }}>
              No rules created yet
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {sortedRules.map((rule) => (
                <div key={rule._id} data-testid={`rule-card-${rule._id}`}>
                  {editingRuleId === rule._id ? (
                    // Edit mode
                    <div
                      style={{
                        padding: '12px',
                        border: '1px solid var(--line)',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--panel-2)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <input
                        type="text"
                        value={editRuleText}
                        onChange={(e) => setEditRuleText(e.target.value)}
                        placeholder="Enter rule..."
                        disabled={isLoading}
                        style={{
                          padding: '8px',
                          border: '1px solid var(--line)',
                          borderRadius: 'var(--radius-xs)',
                          fontSize: '13px',
                          fontFamily: 'inherit',
                          color: 'var(--ink)',
                          backgroundColor: 'var(--panel)',
                          opacity: isLoading ? 0.6 : 1,
                          cursor: isLoading ? 'not-allowed' : 'text',
                        }}
                      />
                      <input
                        type="text"
                        value={editFeedback}
                        onChange={(e) => setEditFeedback(e.target.value)}
                        placeholder="Why this rule..."
                        disabled={isLoading}
                        style={{
                          padding: '8px',
                          border: '1px solid var(--line)',
                          borderRadius: 'var(--radius-xs)',
                          fontSize: '13px',
                          fontFamily: 'inherit',
                          color: 'var(--ink)',
                          backgroundColor: 'var(--panel)',
                          opacity: isLoading ? 0.6 : 1,
                          cursor: isLoading ? 'not-allowed' : 'text',
                        }}
                      />
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button
                          onClick={handleCancelEdit}
                          disabled={isLoading}
                          style={{
                            padding: '6px 12px',
                            border: '1px solid var(--line)',
                            borderRadius: 'var(--radius-xs)',
                            backgroundColor: 'var(--panel)',
                            color: 'var(--ink)',
                            fontSize: '12px',
                            fontWeight: 500,
                            cursor: isLoading ? 'not-allowed' : 'pointer',
                            opacity: isLoading ? 0.6 : 1,
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSaveEdit}
                          disabled={isLoading}
                          style={{
                            padding: '6px 12px',
                            border: '1px solid var(--line)',
                            borderRadius: 'var(--radius-xs)',
                            backgroundColor: 'var(--brand)',
                            color: 'white',
                            fontSize: '12px',
                            fontWeight: 500,
                            cursor: isLoading ? 'not-allowed' : 'pointer',
                            opacity: isLoading ? 0.6 : 1,
                          }}
                        >
                          {isLoading ? 'Saving...' : 'Save'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    // View mode
                    <div
                      style={{
                        padding: '12px',
                        border: '1px solid var(--line)',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--panel-2)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        position: 'relative',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '12px',
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, color: 'var(--ink)', fontSize: '13px' }}>
                            {rule.ruleText}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--ink-2)', fontStyle: 'italic', marginTop: '4px' }}>
                            {rule.feedback}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                          <button
                            onClick={() => handleStartEdit(rule)}
                            disabled={isLoading}
                            title="Edit rule"
                            style={{
                              padding: '4px 8px',
                              border: '1px solid var(--line)',
                              borderRadius: 'var(--radius-xs)',
                              backgroundColor: 'var(--panel)',
                              color: 'var(--ink-2)',
                              fontSize: '14px',
                              cursor: isLoading ? 'not-allowed' : 'pointer',
                              opacity: isLoading ? 0.6 : 1,
                              transition: 'all 0.2s',
                            }}
                            onMouseEnter={(e) => {
                              if (!isLoading) {
                                e.currentTarget.style.backgroundColor = 'var(--line)';
                                e.currentTarget.style.color = 'var(--ink)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = 'var(--panel)';
                              e.currentTarget.style.color = 'var(--ink-2)';
                            }}
                          >
                            ✎
                          </button>
                          <button
                            onClick={() => handleDeleteRule(rule._id)}
                            disabled={isLoading}
                            title="Delete rule"
                            style={{
                              padding: '4px 8px',
                              border: '1px solid var(--line)',
                              borderRadius: 'var(--radius-xs)',
                              backgroundColor: 'var(--panel)',
                              color: 'var(--ink-2)',
                              fontSize: '14px',
                              cursor: isLoading ? 'not-allowed' : 'pointer',
                              opacity: isLoading ? 0.6 : 1,
                              transition: 'all 0.2s',
                            }}
                            onMouseEnter={(e) => {
                              if (!isLoading) {
                                e.currentTarget.style.backgroundColor = '#fee2e2';
                                e.currentTarget.style.color = '#dc2626';
                              }
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = 'var(--panel)';
                              e.currentTarget.style.color = 'var(--ink-2)';
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--ink-4)', marginTop: '4px' }}>
                        {formatDate(rule.createdAt)}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Add New Rule Form */}
          <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid var(--line)', paddingBottom: '20px' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ink)', marginBottom: '12px' }}>
              Add New Rule
            </div>
            <input
              type="text"
              value={newRuleText}
              onChange={(e) => setNewRuleText(e.target.value)}
              placeholder="Enter rule..."
              disabled={isLoading}
              data-testid="new-rule-text-input"
              style={{
                display: 'block',
                width: '100%',
                padding: '10px',
                marginBottom: '10px',
                border: '1px solid var(--line)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                fontFamily: 'inherit',
                color: 'var(--ink)',
                backgroundColor: 'var(--panel)',
                opacity: isLoading ? 0.6 : 1,
                cursor: isLoading ? 'not-allowed' : 'text',
                boxSizing: 'border-box',
              }}
            />
            <input
              type="text"
              value={newFeedback}
              onChange={(e) => setNewFeedback(e.target.value)}
              placeholder="Why this rule..."
              disabled={isLoading}
              data-testid="new-feedback-input"
              style={{
                display: 'block',
                width: '100%',
                padding: '10px',
                marginBottom: '10px',
                border: '1px solid var(--line)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                fontFamily: 'inherit',
                color: 'var(--ink)',
                backgroundColor: 'var(--panel)',
                opacity: isLoading ? 0.6 : 1,
                cursor: isLoading ? 'not-allowed' : 'text',
                boxSizing: 'border-box',
              }}
            />
            <button
              onClick={handleAddRule}
              disabled={isLoading}
              data-testid="add-rule-button"
              style={{
                display: 'block',
                width: '100%',
                padding: '10px 16px',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--ink)',
                color: 'var(--panel)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.6 : 1,
                transition: 'opacity 0.2s',
                boxSizing: 'border-box',
              }}
              onMouseEnter={(e) => {
                if (!isLoading) e.currentTarget.style.backgroundColor = '#3a3630';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--ink)';
              }}
            >
              {isLoading ? 'Adding...' : 'Add Rule'}
            </button>
          </div>
        </div>

        {/* Toast Notifications */}
        {toasts.length > 0 && (
          <div style={{ position: 'fixed', bottom: '20px', right: '20px', display: 'flex', flexDirection: 'column', gap: '8px', zIndex: 1000 }}>
            {toasts.map((toast) => (
              <div
                key={toast.id}
                style={{
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '13px',
                  fontWeight: 500,
                  backgroundColor: toast.type === 'error' ? '#fee2e2' : '#dcfce7',
                  color: toast.type === 'error' ? '#dc2626' : '#166534',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                  animation: 'slideIn 0.3s ease-in-out',
                }}
              >
                {toast.message}
              </div>
            ))}
          </div>
        )}

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose} disabled={isLoading}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
