import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Spinner from '../common/Spinner';
import { getSafePostAuthRedirect } from '../../utils/routes';

const GuestOnlyRoute = () => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner fullPage text="Loading..." />;

  if (isAuthenticated) {
    return <Navigate to={getSafePostAuthRedirect(location, user?.role)} replace />;
  }

  return <Outlet />;
};

export default GuestOnlyRoute;
