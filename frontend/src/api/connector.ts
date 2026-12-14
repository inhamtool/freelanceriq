// Only a wake-up event crosses into the extension. The pairing key stays in Chrome.
export async function withConnector<T>(request: () => Promise<T>): Promise<T> {
  const wake = () => window.dispatchEvent(new Event('profile-vault-poll'));
  wake();
  const timer = window.setInterval(wake, 750);
  try {
    return await request();
  } finally {
    window.clearInterval(timer);
  }
}
