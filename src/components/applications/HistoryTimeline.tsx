import React from 'react';
import { Card, Space, Timeline, Typography } from 'antd';
import { showValue, type ChangeDescriber } from '../../utils/applicationFields';
import { SecurePhoto } from '../photo/SecurePhoto';

const { Text } = Typography;

export interface HistoryEntry {
  action: string;
  byName?: string;
  at: string;
  note?: string;
  changes?: { field: string; from: string | number | null; to: string | number | null }[];
}

interface HistoryTimelineProps {
  entries: HistoryEntry[];
  /** Text for each action, e.g. { submitted: 'Submitted by the branch' }. */
  labels: Record<string, string>;
  describe: ChangeDescriber;
  photoUrl?: (photoId: string) => string;
}

/** Everything that happened to an application, newest first. */
export const HistoryTimeline: React.FC<HistoryTimelineProps> = ({ entries, labels, describe, photoUrl }) => (
  <Card size="small">
    <Timeline
      style={{ marginTop: 12 }}
      items={[...entries].reverse().map((entry) => ({
        color: /rejected/.test(entry.action) ? 'red' : /approved|disbursed|completed/.test(entry.action) ? 'green' : 'blue',
        children: (
          <Space direction="vertical" size={2}>
            <Text strong>{labels[entry.action] || entry.action}</Text>
            <Text type="secondary">{entry.byName || 'Unknown user'}, {new Date(entry.at).toLocaleString()}</Text>
            {entry.note && <Text>{/rejected/.test(entry.action) ? `Reason: ${entry.note}` : entry.note}</Text>}
            {entry.changes?.map((change) => {
              if (change.field === 'photo' && photoUrl) {
                return (
                  <Space key="photo" align="center">
                    <Text>Client Photograph:</Text>
                    {[change.from, change.to].map((photo, index) => (
                      <React.Fragment key={index}>
                        {index === 1 && <Text>changed to</Text>}
                        {photo
                          ? <SecurePhoto url={photoUrl(String(photo))} photoId={String(photo)} size={48} />
                          : <Text type="secondary">none</Text>}
                      </React.Fragment>
                    ))}
                  </Space>
                );
              }
              const { label, field } = describe(change.field);
              return (
                <Text key={change.field}>
                  {label}: <Text delete type="secondary">{showValue(field, change.from)}</Text> changed to {showValue(field, change.to)}
                </Text>
              );
            })}
          </Space>
        ),
      }))}
    />
  </Card>
);
