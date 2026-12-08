import { useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import { Field, Select, Textarea } from '../ui/Field.jsx';
import { api } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { REPORT_REASONS } from '../../lib/constants.js';

export default function ReportModal({ open, onClose, targetType, targetId, targetLabel }) {
  const { toast } = useToast();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setReason(REPORT_REASONS[0]);
      setDetails('');
      setError('');
    }
  }, [open]);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await api.post('/reports', { targetType, targetId, reason, details });
      toast.success('Thanks — our team will review this report.');
      onClose();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title="Report a concern"
      description={targetLabel ? `Reporting: ${targetLabel}` : 'Help keep HobbyShare safe.'}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" icon={Flag} loading={busy} onClick={submit}>
            Submit report
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="What is the issue?" htmlFor="report-reason" required>
          <Select
            id="report-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          >
            {REPORT_REASONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Details"
          htmlFor="report-details"
          hint="Optional, but useful for our moderation team."
        >
          <Textarea
            id="report-details"
            rows={4}
            value={details}
            maxLength={600}
            onChange={(event) => setDetails(event.target.value)}
            placeholder="Tell us what happened…"
          />
        </Field>

        {error && (
          <p className="rounded-xl bg-danger-soft px-3 py-2 text-xs font-medium text-danger">{error}</p>
        )}

        <p className="rounded-xl bg-bone/70 px-3 py-2 text-[11px] leading-5 text-muted">
          False reports can lead to account restrictions. Reports are private and reviewed by a
          moderator.
        </p>
      </div>
    </Modal>
  );
}
