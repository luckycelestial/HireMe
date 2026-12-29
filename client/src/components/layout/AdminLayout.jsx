import { Outlet } from 'react-router-dom';

const AdminLayout = () => (
  <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <Outlet />
  </div>
);

export default AdminLayout;
