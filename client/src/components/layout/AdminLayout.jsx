import { Outlet } from 'react-router-dom';
import ErrorBoundary from '../common/ErrorBoundary';

const AdminLayout = () => {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </div>
  );
};

export default AdminLayout;
