import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import ContactsPage from './pages/ContactsPage.jsx';
import ContactDetailPage from './pages/ContactDetailPage.jsx';
import PipelinePage from './pages/PipelinePage.jsx';
import RemindersPage from './pages/RemindersPage.jsx';

function PlaceholderPage({ title }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1 text-sm text-slate-600">Coming in the next step.</p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/contacts" element={<ContactsPage />} />
            <Route path="/contacts/:id" element={<ContactDetailPage />} />
            <Route path="/pipeline" element={<PipelinePage />} />
            <Route path="/reminders" element={<RemindersPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/contacts" replace />} />
      </Routes>
    </AuthProvider>
  );
}
