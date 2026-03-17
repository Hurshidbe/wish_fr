import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { apiService } from "../services/api";
import { socketService } from "../services/socket";
import toast from "react-hot-toast";
import type { Wishlist } from "../types";

// Animal avatar options
const AVATAR_OPTIONS = [
  "🐶",
  "🐱",
  "🐭",
  "🐹",
  "🐰",
  "🦊",
  "🐻",
  "🐼",
  "🐨",
  "🐯",
  "🦁",
  "🐮",
  "🐷",
  "🐸",
  "🐵",
  "🐔",
  "🐧",
  "🐦",
  "🐤",
  "🦆",
  "🦅",
  "🦉",
  "🦇",
  "🐺",
  "🐗",
  "🐴",
  "🦄",
  "🐝",
  "🐛",
  "🦋",
  "🐌",
  "🐞",
];

// Helper function to get item status
const getItemStatus = (item: any) => {
  const price = item.price || 0;
  const contributions = item.contributions || [];
  const totalContributed = contributions.reduce(
    (sum: number, c: any) => sum + c.amount,
    0,
  );
  const isReserved = !!item.reservation;
  const isFullyFunded = totalContributed >= price;

  // If item is fully reserved, treat it as fully paid (show price as collected)
  const displayAmount = isReserved && !isFullyFunded ? price : totalContributed;

  // If item is reserved OR fully funded, show "Fully Reserved" - unified status
  if (isReserved || isFullyFunded) {
    return {
      status: "Fully Reserved",
      color:
        "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
      progress: 100,
      displayAmount,
    };
  } else if (totalContributed > 0) {
    return {
      status: "Payment in Progress",
      color:
        "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
      progress: (totalContributed / price) * 100,
      displayAmount,
    };
  } else {
    return {
      status: "Available",
      color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
      progress: 0,
      displayAmount: 0,
    };
  }
};

