import type { Snapshot } from "~/shared/river";
export function useLiveMonitor() {
  const monitor = useMonitor();
  let socket: WebSocket | undefined;
  let reconnect: ReturnType<typeof setTimeout> | undefined;
  let polling: ReturnType<typeof setInterval> | undefined;
  let watchdog: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let retry = 1000;
  const refreshing = ref(false);
  let inFlight: Promise<void> | undefined;
  const abort = new AbortController();

  function fetchSnapshot() {
    // 首次載入、備援與手動更新共用進行中的 HTTP 請求。
    if (!inFlight)
      inFlight = $fetch<Snapshot>("/api/snapshot", {
        signal: abort.signal,
        timeout: 15000,
        retry: 0,
      })
        .then((data) => {
          if (!stopped) monitor.apply(data);
        })
        .catch(() => { })
        .finally(() => {
          inFlight = undefined;
        });
    return inFlight;
  }
  async function refresh() {
    if (refreshing.value) return;
    refreshing.value = true;
    try {
      await fetchSnapshot();
    } finally {
      refreshing.value = false;
    }
  }

  function tick() {
    if (socket?.readyState !== WebSocket.OPEN) {
      void fetchSnapshot();
      return;
    }
    socket.send("snapshot");
    clearTimeout(watchdog);
    watchdog = setTimeout(() => {
      socket?.close();
      void fetchSnapshot();
    }, 15000);
  }
  function connect() {
    if (stopped) return;
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    // 建立ws連線
    const ws = new WebSocket(protocol + "//" + location.host + "/ws");
    socket = ws;
    monitor.connection = "connecting";
    watchdog = setTimeout(() => ws.close(), 12000);
    ws.onopen = tick;
    ws.onmessage = (event) => {
      try {
        const packet = JSON.parse(event.data) as Snapshot;
        if (
          !Array.isArray(packet.stations) ||
          !Number.isFinite(packet.fetchedAt)
        )
          return;
        clearTimeout(watchdog);
        retry = 1000;
        monitor.apply(packet);
        monitor.connection = "online";
      } catch {
        ws.close();
      }
    };
    ws.onerror = () => ws.close();
    ws.onclose = () => {
      clearTimeout(watchdog);
      if (stopped) return;
      monitor.connection = "offline";
      void fetchSnapshot();
      reconnect = setTimeout(connect, retry);
      retry = Math.min(retry * 2, 30000);
    };
  }
  onMounted(() => {
    void fetchSnapshot();
    connect();
    polling = setInterval(tick, 60000);
  });
  onBeforeUnmount(() => {
    stopped = true;
    abort.abort();
    clearTimeout(reconnect);
    clearTimeout(watchdog);
    clearInterval(polling);
    socket?.close();
  });
  return { refreshing, refresh };
}
