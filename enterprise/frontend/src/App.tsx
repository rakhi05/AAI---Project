import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Chat from './pages/Chat';
import Documents from './pages/Documents';
import Login from './pages/Login';
import Register from './pages/Register';
import OcrAblation from './pages/OcrAblation';
import AdminLogin from './admin/AdminLogin';
import AdminPanel from './admin/AdminPanel';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminPanel />} />
          <Route path="/" element={<Home />} />
          <Route path="/chat" element={<Layout />}>
            <Route index element={<Chat />} />
            <Route path=":conversationId" element={<Chat />} />
          </Route>
          <Route path="/documents" element={<Layout />}>
            <Route index element={<Documents />} />
          </Route>
          <Route path="/ocr-ablation" element={<Layout />}>
            <Route index element={<OcrAblation />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
