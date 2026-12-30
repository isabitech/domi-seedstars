import React, { useEffect } from 'react';
import { Alert, Button, Card, Space, Typography } from 'antd';
import { ArrowLeftOutlined, CheckOutlined } from '@ant-design/icons';

interface PreviewPanelProps {
  title: string;
  confirmText: string;
  busy: boolean;
  onBack: () => void;
  onConfirm: () => void;
  children: React.ReactNode;
}

/** Shows everything that was entered before it is submitted. Nothing is saved until the user confirms. */
export const PreviewPanel: React.FC<PreviewPanelProps> = ({ title, confirmText, busy, onBack, onConfirm, children }) => {
  const top = React.useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.scrollIntoView({ block: 'start' }); }, []);
  const buttons = (
    <Space wrap>
      <Button size="large" icon={<ArrowLeftOutlined />} disabled={busy} onClick={onBack}>Back to Edit</Button>
      <Button type="primary" size="large" icon={<CheckOutlined />} loading={busy} onClick={onConfirm}>{confirmText}</Button>
    </Space>
  );
  return (
    <div ref={top}>
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <Card>
          <Typography.Title level={3} style={{ marginTop: 0 }}>{title}</Typography.Title>
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            message="Not submitted yet"
            description="Check every detail below. To correct something, go back to the form: nothing you entered will be lost."
          />
          {buttons}
        </Card>
        {children}
        <Card>{buttons}</Card>
      </Space>
    </div>
  );
};
