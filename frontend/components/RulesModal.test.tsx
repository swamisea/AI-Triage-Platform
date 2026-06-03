import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RulesModal from './RulesModal';

// Mock fetch
global.fetch = jest.fn();

const mockRules = [
  {
    _id: 'rule-1',
    ruleText: 'High urgency tickets need immediate response',
    feedback: 'Urgent issues should be prioritized',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'rule-2',
    ruleText: 'Billing issues go to Finance team',
    feedback: 'Finance team handles all payment matters',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

describe('RulesModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.confirm = jest.fn(() => true);
  });

  describe('Display Rules', () => {
    it('should render rule list when opened', () => {
      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      expect(screen.getByText('High urgency tickets need immediate response')).toBeInTheDocument();
      expect(screen.getByText('Billing issues go to Finance team')).toBeInTheDocument();
    });

    it('should not render when closed', () => {
      const { container } = render(
        <RulesModal
          opened={false}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      expect(container.firstChild).toBeNull();
    });

    it('should display "No rules created yet" when empty', () => {
      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={[]}
        />
      );

      expect(screen.getByText('No rules created yet')).toBeInTheDocument();
    });

    it('should sort rules by createdAt descending', () => {
      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      const ruleCards = screen.getAllByTestId(/^rule-card-/);
      expect(ruleCards[0]).toHaveTextContent('High urgency tickets need immediate response');
      expect(ruleCards[1]).toHaveTextContent('Billing issues go to Finance team');
    });
  });

  describe('Add New Rule', () => {
    it('should render add rule form', () => {
      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={[]}
        />
      );

      expect(screen.getByPlaceholderText('Enter rule...')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Why this rule...')).toBeInTheDocument();
      expect(screen.getByTestId('add-rule-button')).toBeInTheDocument();
    });

    it('should show error when adding rule with empty fields', async () => {
      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={[]}
        />
      );

      const addButton = screen.getByTestId('add-rule-button');
      fireEvent.click(addButton);

      await waitFor(() => {
        expect(screen.getByText('Please fill in both fields')).toBeInTheDocument();
      });
    });

    it('should POST new rule and add to list', async () => {
      const newRule = {
        _id: 'new-rule',
        ruleText: 'Test rule',
        feedback: 'Test feedback',
        createdAt: new Date().toISOString(),
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => newRule,
      });

      const { rerender } = render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={[]}
        />
      );

      const ruleInput = screen.getByTestId('new-rule-text-input');
      const feedbackInput = screen.getByTestId('new-feedback-input');
      const addButton = screen.getByTestId('add-rule-button');

      await userEvent.type(ruleInput, 'Test rule');
      await userEvent.type(feedbackInput, 'Test feedback');
      fireEvent.click(addButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/triage/rules'),
          expect.objectContaining({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ruleText: 'Test rule',
              feedback: 'Test feedback',
            }),
          })
        );
      });

      await waitFor(() => {
        expect(screen.getByText('Rule added successfully')).toBeInTheDocument();
      });
    });

    it('should show error toast on failed POST', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'API error' }),
      });

      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={[]}
        />
      );

      const ruleInput = screen.getByTestId('new-rule-text-input');
      const feedbackInput = screen.getByTestId('new-feedback-input');
      const addButton = screen.getByTestId('add-rule-button');

      await userEvent.type(ruleInput, 'Test rule');
      await userEvent.type(feedbackInput, 'Test feedback');
      fireEvent.click(addButton);

      await waitFor(() => {
        expect(screen.getByText('API error')).toBeInTheDocument();
      });
    });

    it('should clear form after successful add', async () => {
      const newRule = {
        _id: 'new-rule',
        ruleText: 'Test rule',
        feedback: 'Test feedback',
        createdAt: new Date().toISOString(),
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => newRule,
      });

      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={[]}
        />
      );

      const ruleInput = screen.getByTestId('new-rule-text-input') as HTMLInputElement;
      const feedbackInput = screen.getByTestId('new-feedback-input') as HTMLInputElement;
      const addButton = screen.getByTestId('add-rule-button');

      await userEvent.type(ruleInput, 'Test rule');
      await userEvent.type(feedbackInput, 'Test feedback');
      fireEvent.click(addButton);

      await waitFor(() => {
        expect(ruleInput.value).toBe('');
        expect(feedbackInput.value).toBe('');
      });
    });
  });

  describe('Edit Rule', () => {
    it('should show edit mode when pencil icon clicked', async () => {
      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      const editButtons = screen.getAllByTitle('Edit rule');
      fireEvent.click(editButtons[0]);

      await waitFor(() => {
        const inputs = screen.getAllByDisplayValue(mockRules[0].ruleText);
        expect(inputs[0]).toBeInTheDocument();
      });
    });

    it('should cancel edit mode', async () => {
      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      const editButtons = screen.getAllByTitle('Edit rule');
      fireEvent.click(editButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('Cancel')).toBeInTheDocument();
      });

      const cancelButton = screen.getByText('Cancel');
      fireEvent.click(cancelButton);

      await waitFor(() => {
        expect(screen.queryByText('Cancel')).not.toBeInTheDocument();
      });
    });

    it('should PATCH updated rule', async () => {
      const updatedRule = {
        _id: 'rule-1',
        ruleText: 'Updated rule text',
        feedback: 'Updated feedback',
        createdAt: mockRules[0].createdAt,
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => updatedRule,
      });

      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      const editButtons = screen.getAllByTitle('Edit rule');
      fireEvent.click(editButtons[0]);

      await waitFor(() => {
        expect(screen.getByDisplayValue(mockRules[0].ruleText)).toBeInTheDocument();
      });

      const inputs = screen.getAllByDisplayValue(mockRules[0].ruleText);
      const ruleTextInput = inputs[0] as HTMLInputElement;
      const feedbackInputs = screen.getAllByDisplayValue(mockRules[0].feedback);
      const feedbackInput = feedbackInputs[0] as HTMLInputElement;

      await userEvent.clear(ruleTextInput);
      await userEvent.type(ruleTextInput, 'Updated rule text');
      await userEvent.clear(feedbackInput);
      await userEvent.type(feedbackInput, 'Updated feedback');

      const saveButton = screen.getByText('Save');
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/triage/rules/rule-1'),
          expect.objectContaining({
            method: 'PATCH',
            body: JSON.stringify({
              ruleText: 'Updated rule text',
              feedback: 'Updated feedback',
            }),
          })
        );
      });

      await waitFor(() => {
        expect(screen.getByText('Rule updated successfully')).toBeInTheDocument();
      });
    });

    it('should show error on failed edit', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Update failed' }),
      });

      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      const editButtons = screen.getAllByTitle('Edit rule');
      fireEvent.click(editButtons[0]);

      await waitFor(() => {
        expect(screen.getByDisplayValue(mockRules[0].ruleText)).toBeInTheDocument();
      });

      const saveButton = screen.getByText('Save');
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(screen.getByText('Update failed')).toBeInTheDocument();
      });
    });
  });

  describe('Delete Rule', () => {
    it('should show delete confirmation', async () => {
      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      const deleteButtons = screen.getAllByTitle('Delete rule');
      fireEvent.click(deleteButtons[0]);

      expect(window.confirm).toHaveBeenCalled();
    });

    it('should DELETE rule on confirmation', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });

      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      const deleteButtons = screen.getAllByTitle('Delete rule');
      fireEvent.click(deleteButtons[0]);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/triage/rules/rule-1'),
          expect.objectContaining({ method: 'DELETE' })
        );
      });

      await waitFor(() => {
        expect(screen.getByText('Rule deleted successfully')).toBeInTheDocument();
      });
    });

    it('should remove rule from list after deletion', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });

      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      const deleteButtons = screen.getAllByTitle('Delete rule');
      fireEvent.click(deleteButtons[0]);

      await waitFor(() => {
        expect(screen.queryByText('High urgency tickets need immediate response')).not.toBeInTheDocument();
      });
    });

    it('should show error on failed delete', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Delete failed' }),
      });

      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      const deleteButtons = screen.getAllByTitle('Delete rule');
      fireEvent.click(deleteButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('Delete failed')).toBeInTheDocument();
      });
    });

    it('should not delete if confirmation cancelled', async () => {
      window.confirm = jest.fn(() => false);

      (global.fetch as jest.Mock).mockClear();

      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={mockRules}
        />
      );

      const deleteButtons = screen.getAllByTitle('Delete rule');
      fireEvent.click(deleteButtons[0]);

      expect(global.fetch).not.toHaveBeenCalled();
    });
  });

  describe('Loading States', () => {
    it('should disable buttons while loading', async () => {
      const slowFetch = new Promise((resolve) =>
        setTimeout(
          () =>
            resolve({
              ok: true,
              json: async () => ({
                _id: 'new-rule',
                ruleText: 'Test rule',
                feedback: 'Test feedback',
                createdAt: new Date().toISOString(),
              }),
            }),
          100
        )
      );

      (global.fetch as jest.Mock).mockReturnValueOnce(slowFetch);

      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={[]}
        />
      );

      const ruleInput = screen.getByTestId('new-rule-text-input');
      const feedbackInput = screen.getByTestId('new-feedback-input');
      const addButton = screen.getByTestId('add-rule-button');

      await userEvent.type(ruleInput, 'Test rule');
      await userEvent.type(feedbackInput, 'Test feedback');
      fireEvent.click(addButton);

      expect(addButton).toBeDisabled();

      await waitFor(() => {
        expect(addButton).not.toBeDisabled();
      });
    });

    it('should show saving text during add', async () => {
      const slowFetch = new Promise((resolve) =>
        setTimeout(
          () =>
            resolve({
              ok: true,
              json: async () => ({
                _id: 'new-rule',
                ruleText: 'Test rule',
                feedback: 'Test feedback',
                createdAt: new Date().toISOString(),
              }),
            }),
          50
        )
      );

      (global.fetch as jest.Mock).mockReturnValueOnce(slowFetch);

      render(
        <RulesModal
          opened={true}
          onClose={jest.fn()}
          rules={[]}
        />
      );

      const ruleInput = screen.getByTestId('new-rule-text-input');
      const feedbackInput = screen.getByTestId('new-feedback-input');
      const addButton = screen.getByTestId('add-rule-button');

      await userEvent.type(ruleInput, 'Test rule');
      await userEvent.type(feedbackInput, 'Test feedback');
      fireEvent.click(addButton);

      expect(screen.getByText('Adding...')).toBeInTheDocument();
    });
  });

  describe('Modal Interactions', () => {
    it('should close modal when close button clicked', () => {
      const onClose = jest.fn();
      render(
        <RulesModal
          opened={true}
          onClose={onClose}
          rules={mockRules}
        />
      );

      const closeButton = screen.getByRole('button', { name: '✕' });
      fireEvent.click(closeButton);

      expect(onClose).toHaveBeenCalled();
    });

    it('should close modal when backdrop clicked', () => {
      const onClose = jest.fn();
      const { container } = render(
        <RulesModal
          opened={true}
          onClose={onClose}
          rules={mockRules}
        />
      );

      const backdrop = container.querySelector('.modal-backdrop');
      fireEvent.click(backdrop!);

      expect(onClose).toHaveBeenCalled();
    });

    it('should not close when modal content clicked', () => {
      const onClose = jest.fn();
      render(
        <RulesModal
          opened={true}
          onClose={onClose}
          rules={mockRules}
        />
      );

      const modalContent = screen.getByText('Triage Rules').closest('.modal');
      fireEvent.click(modalContent!);

      expect(onClose).not.toHaveBeenCalled();
    });
  });
});
