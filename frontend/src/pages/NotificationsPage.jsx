import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Container, Button, ListGroup } from 'react-bootstrap';
import { Chip } from '@mui/material';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../store/notificationSlice';

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, unreadCount } = useSelector((state) => state.notifications);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  return (
    <Container className="py-4" style={{ maxWidth: 820 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Notifications Panel</h2>
          <p className="text-muted mb-0">{unreadCount} unread updates</p>
        </div>
        <Button variant="outline-primary" size="sm" onClick={() => dispatch(markAllNotificationsRead())}>
          Mark All as Read
        </Button>
      </div>

      <div className="fh-card overflow-hidden">
        {items.length === 0 ? (
          <div className="p-5 text-center text-muted">No notifications yet.</div>
        ) : (
          <ListGroup variant="flush">
            {items.map((n) => (
              <ListGroup.Item
                key={n._id}
                action
                onClick={() => {
                  if (!n.isRead) dispatch(markNotificationRead(n._id));
                  if (n.link) navigate(n.link);
                }}
                className="p-3 d-flex justify-content-between align-items-start gap-3"
                style={{ backgroundColor: n.isRead ? '#fff' : '#eff6ff' }}
              >
                <div>
                  <div className="fw-bold mb-1">
                    {n.title}{' '}
                    {!n.isRead && <Chip label="NEW" size="small" color="primary" sx={{ height: 18 }} />}
                  </div>
                  <div className="small text-muted">{n.message}</div>
                </div>
                <small className="text-muted text-nowrap">
                  {new Date(n.createdAt).toLocaleDateString()}
                </small>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
      </div>
    </Container>
  );
}
