/* ═══════════════════════════════════════════════════════
   Event Bus – Local pub/sub + BroadcastChannel sync
   ═══════════════════════════════════════════════════════ */

type Handler = (data: unknown) => void;

class EventBus {
  private handlers = new Map<string, Set<Handler>>();
  private channel: BroadcastChannel | null = null;
  private fromBroadcast = false;

  constructor() {
    try {
      this.channel = new BroadcastChannel('crystal-sync');
      this.channel.onmessage = (e: MessageEvent) => {
        if (e.data && e.data.__event) {
          this.fromBroadcast = true;
          this.emit(e.data.__event, e.data.__payload);
          this.fromBroadcast = false;
        }
      };
    } catch {
      // BroadcastChannel not supported
    }
  }

  on(event: string, handler: Handler): () => void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    this.handlers.get(event)!.add(handler);
    return () => {
      this.handlers.get(event)?.delete(handler);
    };
  }

  emit(event: string, data?: unknown): void {
    const set = this.handlers.get(event);
    if (set) {
      set.forEach((h) => {
        try {
          h(data);
        } catch (err) {
          console.error(`[EventBus] Error in handler for "${event}":`, err);
        }
      });
    }

    // Broadcast to other tabs (but not if we received this from broadcast)
    if (!this.fromBroadcast && this.channel) {
      try {
        this.channel.postMessage({ __event: event, __payload: data });
      } catch {
        // data not cloneable
      }
    }
  }

  once(event: string, handler: Handler): () => void {
    const unsub = this.on(event, (data) => {
      unsub();
      handler(data);
    });
    return unsub;
  }

  destroy(): void {
    this.channel?.close();
    this.handlers.clear();
  }
}

export const eventBus = new EventBus();
