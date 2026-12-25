import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ToastContainer, toast } from 'react-toastify';
import NavbarHeader from './components/NavbarHeader';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import LandingPage from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import ProjectsPage from './pages/ProjectsPage';
import PostProjectPage from './pages/PostProjectPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import FreelancersPage from './pages/FreelancersPage';
import { FreelancerPublicProfilePage, MyProfilePage } from './pages/FreelancerProfilePage';
import DashboardPage from './pages/DashboardPage';
import ChatInboxPage from './pages/ChatInboxPage';
import NotificationsPage from './pages/NotificationsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import { connectSocket } from './utils/socket';
import { refreshCurrentUser } from './store/authSlice';
import { fetchNotifications, pushLiveNotification } from './store/notificationSlice';

export default function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token) {
      dispatch(refreshCurrentUser());
      dispatch(fetchNotifications());
      const socket = connectSocket(token);
      if (socket) {
        const handleNotif = (notif) => {
          dispatch(pushLiveNotification(notif));
          toast.info(`${notif.title}: ${notif.message}`);
        };
        socket.on('notification:new', handleNotif);
        return () => {
          socket.off('notification:new', handleNotif);
        };
      }
    }
  }, [token, dispatch]);

  return (
    <ErrorBoundary>
      <div className="d-flex flex-column min-vh-100">
        <NavbarHeader />
        <main className="flex-grow-1 pb-5">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/freelancers" element={<FreelancersPage />} />
            <Route path="/freelancers/:id" element={<FreelancerPublicProfilePage />} />

            <Route
              path="/post-project"
              element={
                <ProtectedRoute roles={['client']}>
                  <PostProjectPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute roles={['client', 'freelancer', 'admin']}>
                  {user?.role === 'admin' ? <Navigate to="/admin" replace /> : <DashboardPage />}
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <MyProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chat"
              element={
                <ProtectedRoute>
                  <ChatInboxPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <footer className="bg-white border-top py-3 text-center small text-muted">
          FreelanceHub (SB Works) — MERN Stack Freelancing Platform • JWT Security, Real-Time Chat & Escrow
        </footer>
        <ToastContainer position="bottom-right" autoClose={3500} newestOnTop />
      </div>
    </ErrorBoundary>
  );
}
