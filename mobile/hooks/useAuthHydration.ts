import { useEffect } from 'react';
import { authService } from '../services/auth.service';
import { useAuthStore } from '../store/auth.store';

export function useAuthHydration() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const hydrate = useAuthStore((s) => s.hydrate);
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);

  useEffect(() => {
    let active = true;

    const init = async () => {
      const { accessToken } = await hydrate();
      if (!active) return;

      if (accessToken) {
        try {
          const { user } = await authService.getMe();
          if (active) setUser(user);
        } catch {
          if (active) await clearSession();
        }
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [hydrate, setUser, clearSession]);

  return isHydrated;
}
