import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Spinner from '../common/Spinner';

const DASHBOARD_ROUTES = {
  candidate: '/jobs',
  company: '/company/dashboard',
  admin: '/admin/dashboard',
};

const GuestOnlyRoute = () => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner fullPage text="Loading..." />;

  if (isAuthenticated) {
    const from = location.state?.from?.pathname;
    const redirectTo =
      from && from !== '/' && from !== '/login' && from !== '/register'
        ? from
        : DASHBOARD_ROUTES[user?.role] || '/jobs';
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
};

export default GuestOnlyRoute;
