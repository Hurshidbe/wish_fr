import axios from 'axios';
import type { AxiosInstance } from 'axios';
import type { 
  AuthResponse, 
  LoginDto, 
  RegisterDto, 
  Wishlist, 
  CreateWishlistDto, 
  UpdateWishlistDto,
  WishItem,
  CreateWishItemDto,
  UpdateWishItemDto,
  ScrapedProduct,
  ContributionStatus
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Response interceptor to handle 401 errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async login(data: LoginDto): Promise<AuthResponse> {
    const response = await this.api.post('/auth/login', data);
    return response.data;
  }

  async register(data: RegisterDto): Promise<AuthResponse> {
    const response = await this.api.post('/auth/register', data);
    return response.data;
  }

  // Google OAuth - use window.location.href instead of axios
  getGoogleAuthUrl(): string {
    return `${API_BASE_URL}/auth/google`;
  }

  async getCurrentUser() {
    const response = await this.api.get('/auth/me');
    return response.data;
  }

  async updateAvatar(avatar: string) {
    const response = await this.api.patch('/auth/avatar', { avatar });
    return response.data;
  }

  async updateName(name: string) {
    const response = await this.api.patch('/auth/name', { name });
    return response.data;
  }

  async uploadAvatar(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    
    const token = localStorage.getItem('accessToken');
    const response = await axios.post(`${API_BASE_URL}/auth/avatar/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Authorization: token ? `Bearer ${token}` : '',
      },
    });
    return response.data;
  }

  // Wishlist endpoints
  async getMyWishlists(): Promise<Wishlist[]> {
    const response = await this.api.get('/wishlists');
    return response.data;
  }

  async getWishlistBySlug(slug: string): Promise<Wishlist> {
    const response = await this.api.get(`/wishlists/public/${slug}`);
    return response.data;
  }

  async getWishlistById(id: string): Promise<Wishlist> {
    const response = await this.api.get(`/wishlists/${id}`);
    return response.data;
  }

  async getUserPublicWishlists(userId: string): Promise<Wishlist[]> {
    const response = await this.api.get(`/wishlists/user/${userId}/public`);
    return response.data;
  }

  async createWishlist(data: CreateWishlistDto): Promise<Wishlist> {
    const response = await this.api.post('/wishlists', data);
    return response.data;
  }

  async updateWishlist(id: string, data: UpdateWishlistDto): Promise<Wishlist> {
    const response = await this.api.patch(`/wishlists/${id}`, data);
    return response.data;
  }

  async deleteWishlist(id: string): Promise<void> {
    await this.api.delete(`/wishlists/${id}`);
  }

  // Wish Item endpoints
  async getWishlistItems(wishlistId: string): Promise<WishItem[]> {
    const response = await this.api.get(`/wishlists/${wishlistId}/items`);
    return response.data;
  }

  async createWishItem(data: CreateWishItemDto): Promise<WishItem> {
    const response = await this.api.post('/wish-items', data);
    return response.data;
  }

  async uploadImage(file: File): Promise<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    
    const token = localStorage.getItem('accessToken');
    const response = await axios.post(`${API_BASE_URL}/wish-items/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Authorization: token ? `Bearer ${token}` : '',
      },
    });
    return response.data;
  }

  async updateWishItem(id: string, data: UpdateWishItemDto): Promise<WishItem> {
    const response = await this.api.patch(`/wish-items/${id}`, data);
    return response.data;
  }

  async deleteWishItem(id: string): Promise<void> {
    await this.api.delete(`/wish-items/${id}`);
  }

  async scrapeProduct(url: string): Promise<ScrapedProduct> {
    const response = await this.api.get(`/wish-items/scrape?url=${encodeURIComponent(url)}`);
    return response.data;
  }

  async markItemUnavailable(itemId: string): Promise<void> {
    await this.api.patch(`/wish-items/${itemId}/unavailable`);
  }

  // Reservation endpoints (no auth required)
  async reserveItem(itemId: string, reserverName?: string): Promise<void> {
    await this.api.post(`/reservations/${itemId}`, { reserverName });
  }

  async cancelReservation(itemId: string): Promise<void> {
    await this.api.delete(`/reservations/${itemId}`);
  }

  // Contribution endpoints (no auth required)
  async contributeToItem(itemId: string, amount: number, contributorName?: string): Promise<void> {
    await this.api.post(`/contributions/${itemId}`, { amount, contributorName });
  }

  async getContributionStatus(itemId: string): Promise<ContributionStatus> {
    const response = await this.api.get(`/contributions/${itemId}/status`);
    return response.data;
  }

  // Activity History endpoints
  async getMyActivity(): Promise<any[]> {
    const response = await this.api.get('/activity');
    return response.data;
  }
}

export const apiService = new ApiService();
