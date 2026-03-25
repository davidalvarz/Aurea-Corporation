import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/contexts/authStore';
import MainLayout      from '@/components/Layout/MainLayout';
import AuthLayout      from '@/components/Layout/AuthLayout';

import LoginPage           from '@/pages/LoginPage';
import RegisterPage        from '@/pages/RegisterPage';
import VerifyEmailPage     from '@/pages/VerifyEmailPage';
import ForgotPasswordPage  from '@/pages/ForgotPasswordPage';
import ResetPasswordPage   from '@/pages/ResetPasswordPage';
import FeedPage            from '@/pages/FeedPage';
import ExplorePage         from '@/pages/ExplorePage';
import ProfilePage         from '@/pages/ProfilePage';
import PostPage            from '@/pages/PostPage';
import NotificationsPage   from '@/pages/NotificationsPage';
import SavedPage           from '@/pages/SavedPage';
import SettingsPage        from '@/pages/SettingsPage';
import VerificationPage    from '@/pages/VerificationPage';
import SearchPage          from '@/pages/SearchPage';
import MessagesPage        from '@/pages/MessagesPage';
import AdminPage           from '@/pages/AdminPage';
import NotFoundPage        from '@/pages/NotFoundPage';

const Protected = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};
const Guest = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <Navigate to="/" replace /> : children;
};
const AdminOnly = ({ children }) => {
  const { user, isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!['admin','moderator'].includes(user?.role)) return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login"           element={<Guest><LoginPage /></Guest>} />
        <Route path="/register"        element={<Guest><RegisterPage /></Guest>} />
        <Route path="/verify-email"    element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<Guest><ForgotPasswordPage /></Guest>} />
        <Route path="/reset-password"  element={<Guest><ResetPasswordPage /></Guest>} />
      </Route>

      <Route element={<Protected><MainLayout /></Protected>}>
        <Route path="/"               element={<FeedPage />} />
        <Route path="/explore"        element={<ExplorePage />} />
        <Route path="/search"         element={<SearchPage />} />
        <Route path="/notifications"  element={<NotificationsPage />} />
        <Route path="/saved"          element={<SavedPage />} />
        <Route path="/messages"       element={<MessagesPage />} />
        <Route path="/messages/:conversationId" element={<MessagesPage />} />
        <Route path="/settings"       element={<SettingsPage />} />
        <Route path="/get-verified"   element={<VerificationPage />} />
        <Route path="/p/:postId"      element={<PostPage />} />
        <Route path="/:username"      element={<ProfilePage />} />
      </Route>

      <Route path="/admin/*" element={<AdminOnly><AdminPage /></AdminOnly>} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
