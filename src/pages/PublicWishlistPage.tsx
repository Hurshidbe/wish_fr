import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiService } from '../services/api';
import { socketService } from '../services/socket';
import { useAuth } from '../contexts/AuthContext';
import type { Wishlist, WishItem } from '../types';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';

const PublicWishlistPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user, isAuthenticated } = useAuth();
  const [wishlist, setWishlist] = useState<Wishlist | null>(null);
  const [items, setItems] = useState<WishItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<WishItem | null>(null);
  const [contributionAmount, setContributionAmount] = useState('');
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ type: 'reserve' | 'contribute'; itemId: string } | null>(null);

  // Calculate deadline status for background color
  const getDeadlineStatus = () => {
    if (!wishlist?.deadline) return 'default';
    const now = new Date();
    const deadline = new Date(wishlist.deadline);
    const diffTime = deadline.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'expired'; // Tugagan
    if (diffDays <= 2) return 'urgent'; // 1-2 kun - qizil
    if (diffDays <= 7) return 'soon'; // 2-7 kun - sariq
    return 'default'; // 7+ kun - yashil
  };

  // Get background class based on deadline
  const getBackgroundClass = () => {
    const status = getDeadlineStatus();
    switch (status) {
      case 'urgent':
        return 'bg-gradient-to-br from-red-100 via-red-200 to-pink-200';
      case 'soon':
        return 'bg-gradient-to-br from-amber-100 via-yellow-200 to-orange-200';
      case 'expired':
        return 'bg-gradient-to-br from-gray-200 via-gray-300 to-slate-300';
      default:
        return 'bg-gradient-to-br from-green-100 via-emerald-200 to-teal-200';
    }
  };

  // Countdown timer function
  const calculateTimeLeft = () => {
    if (!wishlist?.deadline) {
      setTimeLeft('');
      return;
    }

    const now = new Date().getTime();
    const deadline = new Date(wishlist.deadline).getTime();
    const difference = deadline - now;

    if (difference > 0) {
      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setTimeLeft(`${days}d:${hours}h:${minutes}m:${seconds}s`);
    } else {
      setTimeLeft('Ended');
    }
  };

  useEffect(() => {
    if (slug) {
      loadWishlist();
      loadItems();
      
      // Connect to WebSocket for real-time updates
      socketService.connect();
      socketService.joinWishlist(slug);
      
      // Listen for real-time updates
      socketService.onItemCreated((item) => {
        setItems(prev => [...prev, item]);
      });
      
      socketService.onItemUpdated((item) => {
        setItems(prev => prev.map(i => i.id === item.id ? item : i));
      });
      
      socketService.onItemDeleted(({ id }) => {
        setItems(prev => prev.filter(i => i.id !== id));
      });
      
      socketService.onItemReserved((data) => {
        console.log('Item reserved event received:', data);
        // Update the specific item in the state
        setItems(prev => prev.map(item => 
          item.id === data.itemId 
            ? { ...item, reservation: data.reserved ? { id: 'reserved', createdAt: new Date() } : null, isReserved: data.reserved }
            : item
        ));
        // Show confetti animation when item is reserved
        if (data.reserved) {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#8B5CF6', '#EC4899', '#10B981', '#F59E0B']
          });
        }
      });
      
      socketService.onItemUnreserved((data) => {
        console.log('Item unreserved event received:', data);
        // Update the specific item in the state
        setItems(prev => prev.map(item => 
          item.id === data.itemId 
            ? { ...item, reservation: null }
            : item
        ));
      });
      
      socketService.onItemContribution((data) => {
        console.log('Contribution event received:', data);
        // Update the specific item in the state
        setItems(prev => prev.map(item => 
          item.id === data.itemId 
            ? { 
                ...item, 
                totalContributed: data.totalContributed,
                fundingStatus: data.status
              }
            : item
        ));
        // Show confetti when item is fully funded
        if (data.isFunded) {
          confetti({
            particleCount: 150,
            spread: 100,
            origin: { y: 0.6 },
            colors: ['#10B981', '#34D399', '#6EE7B7']
          });
        }
      });

      return () => {
        socketService.leaveWishlist(slug);
        socketService.removeAllListeners();
      };
    }
  }, [slug]);

  // Countdown timer effect
  useEffect(() => {
    calculateTimeLeft();
    
    const timer = setInterval(() => {
      calculateTimeLeft();
    }, 1000);

    return () => clearInterval(timer);
  }, [wishlist?.deadline]);

  // Handle pending action after login
  useEffect(() => {
    if (isAuthenticated && pendingAction) {
      const { type, itemId } = pendingAction;
      setPendingAction(null);
      setShowAuthModal(false);
      
      if (type === 'reserve') {
        handleReserve(itemId);
      } else if (type === 'contribute') {
        handleContribute(itemId);
      }
    }
  }, [isAuthenticated, pendingAction]);

  const loadWishlist = async () => {
    if (!slug) return;
    
    try {
      const data = await apiService.getWishlistBySlug(slug);
      setWishlist(data);
    } catch (error) {
      toast.error('❌ Wishlist not found');
    }
  };

  const loadItems = async () => {
    if (!slug) return;
    
    try {
      const data = await apiService.getWishlistBySlug(slug);
      setItems(data.items || []);
    } catch (error) {
      toast.error('❌ Error loading gifts');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReserve = async (itemId: string) => {
    if (!isAuthenticated) {
      setPendingAction({ type: 'reserve', itemId });
      setShowAuthModal(true);
      return;
    }
    try {
      await apiService.reserveItem(itemId);
      toast.success('✅ Gift reserved!');
      // Show confetti animation
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#8B5CF6', '#EC4899', '#10B981', '#F59E0B']
      });
    } catch (error: any) {
      toast.error(error.response?.data?.message || '❌ Error reserving');
    }
  };

  const handleContribute = async (itemId: string) => {
    if (!isAuthenticated) {
      setPendingAction({ type: 'contribute', itemId });
      setShowAuthModal(true);
      return;
    }
    if (!contributionAmount || parseFloat(contributionAmount) <= 0) {
      toast.error('❌ Please enter an amount');
      return;
    }

    try {
      await apiService.contributeToItem(itemId, parseFloat(contributionAmount));
      toast.success('✅ Contribution added!');
      setContributionAmount('');
      setSelectedItem(null);
      
      // Reload items to get updated contribution status
      await loadItems();
    } catch (error: any) {
      toast.error(error.response?.data?.message || '❌ Error adding contribution');
    }
  };

  if (isLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${getBackgroundClass()}`}>
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full mb-4">
            <svg className="animate-spin h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!wishlist) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${getBackgroundClass()}`}>
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-red-100 rounded-full mb-4">
            <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Wishlist Not Found</h2>
          <p className="text-gray-600 mb-6">This wishlist doesn't exist or has been deleted</p>
          <Link to="/" className="surprise-button">
            Go to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${getBackgroundClass()}`}>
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
              {isAuthenticated ? (
                <Link to="/dashboard" className="text-purple-600 hover:text-purple-700 font-medium">
                  My Dashboard
                </Link>
              ) : (
                <Link to={`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`} className="text-purple-600 hover:text-purple-700 font-medium">
                  Login / Register
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Wishlist Header */}
        <div className="text-center mb-12">
          {wishlist.owner?.avatar ? (
            <a 
              href={`/profile/${wishlist.owner.id}`}
              className="inline-flex items-center justify-center w-24 h-24 rounded-full mb-6 shadow-lg ring-4 ring-purple-200 hover:ring-purple-400 transition-all transform hover:scale-105"
            >
              <img 
                src={wishlist.owner.avatar} 
                alt={wishlist.owner.name} 
                className="w-24 h-24 rounded-full object-cover"
              />
            </a>
          ) : (
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full mb-6 text-5xl shadow-lg ring-4 ring-purple-200">
              🎁
            </div>
          )}
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
            {wishlist.title}
          </h1>
          <p className="text-base text-gray-500 mb-4">
            by <a href={`/profile/${wishlist.owner?.id}`} className="text-purple-600 hover:text-purple-700 font-medium">{wishlist.owner?.name || 'Anonymous'}</a>
          </p>
          {wishlist.description && (
            <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">{wishlist.description}</p>
          )}
          <div className="mt-8 flex items-center justify-center space-x-6 text-base text-gray-500">
            {wishlist.deadline && (
              <div className="flex items-center space-x-2 bg-white px-4 py-2 rounded-full shadow-md border border-purple-100">
                <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="font-semibold text-purple-600">{timeLeft}</span>
              </div>
            )}
            <div className="flex items-center space-x-2 bg-white px-4 py-2 rounded-full shadow-md border border-purple-100">
              <svg className="w-5 h-5 text-pink-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 3.636l-7.682 7.682a4.5 4.5 0 000 6.364L12 20.364z" />
              </svg>
              <span className="font-semibold">{items.length} gifts</span>
            </div>
          </div>
        </div>

        {/* Items Grid */}
        {items.length === 0 ? (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full mb-4">
              <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No gifts added yet</h3>
            <p className="text-gray-500">The wishlist owner will add gifts soon</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const isReserved = item.isReserved || !!item.reservation;
              const totalContributed = item.totalContributed || item.contributions?.reduce((sum: number, c: any) => sum + c.amount, 0) || 0;
              const isFunded = item.price ? totalContributed >= item.price : false;
              // If item is reserved, treat it as fully paid
              const isFullyReserved = isReserved || isFunded;
              const isFullyPaid = isFunded || isReserved;
              // Check if current user is the wishlist owner
              const isOwner = user && wishlist?.owner?.id === user.id;
              
              return (
                <div key={item.id} className="surprise-card p-5 relative group hover:shadow-xl transition-all duration-300 transform hover:scale-102">
                  {item.imageUrl && (
                    <div className="w-full h-48 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg mb-4 overflow-hidden relative group">
                      <img 
                        src={item.imageUrl} 
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </div>
                  )}
                  
                  <div className="mb-4 min-h-[120px]">
                    <h3 className="text-lg font-bold text-gray-800 mb-2 line-clamp-2">{item.name}</h3>
                    <div className="h-10 mb-2">
                      {item.description ? (
                        <p className="text-gray-600 text-sm leading-relaxed line-clamp-2">{item.description}</p>
                      ) : (
                        <div className="h-10"></div>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">${item.price || 0}</span>
                    </div>
                  </div>

                  {/* Real-time Status - Compact */}
                  <div className="mb-4 p-3 rounded-lg bg-gradient-to-r from-gray-50 to-purple-50 border border-purple-200">
                    <div className="flex items-center justify-between text-sm font-bold mb-2">
                      {isFullyReserved ? (
                        <span className="flex items-center text-red-600 bg-red-50 px-2 py-1 rounded-full text-xs">
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Fully Reserved
                        </span>
                      ) : (
                        <span className="flex items-center text-green-600 bg-green-50 px-2 py-1 rounded-full text-xs">
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Available
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold text-gray-800">
                      {isFullyPaid ? (
                        <span className="text-green-600 flex items-center bg-green-50 px-2 py-1 rounded-full text-xs">
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Fully Paid!
                        </span>
                      ) : (
                        <span className="text-purple-600 flex items-center bg-purple-50 px-2 py-1 rounded-full text-xs">
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {totalContributed}$ / {item.price}$
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Contribution Progress Bar - Compact */}
                  {totalContributed > 0 && !isFullyPaid && (
                    <div className="mb-4">
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-purple-500 via-pink-500 to-purple-600 h-3 rounded-full transition-all duration-500 ease-out"
                          style={{ width: `${item.price ? Math.min((totalContributed / item.price) * 100, 100) : 0}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex space-x-2">
                    {!isFullyReserved && !isFunded && !isOwner && (
                      <button
                        onClick={() => handleReserve(item.id)}
                        className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-3 py-2 rounded-lg text-center text-sm font-medium hover:from-green-600 hover:to-emerald-700 transition-all duration-300 transform hover:scale-105 shadow flex items-center justify-center"
                      >
                        Reserve
                      </button>
                    )}
                    
                    {isFullyReserved && (
                      <div className="flex-1 bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-3 py-2 rounded-lg text-center text-sm font-medium shadow flex items-center justify-center">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Fully Reserved
                      </div>
                    )}
                    
                    {!isFullyReserved && !isFunded && !isOwner && (
                      <button
                        onClick={() => setSelectedItem(item)}
                        className="flex-1 bg-gradient-to-r from-amber-400 to-orange-500 text-white px-3 py-2 rounded-lg text-center text-sm font-medium hover:from-amber-500 hover:to-orange-600 transition-all duration-300 transform hover:scale-105 shadow flex items-center justify-center"
                      >
                        Contribute
                      </button>
                    )}
                  </div>

                  {/* Product Link */}
                  {(item.productUrl || item.productLink) && (
                    <a
                      href={item.productLink || item.productUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center text-base text-purple-600 hover:text-purple-800"
                    >
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                      View Product
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Contribution Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">
                Add Contribution
              </h3>
              <button
                onClick={() => {
                  setSelectedItem(null);
                  setContributionAmount('');
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Needed:</span>
                <span className="font-semibold">${selectedItem.price}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Raised:</span>
                <span className="font-semibold text-green-600">
                  ${selectedItem.contributions?.reduce((sum, c) => sum + c.amount, 0) || 0}
                </span>
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                How much would you like to contribute?
              </label>
              <input
                id="amount"
                type="number"
                value={contributionAmount}
                onChange={(e) => setContributionAmount(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="0.00"
                step="0.01"
                required
              />
            </div>

            <div className="flex space-x-2">
              <button
                onClick={() => {
                  setSelectedItem(null);
                  setContributionAmount('');
                }}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleContribute(selectedItem.id)}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-colors"
              >
                Contribute
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Login Required</h3>
              <p className="text-gray-500">Please login or register to continue</p>
            </div>
            
            <div className="space-y-3">
              <Link
                to={`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`}
                onClick={() => setShowAuthModal(false)}
                className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:from-purple-500 hover:to-pink-500 transition-all flex items-center justify-center"
              >
                Login
              </Link>
              <Link
                to={`/register?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`}
                onClick={() => setShowAuthModal(false)}
                className="w-full py-3 px-4 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-center"
              >
                Register
              </Link>
            </div>
            
            <button
              onClick={() => {
                setShowAuthModal(false);
                setPendingAction(null);
              }}
              className="mt-4 w-full text-gray-500 hover:text-gray-700 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublicWishlistPage;
