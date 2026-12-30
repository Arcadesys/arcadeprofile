const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const LOAD_TIMEOUT = 15_000;
const QUIET_TIMEOUT = 30_000;

export const SIGNUP_CHECK_ERROR =
  'The security check did not finish, so nothing was sent. Please try again. If it keeps happening, email austen@thearcades.me.';

type Turnstile = {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
};
const turnstile = () => (window as Window & { turnstile?: Turnstile }).turnstile;

let loading: Promise<Turnstile> | undefined;

function loadTurnstile(): Promise<Turnstile> {
  const loaded = turnstile();
  if (loaded) return Promise.resolve(loaded);
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      loading = undefined;
      reject(new Error(SIGNUP_CHECK_ERROR));
    };
    const timer = setTimeout(fail, LOAD_TIMEOUT);
    script.src = SCRIPT_URL;
    script.onerror = fail;
    script.onload = () => {
      const api = turnstile();
      if (!api) return fail();
      clearTimeout(timer);
      resolve(api);
    };
    document.head.append(script);
  });
  return loading;
}

/**
 * Gets a one-time token for a single signup. Most readers never see anything.
 * When Cloudflare wants a click, onAsk runs just before its box appears.
 */
export async function requestSignupToken(
  container: HTMLElement,
  onAsk: () => void,
  sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
): Promise<string> {
  if (!sitekey) throw new Error(SIGNUP_CHECK_ERROR);
  const api = await loadTurnstile();
  let widget: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => { reject(new Error(SIGNUP_CHECK_ERROR)); return true; };
      timer = setTimeout(fail, QUIET_TIMEOUT);
      widget = api.render(container, {
        sitekey,
        action: 'signup',
        appearance: 'interaction-only',
        // Must match the enlarged sizes in SubscriptionForm.module.css.
        size: container.clientWidth >= 450 ? 'normal' : 'compact',
        retry: 'never',
        'response-field': false,
        callback: resolve,
        'before-interactive-callback': () => { clearTimeout(timer); onAsk(); },
        'error-callback': fail,
        'unsupported-callback': fail,
      });
    });
  } finally {
    clearTimeout(timer);
    if (widget !== undefined) api.remove(widget);
  }
}
