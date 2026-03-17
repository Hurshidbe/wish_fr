export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  email: string;
  password: string;
  name: string;
}

export interface Wishlist {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  slug: string;
  publicSlug?: string;
  isPublic: boolean;
  userId: string;
  user?: User;
  owner?: User;
  items?: WishItem[];
  deadline?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateWishlistDto {
  name?: string;
  title?: string;
  description?: string;
  deadline?: string;
  isPublic: boolean;
}

export interface UpdateWishlistDto {
  name?: string;
  title?: string;
  description?: string;
  deadline?: string;
  isPublic?: boolean;
}

export interface WishItem {
  id: string;
  name: string;
  description?: string;
  link?: string;
  productUrl?: string;
  productLink?: string;
  imageUrl?: string;
  price?: number;
  priority?: 'low' | 'medium' | 'high';
  isAvailable?: boolean;
  isReserved?: boolean;
  reservation?: { id: string; itemId?: string; reserverName?: string; reservedAt?: string } | null;
  totalContributed?: number;
  wishlistId: string;
  reservations?: Reservation[];
  contributions?: Contribution[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateWishItemDto {
  wishlistId: string;
  name: string;
  description?: string;
  link?: string;
  productUrl?: string;
  productLink?: string;
  imageUrl?: string;
  price?: number;
  priority?: 'low' | 'medium' | 'high';
}

export interface UpdateWishItemDto {
  name?: string;
  description?: string;
  link?: string;
  productUrl?: string;
  productLink?: string;
  imageUrl?: string;
  price?: number;
  priority?: 'low' | 'medium' | 'high';
  isAvailable?: boolean;
}

export interface ScrapedProduct {
  title: string;
  price?: number;
  imageUrl?: string;
  description?: string;
}

export interface Reservation {
  id: string;
  itemId: string;
  reserverName?: string;
  reservedAt: string;
}

export interface Contribution {
  id: string;
  itemId: string;
  contributorName?: string;
  amount: number;
  contributedAt: string;
}

export interface ContributionStatus {
  itemId: string;
  totalContributed: number;
  targetAmount?: number;
  contributors: Contribution[];
}

export interface Activity {
  id: string;
  userId: string;
  type: 'CREATED' | 'UPDATED' | 'DELETED' | 'CONTRIBUTED' | 'RESERVED' | 'contribute' | 'create' | 'update' | 'delete';
  wishlistId?: string;
  itemId?: string;
  description: string;
  createdAt: string;
}
