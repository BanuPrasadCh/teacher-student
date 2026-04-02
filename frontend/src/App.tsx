import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import TeacherDashboard from './pages/TeacherDashboard';
import Login from './pages/Login';

function ProtectedRoute({ children, allowedRole }: { children: JSX.Element, allowedRole: string }) {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (role !== allowedRole) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  return (
    <Router>
      <Routes>
        {/* Default route pushes to login */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        
        {/* Public Login */}
        <Route path="/login" element={<Login />} />
        
        {/* Protected Role-Based Dashboards */}
        <Route path="/teacher/*" element={
          <ProtectedRoute allowedRole="teacher">
            <TeacherDashboard />
          </ProtectedRoute>
        } />

        {/* Future Stubs */}
        <Route path="/student/*" element={
          <ProtectedRoute allowedRole="student">
            <div className="text-white p-8">Student Dashboard Pipeline is starting soon...</div>
          </ProtectedRoute>
        } />
        
        <Route path="/admin/*" element={
          <ProtectedRoute allowedRole="admin">
            <div className="text-white p-8">Admin Dashboard Pipeline is starting soon...</div>
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}

export default App;
