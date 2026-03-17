import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { Toaster } from 'react-hot-toast';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import HistoryPage from './pages/HistoryPage';
import ProtectedRoute from './components/ProtectedRoute';
import PublicWishlistPage from './pages/PublicWishlistPage';
import WishlistDetailPage from './pages/WishlistDetailPage';
import AuthCallback from './components/AuthCallback';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/w/:slug" element={<PublicWishlistPage />} />
            <Route 
              path="/wishlist/:id" 
              element={
                <ThemeProvider>
                  <ProtectedRoute>
                    <WishlistDetailPage />
                  </ProtectedRoute>
                </ThemeProvider>
              } 
            />
            <Route 
              path="/dashboard" 
              element={
                <ThemeProvider>
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                </ThemeProvider>
              } 
            />
            <Route 
              path="/profile" 
              element={
                <ThemeProvider>
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                </ThemeProvider>
              } 
            />
            <Route 
              path="/history" 
              element={
                <ThemeProvider>
                  <ProtectedRoute>
                    <HistoryPage />
                  </ProtectedRoute>
                </ThemeProvider>
              } 
            />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Routes>
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'white',
                color: '#374151',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                border: '1px solid #e5e7eb',
                borderRadius: '0.75rem',
              },
            }}
          />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
