export {};

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData?: string;
        initDataUnsafe?: {
          user?: { id: number; first_name?: string; last_name?: string; username?: string };
        };
        ready?: () => void;
        expand?: () => void;
        setHeaderColor?: (color: string) => void;
        setBackgroundColor?: (color: string) => void;
        enableClosingConfirmation?: () => void;
        HapticFeedback?: { impactOccurred?: (style: string) => void; notificationOccurred?: (type: string) => void };
        Serverless?: {
          call: (name: string, input: Record<string, unknown>, cb: (err: { message?: string; type?: string } | null, result: unknown) => void) => void;
        };
      };
    };
  }
}
