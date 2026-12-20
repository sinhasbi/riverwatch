import type { Snapshot } from "~/shared/river";

const requestTimeout = 15000;
const socketRequestInterval = 5000;

function decodeSnapshot(value: unknown): Snapshot | null {
  if (value && typeof value === "object") {
    if ("error" in value && value.error === "snapshot_unavailable") return null;
    if (
      "source" in value && (value.source === "live" || value.source === "demo") &&
      "stations" in value && Array.isArray(value.stations) && value.stations.length &&
      "fetchedAt" in value && Number.isFinite(value.fetchedAt) &&
      "rainAvailable" in value && typeof value.rainAvailable === "boolean" &&
      (!("degraded" in value) || typeof value.degraded === "boolean")
    ) return value as Snapshot;
  }
  throw new Error("Invalid snapshot");
}

function readSocket(ws: WebSocket, signal: AbortSignal): Promise<Snapshot | null> {
  const listeners = new AbortController();
  const request = new Promise<Snapshot | null>((resolve, reject) => {
    signal.throwIfAborted();
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true, signal: listeners.signal });
    ws.addEventListener("close", () => reject(new Error("WebSocket closed")), {
      signal: listeners.signal,
    });
    ws.addEventListener("message", ({ data }) => {
      try {
        resolve(decodeSnapshot(JSON.parse(data)));
      } catch (error) {
        reject(error);
      }
    }, { signal: listeners.signal });
    ws.send("snapshot");
  });
  return request.finally(() => listeners.abort());
}

export function useLiveMonitor() {
  const monitor = useMonitor();
  const refreshing = ref(false);
  const lifecycle = new AbortController();
  let socket: WebSocket | undefined;
  let reconnect: ReturnType<typeof setTimeout> | undefined;
  let polling: ReturnType<typeof setInterval> | undefined;
  let connectTimeout: ReturnType<typeof setTimeout> | undefined;
  let lastSocketRequest = -Infinity;
  let retry = 1000;
  let inFlight: Promise<void> | undefined;

  function requestSignal() {
    return AbortSignal.any([lifecycle.signal, AbortSignal.timeout(requestTimeout)]);
  }

  async function readSnapshot(ws?: WebSocket) {
    if (ws?.readyState === WebSocket.OPEN && performance.now() - lastSocketRequest >= socketRequestInterval) {
      lastSocketRequest = performance.now();
      try {
        const snapshot = await readSocket(ws, requestSignal());
        retry = 1000;
        return snapshot;
      } catch {
        if (lifecycle.signal.aborted) return null;
        ws.close();
      }
    }
    return decodeSnapshot(await $fetch<unknown>("/api/snapshot", {
      signal: requestSignal(),
      retry: 0,
    }));
  }

  function requestSnapshot(ws?: WebSocket) {
    if (lifecycle.signal.aborted) return;
    // 初次載入、定時更新、手動更新與備援共用一個在途請求。
    inFlight ??= readSnapshot(ws)
      .catch(() => null)
      .then((snapshot) => {
        if (lifecycle.signal.aborted) return;
        if (snapshot) monitor.apply(snapshot);
        else monitor.markUnavailable();
      })
      .finally(() => {
        inFlight = undefined;
      });
    return inFlight;
  }

  async function refresh() {
    if (refreshing.value) return;
    refreshing.value = true;
    try {
      await requestSnapshot();
    } finally {
      refreshing.value = false;
    }
  }

  function connect() {
    if (lifecycle.signal.aborted) return;
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(protocol + "//" + location.host + "/ws");
    socket = ws;
    lastSocketRequest = -Infinity;
    monitor.connection = "connecting";
    connectTimeout = setTimeout(() => ws.close(), 12000);
    ws.onopen = () => {
      clearTimeout(connectTimeout);
      monitor.connection = "online";
      void requestSnapshot(ws);
    };
    ws.onerror = () => ws.close();
    ws.onclose = () => {
      clearTimeout(connectTimeout);
      if (lifecycle.signal.aborted) return;
      socket = undefined;
      monitor.connection = "offline";
      void requestSnapshot();
      reconnect = setTimeout(connect, retry);
      retry = Math.min(retry * 2, 30000);
    };
  }

  onMounted(() => {
    void requestSnapshot();
    connect();
    polling = setInterval(() => void requestSnapshot(socket), 60000);
  });
  onBeforeUnmount(() => {
    lifecycle.abort();
    clearTimeout(reconnect);
    clearTimeout(connectTimeout);
    clearInterval(polling);
    socket?.close();
  });
  return { refreshing, refresh };
}
