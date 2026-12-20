/** Cross-tab coordination so several open tabs share one reading history. */

export type SyncMessage = { type: 'state-changed'; at: number };

const CHANNEL = 'stillwise-sync';

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!channel) channel = new BroadcastChannel(CHANNEL);
  return channel;
}

export function broadcast(message: SyncMessage = { type: 'state-changed', at: Date.now() }): void {
  try {
    getChannel()?.postMessage(message);
  } catch {
    /* coordination is best-effort; the database constraints still protect data */
  }
}

export function subscribe(listener: (message: SyncMessage) => void): () => void {
  const ch = getChannel();
  if (!ch) return () => {};
  const handler = (event: MessageEvent<SyncMessage>) => listener(event.data);
  ch.addEventListener('message', handler);
  return () => ch.removeEventListener('message', handler);
}