const DashboardPage: React.FC = () => {
  const { user, logout, updateUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [wishlists, setWishlists] = useState<Wishlist[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newWishlist, setNewWishlist] = useState({
    title: "",
    description: "",
    deadline: "",
    isPublic: true,
  });
  const [isCreating, setIsCreating] = useState(false);
  const [showAvatarSelector, setShowAvatarSelector] = useState(false);

  // Helper function to get deadline status color
  const getDeadlineColor = (deadline?: string) => {
    if (!deadline || deadline === "") return "";

    const now = new Date();
    const deadlineDate = new Date(deadline);

    if (isNaN(deadlineDate.getTime())) return "";

    const diffTime = deadlineDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return "border-l-4 border-l-red-500";
    }
    if (diffDays <= 2) {
      return "border-l-4 border-l-red-500";
    }
    if (diffDays <= 7) {
      return "border-l-4 border-l-yellow-500";
    }
    return "border-l-4 border-l-green-500";
  };

  const [selectedWishlistId, setSelectedWishlistId] = useState<string>("");
  const [newItem, setNewItem] = useState({
    name: "",
    description: "",
    price: "",
    imageUrl: "",
    productLink: "",
  });
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);

  useEffect(() => {
    fetchWishlists();

    // Connect to socket and listen for real-time updates
    socketService.connect();

    // Join user's room for real-time updates
    if (user?.id) {
      socketService.joinUser(user.id);
    }

    // Listen for wishlist created
    const handleWishlistCreated = (newWishlist: any) => {
      setWishlists((prev) => {
        // Check if already exists
        if (prev.some((w) => w.id === newWishlist.id)) {
          return prev;
        }
        return [...prev, newWishlist];
      });
    };

    // Listen for wishlist updated
    const handleWishlistUpdated = (updatedWishlist: any) => {
      setWishlists((prev) =>
        prev.map((w) => (w.id === updatedWishlist.id ? updatedWishlist : w)),
      );
    };

    // Listen for wishlist deleted
    const handleWishlistDeleted = (data: any) => {
      setWishlists((prev) => prev.filter((w) => w.id !== data.id));
    };

    // Listen for item created - just refetch
    const handleItemCreated = (data: any) => {
      console.log("Item created event received:", data);
      fetchWishlists();
    };

    // Listen for item updated - just refetch
    const handleItemUpdated = (data: any) => {
      console.log("Item updated event received:", data);
      fetchWishlists();
    };

    // Listen for item deleted - just refetch
    const handleItemDeleted = (data: any) => {
      console.log("Item deleted event received:", data);
      fetchWishlists();
    };

    // Listen for contribution updates - just refetch
    const handleContribution = (data: any) => {
      console.log("Contribution event received:", data);
      fetchWishlists();
    };

    // Listen for item reserved - just refetch
    const handleItemReserved = (data: any) => {
      console.log("Item reserved event received:", data);
      fetchWishlists();
    };

    // Register event listeners
    socketService.onWishlistCreated(handleWishlistCreated);
    socketService.onWishlistUpdated(handleWishlistUpdated);
    socketService.onWishlistDeleted(handleWishlistDeleted);
    socketService.onItemCreated(handleItemCreated);
    socketService.onItemUpdated(handleItemUpdated);
    socketService.onItemDeleted(handleItemDeleted);
    socketService.onItemContribution(handleContribution);
    socketService.onItemReserved(handleItemReserved);

    // Cleanup on unmount
    return () => {
      socketService.off("wishlist:created", handleWishlistCreated);
      socketService.off("wishlist:updated", handleWishlistUpdated);
      socketService.off("wishlist:deleted", handleWishlistDeleted);
      socketService.off("item:created", handleItemCreated);
      socketService.off("item:updated", handleItemUpdated);
      socketService.off("item:deleted", handleItemDeleted);
      socketService.off("item:contribution", handleContribution);
      socketService.off("item:reserved", handleItemReserved);
    };
  }, [user?.id]);

  const fetchWishlists = async () => {
    try {
      const data = await apiService.getMyWishlists();
      setWishlists(data);
    } catch (error) {
      console.error("Error fetching wishlists:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
      ];
      if (!allowedTypes.includes(file.type)) {
        toast.error("Only image files (JPEG, PNG, GIF, WebP) are allowed");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image size must not exceed 5MB");
        return;
      }

      setSelectedFile(file);
      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      // Clear URL input when file is selected
      setNewItem({ ...newItem, imageUrl: "" });
    }
  };

  const handleUrlChange = (url: string) => {
    setNewItem({ ...newItem, imageUrl: url });
    // Clear file when URL is entered
    if (url) {
      setSelectedFile(null);
      setImagePreview(null);
    } else {
      // Clear preview when URL is cleared
      setImagePreview(null);
    }
  };

  const clearImage = () => {
    setSelectedFile(null);
    setImagePreview(null);
    setNewItem({ ...newItem, imageUrl: "" });
  };

  const handleCreateWishlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWishlist.title.trim()) {
      toast.error("Please enter a wishlist name");
      return;
    }

    setIsCreating(true);
    try {
      const wishlist = await apiService.createWishlist(newWishlist);
      setWishlists([...wishlists, wishlist]);
      setShowCreateModal(false);
      setNewWishlist({
        title: "",
        description: "",
        deadline: "",
        isPublic: true,
      });
      toast.success("🎉 Wishlist created successfully!");
    } catch (error) {
      toast.error("Error creating wishlist");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteWishlist = async (id: string) => {
    if (!confirm("Are you sure you want to delete this wishlist?")) return;

    try {
      await apiService.deleteWishlist(id);
      setWishlists(wishlists.filter((w) => w.id !== id));
      toast.success("✅ Wishlist deleted");
    } catch (error) {
      toast.error("❌ Error deleting wishlist");
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name.trim() || !newItem.price) {
      toast.error("Please enter item name");
      return;
    }

    setIsAddingItem(true);
    try {
      let finalImageUrl = newItem.imageUrl;

      // If file is selected, upload to Cloudinary first
      if (selectedFile) {
        setIsUploading(true);
        try {
          const result = await apiService.uploadImage(selectedFile);
          finalImageUrl = result.imageUrl;
        } catch (uploadError) {
          toast.error("Error uploading image");
          setIsAddingItem(false);
          setIsUploading(false);
          return;
        } finally {
          setIsUploading(false);
        }
      }

      const item = await apiService.createWishItem({
        name: newItem.name,
        description: newItem.description || undefined,
        wishlistId: selectedWishlistId,
        imageUrl: finalImageUrl || undefined,
        productLink: newItem.productLink || undefined,
        price: newItem.price ? parseFloat(newItem.price) : undefined,
      });
      setWishlists(
        wishlists.map((w) =>
          w.id === selectedWishlistId
            ? { ...w, items: [...(w.items || []), item] }
            : w,
        ),
      );
      setShowAddItemModal(false);
      setNewItem({
        name: "",
        description: "",
        price: "",
        imageUrl: "",
        productLink: "",
      });
      setSelectedFile(null);
      setImagePreview(null);
      toast.success("✅ Item added");
    } catch (error) {
      toast.error("❌ Error adding item");
    } finally {
      setIsAddingItem(false);
    }
  };

  const handleDeleteItem = async (wishlistId: string, itemId: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;

    try {
      await apiService.deleteWishItem(itemId);

      setWishlists(
        wishlists.map((w) =>
          w.id === wishlistId
            ? {
                ...w,
                items: w.items?.filter((item: any) => item.id !== itemId),
              }
            : w,
        ),
      );

      toast.success("✅ Item deleted");
    } catch (error) {
      toast.error("❌ Error deleting item");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("🔗 Link copied!");
  };

  const publicLink = (slug: string) => `${window.location.origin}/w/${slug}`;

  // Dark mode specific classes
  const isDark = theme === "dark";
  const cardBg = isDark ? "bg-gray-800/90" : "bg-white";
  const cardBorder = isDark ? "border-gray-700" : "border-gray-100";
  const textPrimary = isDark ? "text-white" : "text-gray-800";
  const textSecondary = isDark ? "text-gray-400" : "text-gray-500";
  const inputBg = isDark
    ? "bg-gray-700 border-gray-600 text-white"
    : "bg-gray-50 border-gray-200 text-gray-800";

  if (isLoading) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${isDark ? "bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900" : "bg-gradient-to-br from-purple-50 via-white to-pink-50"}`}
      >
        <div className="text-center">
          <div className="relative inline-block">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-purple-500/30">
              <svg
                className="animate-spin h-10 w-10 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            </div>
            <div className="absolute inset-0 w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full animate-ping opacity-20"></div>
          </div>
          <p className={`text-lg font-medium ${textSecondary}`}>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen ${isDark ? "bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900" : "bg-gradient-to-br from-purple-50 via-white to-pink-50"}`}
    >
      {/* Navbar */}
      <nav
        className={`${cardBg} backdrop-blur-md shadow-lg border-b ${cardBorder} sticky top-0 z-40`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-br from-purple-600 via-pink-500 to-purple-600 rounded-xl shadow-lg shadow-purple-500/25">
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"
                  />
                </svg>
              </div>
              <h1
                className={`text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent`}
              >
                Wish App
              </h1>
            </div>

            {/* Right Side */}
            <div className="flex items-center space-x-4">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className={`p-2.5 rounded-xl transition-all duration-300 ${
                  isDark
                    ? "bg-gray-700 hover:bg-gray-600 text-yellow-400"
                    : "bg-purple-100 hover:bg-purple-200 text-purple-600"
                }`}
                title={
                  theme === "light"
                    ? "Switch to dark mode"
                    : "Switch to light mode"
                }
              >
                {theme === "light" ? (
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                )}
              </button>

              {/* User Avatar - navigate to profile */}
              <a
                href="/profile"
                className="flex items-center space-x-2 px-3 py-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-9 h-9 rounded-full shadow-md"
                  />
                ) : (
                  <div className="w-9 h-9 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-lg shadow-md">
                    {user?.name?.charAt(0).toUpperCase() || "👤"}
                  </div>
                )}
                <span className={`font-medium ${textPrimary}`}>
                  {user?.name}
                </span>
              </a>
            </div>
          </div>
        </div>
      </nav>

      {/* Profile Settings Panel */}
      {showAvatarSelector && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowAvatarSelector(false)}
          />
          <div className="absolute right-4 top-20">
            <div
              className={`${cardBg} rounded-2xl shadow-2xl border ${cardBorder} p-4 w-72 animate-in fade-in slide-in-from-top-2 duration-200`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className={`font-semibold ${textPrimary}`}>
                  Profile Settings
                </h3>
                <button
                  onClick={() => setShowAvatarSelector(false)}
                  className={`p-1 rounded-lg ${isDark ? "hover:bg-gray-700" : "hover:bg-gray-100"}`}
                >
                  <svg
                    className="w-5 h-5 text-gray-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="mb-4">
                <p className={`text-sm mb-2 ${textSecondary}`}>
                  Select Avatar:
                </p>
                <div className="grid grid-cols-8 gap-1 max-h-32 overflow-y-auto">
                  {AVATAR_OPTIONS.map((avatar) => (
                    <button
                      key={avatar}
                      onClick={() => {
                        updateUser({ ...user, avatar });
                        setShowAvatarSelector(false);
                        toast.success("✅ Avatar updated");
                      }}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg hover:scale-110 transition-transform ${
                        user?.avatar === avatar
                          ? "bg-purple-100 dark:bg-purple-900/40 ring-2 ring-purple-500"
                          : ""
                      }`}
                    >
                      {avatar}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  logout();
                  setShowAvatarSelector(false);
                }}
                className="w-full py-2.5 px-4 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors flex items-center justify-center space-x-2"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h2 className={`text-3xl font-bold ${textPrimary}`}>
              My Wishlists
            </h2>
            <p className={`mt-1 ${textSecondary}`}>Manage your wishlists</p>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="mt-4 sm:mt-0 px-6 py-3 bg-gradient-to-r from-purple-600 via-pink-500 to-purple-600 hover:from-purple-700 hover:via-pink-600 hover:to-purple-700 text-white rounded-xl font-semibold shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all duration-300 transform hover:-translate-y-0.5 flex items-center space-x-2"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span>New Wishlist</span>
          </button>
        </div>

        {/* Empty State */}
        {wishlists.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div
              className={`${cardBg} rounded-3xl shadow-xl border ${cardBorder} p-12 text-center max-w-md w-full`}
            >
              <div className="w-24 h-24 bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg
                  className="w-12 h-12 text-purple-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"
                  />
                </svg>
              </div>
              <h3 className={`text-xl font-bold ${textPrimary} mb-2`}>
                No wishlists yet
              </h3>
              <p className={`${textSecondary} mb-6`}>
                Create your first wishlist and share with friends
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 via-pink-500 to-purple-600 hover:from-purple-700 hover:via-pink-600 hover:to-purple-700 text-white rounded-xl font-semibold shadow-lg shadow-purple-500/25 transition-all duration-300 transform hover:-translate-y-0.5"
              >
                Create First Wishlist
              </button>
            </div>
          </div>
        ) : (
          /* Wishlist Grid */
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {wishlists.map((wishlist) => {
              return (
                <div
                  key={wishlist.id}
                  className={`${cardBg} rounded-2xl shadow-lg border ${cardBorder} overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${getDeadlineColor(wishlist.deadline)}`}
                >
                  {/* Card Header */}
                  <div className="p-5 border-b border-gray-100 dark:border-gray-700">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3
                          className={`text-xl font-bold ${textPrimary} truncate`}
                        >
                          {wishlist.title}
                        </h3>
                        {wishlist.description && (
                          <p
                            className={`text-sm ${textSecondary} mt-1 line-clamp-2`}
                          >
                            {wishlist.description}
                          </p>
                        )}
                        {wishlist.deadline && (
                          <div
                            className={`flex items-center space-x-1.5 text-sm ${textSecondary} mt-2`}
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                              />
                            </svg>
                            <span>
                              {new Date(wishlist.deadline).toLocaleDateString(
                                "uz-UZ",
                              )}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center space-x-1 ml-3">
                        <button
                          onClick={() =>
                            copyToClipboard(
                              publicLink(wishlist.publicSlug || ""),
                            )
                          }
                          className={`p-2 rounded-xl transition-colors ${
                            isDark
                              ? "hover:bg-gray-700 text-purple-400 hover:text-purple-300"
                              : "hover:bg-purple-50 text-purple-600 hover:text-purple-700"
                          }`}
                          title="Share"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDeleteWishlist(wishlist.id)}
                          className={`p-2 rounded-xl transition-colors ${
                            isDark
                              ? "hover:bg-red-900/30 text-red-400 hover:text-red-300"
                              : "hover:bg-red-50 text-red-500 hover:text-red-600"
                          }`}
                          title="Delete"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="p-5">
                    {wishlist.items && wishlist.items.length > 0 ? (
                      <div className="space-y-4">
                        {wishlist.items.map((item: any) => {
                          const itemStatus = getItemStatus(item);
                          const price = item.price || 0;

                          return (
                            <div
                              key={item.id}
                              className={`p-4 rounded-xl ${isDark ? "bg-gray-700/50" : "bg-gray-50"} transition-all duration-200 hover:scale-[1.02]`}
                            >
                              <div className="flex items-start space-x-3">
                                {item.imageUrl ? (
                                  <img
                                    src={item.imageUrl}
                                    alt={item.name}
                                    className="w-14 h-14 object-cover rounded-lg flex-shrink-0"
                                  />
                                ) : (
                                  <div className="w-14 h-14 rounded-lg flex-shrink-0 bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 flex items-center justify-center">
                                    <svg
                                      className="w-6 h-6 text-purple-400"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"
                                      />
                                    </svg>
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between">
                                    <div className="min-w-0 flex-1">
                                      <p
                                        className={`font-semibold ${textPrimary} truncate`}
                                      >
                                        {item.name}
                                      </p>
                                      <div className="flex items-center space-x-2">
                                        <p
                                          className={`text-sm font-medium ${textSecondary}`}
                                        >
                                          ${price.toFixed(2)}
                                        </p>
                                        {(item.productLink ||
                                          item.productUrl) && (
                                          <a
                                            href={
                                              item.productLink ||
                                              item.productUrl
                                            }
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) => e.stopPropagation()}
                                            className="text-xs text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300"
                                          >
                                            View Product
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                    <button
                                      onClick={() =>
                                        handleDeleteItem(wishlist.id, item.id)
                                      }
                                      className={`p-1.5 rounded-lg transition-colors ${
                                        isDark
                                          ? "hover:bg-red-900/30 text-red-400"
                                          : "hover:bg-red-50 text-red-500"
                                      }`}
                                    >
                                      <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          strokeWidth={2}
                                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                        />
                                      </svg>
                                    </button>
                                  </div>

                                  {/* Progress Section */}
                                  <div className="mt-3">
                                    <div className="flex items-center justify-between mb-1.5">
                                      <span
                                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${itemStatus.color}`}
                                      >
                                        {itemStatus.status}
                                      </span>
                                      <span
                                        className={`text-xs ${textSecondary}`}
                                      >
                                        ${itemStatus.displayAmount.toFixed(2)} /
                                        ${price.toFixed(2)}
                                      </span>
                                    </div>

                                    {/* Progress Bar */}
                                    <div
                                      className={`h-2 rounded-full overflow-hidden ${isDark ? "bg-gray-600" : "bg-gray-200"}`}
                                    >
                                      <div
                                        className={`h-full rounded-full transition-all duration-500 ${
                                          itemStatus.progress === 100
                                            ? itemStatus.status ===
                                              "Fully Reserved"
                                              ? "bg-gradient-to-r from-purple-500 to-purple-600"
                                              : "bg-gradient-to-r from-green-500 to-emerald-500"
                                            : itemStatus.progress > 0
                                              ? "bg-gradient-to-r from-yellow-500 to-orange-500"
                                              : "bg-gradient-to-r from-blue-500 to-cyan-500"
                                        }`}
                                        style={{
                                          width: `${Math.min(itemStatus.progress, 100)}%`,
                                        }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className={`text-center py-8 ${textSecondary}`}>
                        <svg
                          className="w-12 h-12 mx-auto mb-3 opacity-50"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                          />
                        </svg>
                        <p className="text-sm">No items yet</p>
                      </div>
                    )}

                    {/* Add Item Button */}
                    <button
                      onClick={() => {
                        setSelectedWishlistId(wishlist.id);
                        setShowAddItemModal(true);
                      }}
                      className="w-full mt-4 py-2.5 px-4 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white rounded-xl font-medium shadow-lg shadow-green-500/20 hover:shadow-green-500/30 transition-all duration-300 transform hover:-translate-y-0.5 flex items-center justify-center space-x-2"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 4v16m8-8H4"
                        />
                      </svg>
                      <span>Add Item</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Add Item Modal */}
      {showAddItemModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div
            className={`${cardBg} rounded-2xl shadow-2xl border ${cardBorder} w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto`}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className={`text-xl font-bold ${textPrimary}`}>
                Add New Item
              </h3>
              <button
                onClick={() => {
                  setShowAddItemModal(false);
                  setNewItem({
                    name: "",
                    description: "",
                    price: "",
                    imageUrl: "",
                    productLink: "",
                  });
                  setSelectedFile(null);
                  setImagePreview(null);
                }}
                className={`p-2 rounded-xl ${isDark ? "hover:bg-gray-700" : "hover:bg-gray-100"}`}
              >
                <svg
                  className="w-5 h-5 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <form onSubmit={handleAddItem}>
              <div className="mb-4">
                <label
                  htmlFor="itemName"
                  className={`block text-sm font-medium ${textSecondary} mb-2`}
                >
                  Name *
                </label>
                <input
                  id="itemName"
                  type="text"
                  value={newItem.name}
                  onChange={(e) =>
                    setNewItem({ ...newItem, name: e.target.value })
                  }
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all`}
                  placeholder="iPhone 15 Pro"
                  required
                />
              </div>
              <div className="mb-4">
                <label
                  htmlFor="itemPrice"
                  className={`block text-sm font-medium ${textSecondary} mb-2`}
                >
                  Price ($) *
                </label>
                <input
                  id="itemPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  value={newItem.price}
                  onChange={(e) =>
                    setNewItem({ ...newItem, price: e.target.value })
                  }
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all`}
                  placeholder="999.99"
                  required
                />
              </div>
              <div className="mb-4">
                <label
                  htmlFor="itemDescription"
                  className={`block text-sm font-medium ${textSecondary} mb-2`}
                >
                  Description (optional)
                </label>
                <textarea
                  id="itemDescription"
                  value={newItem.description}
                  onChange={(e) =>
                    setNewItem({ ...newItem, description: e.target.value })
                  }
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all resize-none`}
                  rows={3}
                  placeholder=""
                />
              </div>
              <div className="mb-4">
                <label
                  className={`block text-sm font-medium ${textSecondary} mb-2`}
                >
                  Image URL (optional)
                </label>

                {/* Image Preview */}
                {(imagePreview || newItem.imageUrl) && (
                  <div className="mb-3 relative">
                    <div className="relative w-full h-40 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-700">
                      <img
                        src={imagePreview || newItem.imageUrl}
                        alt="Preview"
                        className="w-full h-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={clearImage}
                        className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}

                {/* File Upload Button */}
                <div className="mb-3">
                  <label
                    htmlFor="itemFile"
                    className={`flex items-center justify-center w-full px-4 py-3 rounded-xl border-2 border-dashed transition-colors cursor-pointer ${
                      isDark
                        ? "border-gray-600 hover:border-purple-500 hover:bg-gray-700/50"
                        : "border-gray-300 hover:border-purple-500 hover:bg-purple-50"
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <svg
                        className="w-5 h-5 text-purple-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      <span className={`text-sm ${textSecondary}`}>
                        {selectedFile
                          ? selectedFile.name
                          : "Click to upload image"}
                      </span>
                    </div>
                    <input
                      id="itemFile"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* OR Divider */}
                <div className="flex items-center mb-3">
                  <div
                    className={`flex-1 h-px ${isDark ? "bg-gray-600" : "bg-gray-200"}`}
                  ></div>
                  <span className={`px-3 text-sm ${textSecondary}`}>or</span>
                  <div
                    className={`flex-1 h-px ${isDark ? "bg-gray-600" : "bg-gray-200"}`}
                  ></div>
                </div>

                {/* URL Input */}
                <input
                  id="itemImage"
                  type="url"
                  value={newItem.imageUrl}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  disabled={!!selectedFile}
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all disabled:opacity-50`}
                  placeholder="https://example.com/image.jpg"
                />
              </div>

              {/* Product Link */}
              <div className="mb-4">
                <label
                  className={`block text-sm font-medium ${textSecondary} mb-2`}
                >
                  Product Link (optional)
                </label>
                <input
                  id="productLink"
                  type="url"
                  value={newItem.productLink}
                  onChange={(e) =>
                    setNewItem({ ...newItem, productLink: e.target.value })
                  }
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all`}
                  placeholder="https://amazon.com/... or https://uzum.uz/..."
                />
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddItemModal(false);
                    setNewItem({
                      name: "",
                      description: "",
                      price: "",
                      imageUrl: "",
                      productLink: "",
                    });
                    setSelectedFile(null);
                    setImagePreview(null);
                  }}
                  className={`flex-1 px-4 py-3 rounded-xl font-medium transition-colors ${
                    isDark
                      ? "border border-gray-600 text-gray-300 hover:bg-gray-700"
                      : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingItem || isUploading}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-white rounded-xl font-medium shadow-lg shadow-purple-500/25 transition-all duration-300 transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {isUploading ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Loading...
                    </>
                  ) : isAddingItem ? (
                    "Adding..."
                  ) : (
                    "Add"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div
            className={`${cardBg} rounded-2xl shadow-2xl border ${cardBorder} w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200`}
          >
            <h3 className={`text-xl font-bold ${textPrimary} mb-4`}>
              Create New Wishlist
            </h3>
            <form onSubmit={handleCreateWishlist}>
              <div className="mb-4">
                <label
                  htmlFor="title"
                  className={`block text-sm font-medium ${textSecondary} mb-2`}
                >
                  Name *
                </label>
                <input
                  id="title"
                  type="text"
                  value={newWishlist.title}
                  onChange={(e) =>
                    setNewWishlist({ ...newWishlist, title: e.target.value })
                  }
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all`}
                  placeholder="My birthday wishlist"
                  required
                />
              </div>
              <div className="mb-4">
                <label
                  htmlFor="description"
                  className={`block text-sm font-medium ${textSecondary} mb-2`}
                >
                  Description (optional)
                </label>
                <textarea
                  id="description"
                  value={newWishlist.description}
                  onChange={(e) =>
                    setNewWishlist({
                      ...newWishlist,
                      description: e.target.value,
                    })
                  }
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all resize-none`}
                  rows={3}
                  placeholder="Brief description about this wishlist..."
                />
              </div>
              <div className="mb-4">
                <label
                  htmlFor="deadline"
                  className={`block text-sm font-medium ${textSecondary} mb-2`}
                >
                  Deadline (ixtiyoriy)
                </label>
                <input
                  id="deadline"
                  type="date"
                  value={newWishlist.deadline}
                  onChange={(e) =>
                    setNewWishlist({ ...newWishlist, deadline: e.target.value })
                  }
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all`}
                />
              </div>
              <div className="mb-6">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newWishlist.isPublic}
                    onChange={(e) =>
                      setNewWishlist({
                        ...newWishlist,
                        isPublic: e.target.checked,
                      })
                    }
                    className="w-5 h-5 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                  />
                  <span className={`${textSecondary}`}>
                    Open to contributions from others
                  </span>
                </label>
              </div>
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setNewWishlist({
                      title: "",
                      description: "",
                      deadline: "",
                      isPublic: true,
                    });
                  }}
                  className={`flex-1 px-4 py-3 rounded-xl font-medium transition-colors ${
                    isDark
                      ? "border border-gray-600 text-gray-300 hover:bg-gray-700"
                      : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-white rounded-xl font-medium shadow-lg shadow-purple-500/25 transition-all duration-300 transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCreating ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
