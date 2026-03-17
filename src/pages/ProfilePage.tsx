import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { apiService } from "../services/api";
import toast from "react-hot-toast";

const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(user?.name || "");
  const [isSavingName, setIsSavingName] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDark = theme === "dark";
  const cardBg = isDark ? "bg-gray-800/90" : "bg-white";
  const cardBorder = isDark ? "border-gray-700" : "border-gray-100";
  const textPrimary = isDark ? "text-white" : "text-gray-800";
  const textSecondary = isDark ? "text-gray-400" : "text-gray-500";
  const inputBg = isDark
    ? "bg-gray-700 border-gray-600 text-white"
    : "bg-gray-50 border-gray-200 text-gray-800";

  const handleSaveName = async () => {
    if (!editedName.trim()) {
      toast.error("Iltimos, ism kiriting");
      return;
    }

    setIsSavingName(true);
    try {
      const updatedUser = await apiService.updateName(editedName.trim());
      updateUser(updatedUser);
      setIsEditingName(false);
      toast.success("✅ Name updated successfully");
    } catch (error) {
      toast.error("❌ Error updating name");
    } finally {
      setIsSavingName(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Faqat rasm fayllari (JPEG, PNG, GIF, WebP) ruxsat etilgan");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must not exceed 5MB");
      return;
    }

    // Show preview
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);

    // Upload to Cloudinary
    setIsUploadingAvatar(true);
    try {
      const updatedUser = await apiService.uploadAvatar(file);
      updateUser(updatedUser);
      toast.success("✅ Avatar muvaffaqiyatli yangilandi");
    } catch (error) {
      toast.error("❌ Avatar yangilashda xatolik");
    } finally {
      setIsUploadingAvatar(false);
      // Clean up preview URL
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
      setAvatarPreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div
      className={`min-h-screen ${isDark ? "bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900" : "bg-gradient-to-br from-purple-50 via-white to-pink-50"}`}
    >
      {/* Navbar */}
      <nav
        className={`${cardBg} backdrop-blur-md shadow-lg border-b ${cardBorder} sticky top-0 z-40`}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="flex justify-between items-center h-16">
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

            <a
              href="/dashboard"
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-colors ${
                isDark
                  ? "text-gray-300 hover:bg-gray-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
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
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              <span>Back</span>
            </a>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <h2 className={`text-2xl font-bold ${textPrimary} mb-6`}>
          Profile Settings
        </h2>

        <div className="space-y-6">
          {/* Profile Card */}
          <div
            className={`${cardBg} rounded-2xl shadow-lg border ${cardBorder} p-6`}
          >
            <h3 className={`text-lg font-semibold ${textPrimary} mb-6`}>
              Profile Information
            </h3>

            {/* Avatar Section */}
            <div className="flex items-center space-x-6 mb-8">
              <div className="relative group">
                <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-purple-500/20">
                  <img
                    src={
                      avatarPreview ||
                      user?.avatar ||
                      `https://ui-avatars.com/api/?name=${user?.name || "U"}&background=random`
                    }
                    alt={user?.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingAvatar}
                  className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  {isUploadingAvatar ? (
                    <svg
                      className="animate-spin w-8 h-8 text-white"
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
                  ) : (
                    <svg
                      className="w-8 h-8 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </div>
              <div>
                <p className={`text-sm ${textSecondary} mb-1`}>Profile photo</p>
                <p className={`text-xs ${textSecondary}`}>
                  JPEG, PNG, GIF or WebP. Maximum 5MB.
                </p>
              </div>
            </div>

            {/* Name Section */}
            <div className="mb-6">
              <label
                className={`block text-sm font-medium ${textSecondary} mb-2`}
              >
                Name
              </label>
              {isEditingName ? (
                <div className="flex space-x-3">
                  <input
                    type="text"
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    className={`flex-1 px-4 py-3 rounded-xl ${inputBg} focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all`}
                    placeholder="Enter your name"
                  />
                  <button
                    onClick={handleSaveName}
                    disabled={isSavingName}
                    className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-white rounded-xl font-medium shadow-lg shadow-purple-500/25 transition-all duration-300 disabled:opacity-50"
                  >
                    {isSavingName ? "Saving..." : "Save"}
                  </button>
                  <button
                    onClick={() => {
                      setIsEditingName(false);
                      setEditedName(user?.name || "");
                    }}
                    className={`px-4 py-3 rounded-xl font-medium transition-colors ${
                      isDark
                        ? "border border-gray-600 text-gray-300 hover:bg-gray-700"
                        : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <p className={`text-lg ${textPrimary}`}>{user?.name}</p>
                  <button
                    onClick={() => {
                      setEditedName(user?.name || "");
                      setIsEditingName(true);
                    }}
                    className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                      isDark
                        ? "text-purple-400 hover:bg-gray-700"
                        : "text-purple-600 hover:bg-purple-50"
                    }`}
                  >
                    Tahrirlash
                  </button>
                </div>
              )}
            </div>

            {/* Email Section (read-only) */}
            <div>
              <label
                className={`block text-sm font-medium ${textSecondary} mb-2`}
              >
                Email
              </label>
              <p className={`text-lg ${textPrimary} opacity-70`}>
                {user?.email}
              </p>
            </div>
          </div>

          {/* Theme Settings Card */}
          <div
            className={`${cardBg} rounded-2xl shadow-lg border ${cardBorder} p-6`}
          >
            <h3 className={`text-lg font-semibold ${textPrimary} mb-6`}>
              Theme
            </h3>

            {/* Theme Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className={`font-medium ${textPrimary}`}>Theme</p>
                <p className={`text-sm ${textSecondary}`}>
                  {theme === "light"
                    ? "Light mode - Kun rejimi"
                    : "Dark mode - Tun rejimi"}
                </p>
              </div>

              {/* Toggle Switch */}
              <button
                onClick={toggleTheme}
                className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors ${
                  isDark ? "bg-purple-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition-transform flex items-center justify-center ${
                    isDark ? "translate-x-8" : "translate-x-1"
                  }`}
                >
                  {isDark ? (
                    <svg
                      className="w-4 h-4 text-purple-600"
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
                      className="w-4 h-4 text-yellow-500"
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
                </span>
              </button>
            </div>
          </div>

          {/* Account Info Card */}
          <div
            className={`${cardBg} rounded-2xl shadow-lg border ${cardBorder} p-6`}
          >
            <h3 className={`text-lg font-semibold ${textPrimary} mb-4`}>
              Account
            </h3>
            <div className={`text-sm ${textSecondary}`}>
              <p>
                Account created:{" "}
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString()
                  : "N/A"}
              </p>
            </div>
          </div>

          {/* Activity History Link */}
          <button
            onClick={() => navigate("/history")}
            className={`w-full ${cardBg} rounded-2xl shadow-lg border ${cardBorder} p-6 hover:border-purple-500 transition-colors text-left`}
          >
            <div className="flex items-center space-x-4">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center ${isDark ? "bg-purple-900/30" : "bg-purple-100"}`}
              >
                <svg
                  className={`w-6 h-6 ${isDark ? "text-purple-400" : "text-purple-600"}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className={`text-lg font-semibold ${textPrimary}`}>
                  Activity History
                </h3>
                <p className={`text-sm ${textSecondary}`}>
                  View all your reservations and contributions
                </p>
              </div>
              <svg
                className={`w-5 h-5 ${textSecondary}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          </button>

          {/* Logout Button */}
          <button
            onClick={() => {
              logout();
            }}
            className="w-full py-3 px-4 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors flex items-center justify-center space-x-2"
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
      </main>
    </div>
  );
};

export default ProfilePage;
