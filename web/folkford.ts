// Copy into web/ and import from your entry point. No account or token in the game.
type Peer = { player: string; x: number; y: number };
type Field = { id: string; group: string; label: string };
export type GameData = {
  scenes?: readonly string[];
  scene?: string;
  position?: { x: number; y: number; online?: number; level?: string };
  values?: readonly (Field & { value: number | boolean | string })[];
  parameters?: readonly Parameter[];
};
export type Parameter = Field &
  (
    | {
        type: "number";
        default: number;
        min: number;
        max: number;
        step?: number;
      }
    | { type: "boolean"; default: boolean }
  );

interface Bridge {
  folkfordExpose(json: string): void;
  folkfordParameters(json: string): void;
  folkfordParameter(id: string, fallback: number | boolean): number | boolean;
  folkfordSignal(action: string, value?: string | number): void;
  folkfordRequest(request: string): number;
  folkfordResult(id: number): string;
  movePlayer(x: number, y: number, online?: number, level?: string): void;
  peers: string;
}
const bridge = globalThis as unknown as Partial<Bridge>;

async function call<T>(request: object): Promise<T> {
  if (!bridge.folkfordRequest || !bridge.folkfordResult)
    throw new Error("Open the game in Folkford to use its backend.");
  const id = bridge.folkfordRequest(JSON.stringify(request));
  const until = Date.now() + 15000;

  while (Date.now() < until) {
    const text = bridge.folkfordResult(id);

    if (text) {
      const response = JSON.parse(text) as { result: T; error?: string };
      if (response.error) throw new Error(response.error);
      return response.result;
    }

    await new Promise((resolve) => setTimeout(resolve, 16));
  }

  throw new Error("Folkford timed out.");
}

function expose(data: GameData) {
  if (bridge.folkfordExpose) return bridge.folkfordExpose(JSON.stringify(data));
  if (data.parameters)
    bridge.folkfordParameters?.(JSON.stringify(data.parameters));
  if (data.scene !== undefined) bridge.folkfordSignal?.("scene", data.scene);

  if (data.position) {
    const { x, y, online = 1, level } = data.position;
    bridge.movePlayer?.(x, y, online, level);
  }
}

export const folkford = {
  join,
  expose,
  parameters: {
    define(items: readonly Parameter[]) {
      expose({ parameters: items });
    },
    number: (id: string, fallback: number) => {
      const value = bridge.folkfordParameter?.(id, fallback);
      return typeof value === "number" ? value : fallback;
    },
    boolean: (id: string, fallback: boolean) => {
      const value = bridge.folkfordParameter?.(id, fallback);
      return typeof value === "boolean" ? value : fallback;
    },
  },
  loading: {
    start: (label = "") => bridge.folkfordSignal?.("start", label),
    progress: (fraction: number) =>
      bridge.folkfordSignal?.("progress", fraction),
    complete: () => bridge.folkfordSignal?.("complete"),
  },
  scene: { enter: (name: string) => bridge.folkfordSignal?.("scene", name) },
  get available() {
    return typeof bridge.folkfordRequest === "function";
  },
  /** Report private context. Use presence to exchange positions. */
  report(x: number, y: number, level?: string, online = 1) {
    bridge.movePlayer?.(x, y, online, level);
  },
  /** Share your position and return the most recent peer snapshot. */
  presence(x: number, y: number, level?: string): Peer[] {
    bridge.movePlayer?.(x, y, undefined, level);
    return JSON.parse(bridge.peers || "[]") as Peer[];
  },
  session: () =>
    call<{
      player: string;
      version: number;
      multiplayer?: {
        minPlayers: number;
        maxPlayers: number;
        players: number;
        roomId?: string;
      };
      features: Record<"rooms" | "saves" | "scores" | "config", boolean>;
    }>({ op: "session" }),
  sync: (room: string, state: string) =>
    call<{ peers: { player: string; state: string }[] }>({
      op: "sync",
      room,
      state,
    }),
  save: (data: string) => call<{ saved: boolean }>({ op: "save", data }),
  load: () => call<{ data: string | null }>({ op: "load" }),
  score: (score: number) => call<{ best: number }>({ op: "score", score }),
  top: () =>
    call<{ entries: { player: string; score: number }[] }>({ op: "top" }),
  config: () => call<{ settings: string }>({ op: "config" }),
};

