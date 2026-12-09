import { api } from '@/lib/api-client';
import { disconnectSocket } from '@/lib/socket';
import { useAuthStore } from '@/stores/auth-store';

/**
 * Ends the local session after the server has revoked auth sessions
 * (password change / admin reset). Best-effort logout call, then clear store.
 */
export async function forceLogoutLocal(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } catch {
    // Session may already be revoked — still clear the client.
  }
  disconnectSocket();
  useAuthStore.getState().clear();
}
