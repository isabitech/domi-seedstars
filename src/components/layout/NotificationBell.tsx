import React, { useState } from 'react';
import { Badge, Button, List, Popover, Typography } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { useMarkNotificationsRead, useNotifications, type AppNotification } from '../../hooks/Notifications/useNotifications';
import { getActiveBranch, switchBranch } from '../../utils/activeBranch';

const { Text } = Typography;

export const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data: me } = useGetMe();
  const { data } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const user = me?.data;

  const openNotification = async (item: AppNotification) => {
    setOpen(false);
    if (!item.readAt) await markRead.mutateAsync(item._id).catch(() => undefined);
    // Open the record where this user acts on it: Head Office, or the branch it belongs to.
    if (user?.accountRole !== 'BR') {
      if (getActiveBranch()) switchBranch(null, item.link);
      else navigate(item.link);
    } else if (user.branchId !== item.branch) switchBranch(item.branch, item.link);
    else navigate(item.link);
  };

  const content = (
    <div style={{ width: Math.min(360, window.innerWidth - 48) }}>
      <List
        size="small"
        style={{ maxHeight: 400, overflowY: 'auto' }}
        locale={{ emptyText: 'No notifications' }}
        dataSource={data?.notifications}
        renderItem={(item) => (
          <List.Item style={{ padding: 0 }}>
            <Button
              type="text"
              block
              onClick={() => openNotification(item)}
              style={{ height: 'auto', padding: '8px 12px', textAlign: 'left', whiteSpace: 'normal', justifyContent: 'flex-start' }}
            >
              <span>
                <Text strong={!item.readAt}>{item.title}</Text><br />
                <Text type="secondary">{item.message}</Text><br />
                <Text type="secondary" style={{ fontSize: 12 }}>{new Date(item.createdAt).toLocaleString()}</Text>
              </span>
            </Button>
          </List.Item>
        )}
      />
      {!!data?.unread && <Button type="link" onClick={() => markRead.mutate(undefined)}>Mark all as read</Button>}
    </div>
  );

  return (
    <Popover open={open} onOpenChange={setOpen} trigger="click" placement="bottomRight" title="Notifications" content={content}>
      <Badge count={data?.unread} size="small" offset={[-6, 6]}>
        <Button type="text" icon={<BellOutlined />} aria-label={`Notifications, ${data?.unread || 0} unread`} />
      </Badge>
    </Popover>
  );
};
