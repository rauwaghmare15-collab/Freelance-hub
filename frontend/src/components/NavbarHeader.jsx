import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Navbar, Nav, Container, Button, Dropdown } from 'react-bootstrap';
import {
  Badge as MuiBadge,
  IconButton,
  Popover,
  List,
  ListItemButton,
  ListItemText,
  Typography,
  Divider,
  Chip,
  Avatar,
  Box,
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import VerifiedIcon from '@mui/icons-material/Verified';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import { logout } from '../store/authSlice';
import {
  clearNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../store/notificationSlice';

export default function NavbarHeader() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { items: notifications, unreadCount } = useSelector((state) => state.notifications);

  const [notifAnchor, setNotifAnchor] = useState(null);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearNotifications());
    navigate('/login');
  };

  const handleNotifClick = (notif) => {
    if (!notif.isRead) {
      dispatch(markNotificationRead(notif._id));
    }
    setNotifAnchor(null);
    if (notif.link) navigate(notif.link);
  };

  return (
    <Navbar bg="white" expand="lg" sticky="top" className="border-bottom shadow-sm py-2">
      <Container>
        <Navbar.Brand as={Link} to="/" className="d-flex align-items-center gap-2 fw-bold text-dark">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
            style={{ width: 34, height: 34, background: 'linear-gradient(135deg, #2563eb, #10b981)' }}
          >
            <WorkOutlineIcon fontSize="small" />
          </span>
          <span>
            FreelanceHub <small className="text-muted fw-normal fs-6 d-none d-sm-inline">• SB Works</small>
          </span>
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="main-navbar" />
        <Navbar.Collapse id="main-navbar">
          <Nav className="me-auto ms-lg-3 gap-lg-2">
            <Nav.Link as={NavLink} to="/projects">
              Browse Projects
            </Nav.Link>
            <Nav.Link as={NavLink} to="/freelancers">
              Talent Directory
            </Nav.Link>
            {user && (
              <Nav.Link as={NavLink} to={user.role === 'admin' ? '/admin' : '/dashboard'}>
                {user.role === 'admin' ? 'Admin Console' : 'Dashboard'}
              </Nav.Link>
            )}
            {user?.role === 'client' && (
              <Nav.Link as={NavLink} to="/post-project" className="text-primary fw-semibold">
                + Post Project
              </Nav.Link>
            )}
          </Nav>

          <div className="d-flex align-items-center gap-2 mt-2 mt-lg-0">
            {user ? (
              <>
                <IconButton
                  color="primary"
                  onClick={() => navigate('/chat')}
                  title="Real-Time Chat Inbox"
                >
                  <ChatBubbleOutlineIcon />
                </IconButton>

                <IconButton
                  color="inherit"
                  onClick={(e) => setNotifAnchor(e.currentTarget)}
                  title="Notifications"
                >
                  <MuiBadge badgeContent={unreadCount} color="error">
                    <NotificationsIcon />
                  </MuiBadge>
                </IconButton>

                <Popover
                  open={Boolean(notifAnchor)}
                  anchorEl={notifAnchor}
                  onClose={() => setNotifAnchor(null)}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                >
                  <Box sx={{ width: 340, maxHeight: 420, overflowY: 'auto' }}>
                    <Box className="d-flex justify-content-between align-items-center px-3 py-2 bg-light">
                      <Typography variant="subtitle2" fontWeight={700}>
                        Notifications ({unreadCount} unread)
                      </Typography>
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 text-decoration-none"
                        onClick={() => dispatch(markAllNotificationsRead())}
                      >
                        Mark all read
                      </Button>
                    </Box>
                    <Divider />
                    {notifications.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" className="p-3 text-center">
                        You are all caught up!
                      </Typography>
                    ) : (
                      <List dense disablePadding>
                        {notifications.slice(0, 8).map((n) => (
                          <ListItemButton
                            key={n._id}
                            onClick={() => handleNotifClick(n)}
                            sx={{ bgcolor: n.isRead ? 'transparent' : 'rgba(37, 99, 235, 0.06)' }}
                          >
                            <ListItemText
                              primary={
                                <Typography variant="body2" fontWeight={n.isRead ? 500 : 700}>
                                  {n.title}
                                </Typography>
                              }
                              secondary={
                                <Typography variant="caption" color="text.secondary">
                                  {n.message}
                                </Typography>
                              }
                            />
                          </ListItemButton>
                        ))}
                      </List>
                    )}
                    <Divider />
                    <Box className="p-2 text-center">
                      <Button
                        variant="link"
                        size="sm"
                        className="text-decoration-none"
                        onClick={() => {
                          setNotifAnchor(null);
                          navigate('/notifications');
                        }}
                      >
                        View All Notifications
                      </Button>
                    </Box>
                  </Box>
                </Popover>

                <Dropdown align="end">
                  <Dropdown.Toggle
                    variant="light"
                    className="d-flex align-items-center gap-2 border rounded-pill px-2 py-1"
                  >
                    <Avatar sx={{ width: 28, height: 28, fontSize: 13, bgcolor: '#2563eb' }}>
                      {user.name?.[0]?.toUpperCase() || 'U'}
                    </Avatar>
                    <span className="small fw-semibold d-none d-md-inline">{user.name.split(' ')[0]}</span>
                    {user.isVerified && <VerifiedIcon color="primary" sx={{ fontSize: 16 }} />}
                    <Chip
                      label={user.role.toUpperCase()}
                      size="small"
                      color={user.role === 'admin' ? 'secondary' : user.role === 'client' ? 'primary' : 'success'}
                      sx={{ height: 20, fontSize: 10, fontWeight: 700 }}
                    />
                  </Dropdown.Toggle>

                  <Dropdown.Menu>
                    <Dropdown.Header>
                      <div className="fw-bold">{user.name}</div>
                      <small className="text-muted">{user.email}</small>
                    </Dropdown.Header>
                    <Dropdown.Item as={Link} to={user.role === 'admin' ? '/admin' : '/dashboard'}>
                      {user.role === 'admin' ? (
                        <>
                          <AdminPanelSettingsIcon fontSize="small" className="me-1" /> Admin Console
                        </>
                      ) : (
                        'My Dashboard'
                      )}
                    </Dropdown.Item>
                    <Dropdown.Item as={Link} to="/profile">
                      Profile & Portfolio
                    </Dropdown.Item>
                    <Dropdown.Item as={Link} to="/chat">
                      Chat Inbox
                    </Dropdown.Item>
                    <Dropdown.Item as={Link} to="/notifications">
                      Notifications
                    </Dropdown.Item>
                    <Dropdown.Divider />
                    <Dropdown.Item onClick={handleLogout} className="text-danger">
                      Sign Out
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </>
            ) : (
              <>
                <Button as={Link} to="/login" variant="outline-primary" size="sm" className="px-3">
                  Log In
                </Button>
                <Button as={Link} to="/register" variant="primary" size="sm" className="px-3">
                  Get Started
                </Button>
              </>
            )}
          </div>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
