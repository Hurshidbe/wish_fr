import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiService } from '../services/api';
import type { Wishlist } from '../types';

const PublicProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<{ name: string; avatar?: string } | null>(null);
  const [wishlists, setWishlists] = useState<Wishlist[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch user's public wishlists
        const data = await apiService.getUserPublicWishlists(id!);
        setWishlists(data);
        
        // Get owner info from first wishlist if available
        if (data.length > 0 && data[0].owner) {
          setProfile(data[0].owner);
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchData();
    }
  }, [id]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm shadow-sm border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center space-x-2">
              <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                </svg>
              </div>
              <h1 className="text-xl font-bold text-gray-800">Wish App</h1>
            </Link>
            
            <div className="flex items-center space-x-4">
              <Link to={`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`} className="text-purple-600 hover:text-purple-700 font-medium">
                Login / Register
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Profile Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          {profile?.avatar ? (
            <img 
              src={profile.avatar} 
              alt={profile.name} 
              className="w-32 h-32 rounded-full mx-auto mb-6 shadow-lg ring-4 ring-purple-200"
            />
          ) : (
            <div className="w-32 h-32 rounded-full mx-auto mb-6 bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-5xl shadow-lg ring-4 ring-purple-200">
              {profile?.name?.charAt(0).toUpperCase() || '?'}
            </div>
          )}
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            {profile?.name || 'User'}
          </h1>
          <p className="text-gray-500">
            {wishlists.length} {wishlists.length === 1 ? 'public wishlist' : 'public wishlists'}
          </p>
        </div>

        {/* Wishlists Grid */}
        {wishlists.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlists.map((wishlist) => (
              <Link
                key={wishlist.id}
                to={`/w/${wishlist.publicSlug}`}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 overflow-hidden border border-purple-100"
              >
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-800 mb-2 truncate">
                    {wishlist.title}
                  </h3>
                  {wishlist.description && (
                    <p className="text-gray-500 text-sm mb-4 line-clamp-2">
                      {wishlist.description}
                    </p>
                  )}
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>{wishlist.items?.length || 0} items</span>
                    <span className="text-purple-600 font-medium">View →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📦</div>
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">No public wishlists</h2>
            <p className="text-gray-500">This user doesn't have any public wishlists yet.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default PublicProfilePage;
