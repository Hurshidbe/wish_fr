import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const AuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshAuth } = useAuth();
  
  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    
    if (token) {
      // Save token
      localStorage.setItem('accessToken', token);
      
      // Get user data using the token
      import('../services/api').then(({ apiService }) => {
        apiService.getCurrentUser()
          .then((user: any) => {
            localStorage.setItem('user', JSON.stringify(user));
            
            // Get redirect from sessionStorage (set by Login/Register page before OAuth)
            const redirectParam = sessionStorage.getItem('redirect') || '/dashboard';
            sessionStorage.removeItem('redirect'); // Clear after use
            
            // Decode the redirect URL
            const redirectUrl = decodeURIComponent(redirectParam);
            
            // Refresh auth context and navigate to redirect
            refreshAuth();
            navigate(redirectUrl, { replace: true });
          })
          .catch(() => {
            navigate('/login');
          });
      });
    } else {
      navigate('/login');
    }
  }, [location, navigate, refreshAuth]);
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Logging you in...</p>
      </div>
    </div>
  );
};

export default AuthCallback;
