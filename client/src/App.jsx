import 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import AuthPage from './pages/AuthPage';
import ReceiptUpload from './pages/ReceiptUpload';
import ValidationQueue from './pages/ValidationQueue';
import PriceSearch from './pages/PriceSearch';
import Dashboard from './pages/Dashboard';
import TermsOfService from './pages/TermsOfService';

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="search" element={<PriceSearch />} />
            <Route path="upload" element={
              <ProtectedRoute>
                <ReceiptUpload />
              </ProtectedRoute>
            } />
            <Route path="validate" element={
              <ProtectedRoute>
                <ValidationQueue />
              </ProtectedRoute>
            } />
            <Route path="dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="terms" element={<TermsOfService />} />
            <Route path="login" element={<AuthPage mode="login" />} />
            <Route path="signup" element={<AuthPage mode="signup" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
