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
      toast.success('شكرا — الفريق باش يراجع البلاغ.');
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
      title="بلّغ على مشكل"
      description={targetLabel ? `بلاغ على: ${targetLabel}` : 'عاون باش يبقى HobbyShare آمن.'}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            الغي
          </Button>
          <Button variant="danger" icon={Flag} loading={busy} onClick={submit}>
            ابعث البلاغ
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="شنوّة المشكل؟" htmlFor="report-reason" required>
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
          label="التفاصيل"
          htmlFor="report-details"
          hint="اختياري، أما يعاون فريق الإشراف."
        >
          <Textarea
            id="report-details"
            rows={4}
            value={details}
            maxLength={600}
            onChange={(event) => setDetails(event.target.value)}
            placeholder="قوللنا شنوّة صار…"
          />
        </Field>

        {error && (
          <p className="rounded-xl bg-danger-soft px-3 py-2 text-xs font-medium text-danger">{error}</p>
        )}

        <p className="rounded-xl bg-bone/70 px-3 py-2 text-[11px] leading-5 text-muted">
          البلاغات الكاذبة تنجم تسدّ الحساب. البلاغات خاصة ويراجعها مشرف.
        </p>
      </div>
    </Modal>
  );
}
