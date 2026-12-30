import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Spinner from '../common/Spinner';
import { getDashboardRoute } from '../../utils/routes';

const CandidateRoute = () => {
  const { isAuthenticated, isCandidate, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner fullPage text="Verifying session..." />;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isCandidate) {
    return <Navigate to={getDashboardRoute(user?.role)} replace />;
  }

  return <Outlet />;
};

export default CandidateRoute;
