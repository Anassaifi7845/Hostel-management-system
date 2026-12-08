import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { PublicLayout } from './components/layout/PublicLayout';
import { DashboardLayout } from './components/layout/AppShell';
import Home from './pages/Home';
import HowItWorks from './pages/HowItWorks';
import Report from './pages/Report';
import Track from './pages/Track';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import Overview from './pages/dashboard/Overview';
import ComplaintsPage from './pages/dashboard/ComplaintsPage';
import ComplaintDetail from './pages/dashboard/ComplaintDetail';
import TechniciansPage from './pages/dashboard/TechniciansPage';
import NotificationsPage from './pages/dashboard/NotificationsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/report" element={<Report />} />
          <Route path="/track" element={<Track />} />
          <Route path="/track/:id" element={<Track />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Overview />} />
          <Route path="/dashboard/complaints" element={<ComplaintsPage />} />
          <Route path="/dashboard/jobs" element={<ComplaintsPage />} />
          <Route path="/dashboard/complaints/:id" element={<ComplaintDetail />} />
          <Route path="/dashboard/technicians" element={<TechniciansPage />} />
          <Route path="/dashboard/notifications" element={<NotificationsPage />} />
        </Route>
      </Routes>
    </>
  );
}
