import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login.jsx'
import Layout from './components/Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import WarrantyCards from './pages/WarrantyCards.jsx'
import FollowUp from './pages/FollowUp.jsx'
import ProviderHandle from './pages/ProviderHandle.jsx'
import AdminManagement from './pages/AdminManagement.jsx'
import OperationLogs from './pages/OperationLogs.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="warranty-cards" element={<WarrantyCards />} />
        <Route path="follow-up" element={<FollowUp />} />
        <Route path="provider-handle" element={<ProviderHandle />} />
        <Route path="admin" element={<AdminManagement />} />
        <Route path="logs" element={<OperationLogs />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default App
