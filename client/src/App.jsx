import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import AuthPage from './pages/AuthPage';
import ReceiptUpload from './pages/ReceiptUpload';
import ValidationQueue from './pages/ValidationQueue';
import PriceSearch from './pages/PriceSearch';
import Dashboard from './pages/Dashboard';
import TermsOfService from './pages/TermsOfService';

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="search" element={<PriceSearch />} />
          <Route path="upload" element={<ReceiptUpload />} />
          <Route path="validate" element={<ValidationQueue />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="terms" element={<TermsOfService />} />
          <Route path="login" element={<AuthPage mode="login" />} />
          <Route path="signup" element={<AuthPage mode="signup" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
