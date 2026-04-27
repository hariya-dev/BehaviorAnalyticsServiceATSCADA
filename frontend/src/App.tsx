import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './services/auth-context';
import { ThemeProvider } from './services/theme-context';
import { ToastProvider } from './components/toast-notification';
import { Layout } from './components/layout';
import { LoginPage } from './pages/login-page';
import { DashboardPage } from './pages/dashboard-page';
import { EventsPage } from './pages/events-page';
import { CustomersPage } from './pages/customers-page';
import { CustomerDetailPage } from './pages/customer-detail-page';
import { CampaignListPage } from './pages/campaign-list-page';
import { CampaignEditorPage } from './pages/campaign-editor-page';
import { CampaignDetailPage } from './pages/campaign-detail-page';
import { ReportsPage } from './pages/reports-page';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<DashboardPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/customers/:email" element={<CustomerDetailPage />} />
              <Route path="/campaigns" element={<CampaignListPage />} />
              <Route path="/campaigns/new" element={<CampaignEditorPage />} />
              <Route path="/campaigns/:id/edit" element={<CampaignEditorPage />} />
              <Route path="/campaigns/:id" element={<CampaignDetailPage />} />
              <Route path="/reports" element={<ReportsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
