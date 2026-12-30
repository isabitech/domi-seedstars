import React, { useState } from 'react';
import { Input, Modal } from 'antd';

export const RejectDialog: React.FC<{
  open: boolean;
  busy: boolean;
  onReject: (reason: string) => void;
  onClose: () => void;
}> = ({ open, busy, onReject, onClose }) => {
  const [reason, setReason] = useState('');
  return (
    <Modal
      title="Reject application"
      open={open}
      okText="Reject Application"
      okButtonProps={{ danger: true, disabled: reason.trim().length < 3 }}
      confirmLoading={busy}
      onOk={() => onReject(reason.trim())}
      onCancel={onClose}
      afterClose={() => setReason('')}
    >
      <label htmlFor="rejection-reason">Reason (the branch will see this)</label>
      <Input.TextArea id="rejection-reason" rows={4} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} />
    </Modal>
  );
};