type MessageListener = (player: string, message: unknown) => void;
type RosterListener = (players: readonly string[], host: string) => void;
export interface PeerRoom {
  readonly player: string;
  readonly peers: readonly string[];
  readonly host: string;
  broadcast(message: unknown, state?: boolean): void;
  send(player: string, message: unknown, state?: boolean): void;
  onMessage(listener: MessageListener): () => void;
  onChange(listener: RosterListener): () => void;
  onUnavailable(listener: (player: string) => void): () => void;
  onClose(listener: (reason: string) => void): () => void;
  leave(): void;
}

function join(
  room: string,
  options: { relayOnly?: boolean } = {},
): Promise<PeerRoom> {
  return new Promise((resolve, reject) => {
    if (
      !folkford.available ||
      typeof window === "undefined" ||
      parent === window
    )
      throw Error("Open the game in Folkford to use its backend.");
    const id = crypto.randomUUID();
    const unavailable = new Set<(player: string) => void>();

    const messages = new Set<MessageListener>(),
      changes = new Set<RosterListener>(),
      closed = new Set<(reason: string) => void>();

    let player = "",
      host = "",
      peers: string[] = [],
      active = true;

    function post(action: string, payload: object = {}) {
      if (active)
        parent.postMessage({ type: "peer", id, action, ...payload }, "*");
    }

    function send(to: string | undefined, value: unknown, state = false) {
      const data = JSON.stringify(value);
      if (!data || data.length > 16384)
        throw Error("Expected up to 16384 characters of JSON.");
      post("send", { data, to, state });
    }

    function end(reason: string) {
      if (!active) return;
      clearTimeout(timer);
      active = false;
      window.removeEventListener("message", receive);
      if (!player) reject(Error(reason));
      for (const fn of closed) fn(reason);
    }

    function receive(event: MessageEvent) {
      const m = event.data;
      if (event.source !== parent || m?.type !== "peer" || m.id !== id) return;
      if (m.event === "close") return end(m.error || "Room closed.");

      if (m.event === "joined") {
        clearTimeout(timer);
        player = host = m.player;
        resolve({
          player,
          get peers() {
            return peers;
          },
          get host() {
            return host;
          },
          broadcast: (data, state) => send(undefined, data, state),
          send,
          onMessage(fn) {
            messages.add(fn);

            return () => {
              messages.delete(fn);
            };
          },
          onChange(fn) {
            changes.add(fn);
            fn(peers, host);

            return () => {
              changes.delete(fn);
            };
          },
          onUnavailable(fn) {
            unavailable.add(fn);

            return () => {
              unavailable.delete(fn);
            };
          },
          onClose(fn) {
            closed.add(fn);

            return () => {
              closed.delete(fn);
            };
          },
          leave() {
            post("leave");
            end("Left room.");
          },
        });
      } else if (m.event === "roster") {
        peers = m.peers;
        host = m.host;
        for (const fn of changes) fn(peers, host);
      } else if (m.event === "unavailable") {
        for (const fn of unavailable) fn(m.player);
      } else if (m.event === "data") {
        let data: unknown;

        try {
          data = JSON.parse(m.data);
        } catch {
          return;
        }

        for (const fn of messages) fn(m.player, data);
      }
    }

    const timer = setTimeout(() => {
      post("leave");
      end("Room timed out.");
    }, 30000);

    window.addEventListener("message", receive);
    post("join", { room, relay: options.relayOnly });
  });
}
