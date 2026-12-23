import { mockCall } from './mock';

export const demoMode: boolean =
  new URLSearchParams(window.location.search).get('demo') === '1' ||
  !window.Telegram?.WebApp?.initDataUnsafe?.user;

export async function callEndpoint<T>(name: string, input: Record<string, unknown> = {}): Promise<T> {
  if (demoMode) return mockCall<T>(name, input);
  const tg = window.Telegram?.WebApp;
  if (!tg?.Serverless?.call) {
    throw new Error('Telegram SDK is unavailable. Open Sentinel inside Telegram.');
  }
  return new Promise<T>((resolve, reject) => {
    tg.Serverless!.call(name, input, (err, result) => {
      if (err) {
        reject(new Error(err.message || 'Something went wrong. Please try again.'));
      } else {
        resolve(result as T);
      }
    });
  });
}

export function initTelegram(): void {
  const tg = window.Telegram?.WebApp;
  if (!tg) return;
  try {
    tg.ready?.();
    tg.expand?.();
    tg.setHeaderColor?.('#070b12');
    tg.setBackgroundColor?.('#070b12');
  } catch {
    // Older Telegram clients may not support every method.
  }
}

export function haptic(type: 'tap' | 'success' | 'error' = 'tap'): void {
  if (demoMode) return;
  try {
    const hf = window.Telegram?.WebApp?.HapticFeedback;
    if (type === 'tap') hf?.impactOccurred?.('light');
    else hf?.notificationOccurred?.(type);
  } catch {
    // ignore
  }
}
