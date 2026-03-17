import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

class SocketService {
  private socket: Socket | null = null;
  private connected = false;

  connect(): void {
    if (this.socket?.connected) return;

    this.socket = io(SOCKET_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      this.connected = true;
      console.log('Connected to WebSocket server');
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
      console.log('Disconnected from WebSocket server');
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected && this.socket?.connected || false;
  }

  // Room management
  joinWishlist(wishlistSlug: string): void {
    if (this.socket) {
      this.socket.emit('join:wishlist', { wishlistSlug });
    }
  }

  joinUser(userId: string): void {
    if (this.socket) {
      this.socket.emit('join:user', { userId });
    }
  }

  leaveWishlist(wishlistSlug: string): void {
    if (this.socket) {
      this.socket.emit('leave:wishlist', { wishlistSlug });
    }
  }

  // Event listeners
  onItemCreated(callback: (item: any) => void): void {
    if (this.socket) {
      this.socket.on('item:created', callback);
    }
  }

  onItemUpdated(callback: (item: any) => void): void {
    if (this.socket) {
      this.socket.on('item:updated', callback);
    }
  }

  onItemDeleted(callback: (data: { id: string }) => void): void {
    if (this.socket) {
      this.socket.on('item:deleted', callback);
    }
  }

  onItemReserved(callback: (data: { itemId: string; reserved: boolean }) => void): void {
    if (this.socket) {
      this.socket.on('item:reserved', callback);
    }
  }

  onItemUnreserved(callback: (data: { itemId: string; reserved: boolean }) => void): void {
    if (this.socket) {
      this.socket.on('item:unreserved', callback);
    }
  }

  onItemContribution(callback: (data: { 
    itemId: string; 
    totalContributed: number; 
    targetPrice: number; 
    isFunded: boolean; 
    status: string 
  }) => void): void {
    if (this.socket) {
      this.socket.on('item:contribution', callback);
    }
  }

  onItemAvailability(callback: (data: { itemId: string; available: boolean }) => void): void {
    if (this.socket) {
      this.socket.on('item:availability', callback);
    }
  }

  onWishlistCreated(callback: (wishlist: any) => void): void {
    if (this.socket) {
      this.socket.on('wishlist:created', callback);
    }
  }

  onWishlistUpdated(callback: (wishlist: any) => void): void {
    if (this.socket) {
      this.socket.on('wishlist:updated', callback);
    }
  }

  onWishlistDeleted(callback: (data: { id: string }) => void): void {
    if (this.socket) {
      this.socket.on('wishlist:deleted', callback);
    }
  }

  // Remove event listeners
  off(event: string, callback?: (...args: any[]) => void): void {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  // Remove all listeners
  removeAllListeners(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
    }
  }
}

export const socketService = new SocketService();
