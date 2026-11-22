import Hls from "hls.js";

export function useHlsPlayer(video: Ref<HTMLVideoElement | null>) {
  const notice = ref("");
  const playing = ref(false);
  const isDemo = ref(false);
  let hls: Hls | undefined;
  function stop() {
    // 切換來源與離開 CCTV 時共用清理流程，避免舊串流繼續下載。
    hls?.destroy();
    hls = undefined;
    if (video.value) {
      video.value.pause();
      video.value.removeAttribute("src");
      video.value.load();
    }
    playing.value = false;
    isDemo.value = false;
  }
  function play(url: string, sample = false) {
    stop();
    notice.value = "";
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:") throw new Error("HTTPS required");
      if (!video.value) return;
      const element = video.value;
      playing.value = true;
      isDemo.value = sample;
      // 瀏覽器可能擋下自動播放，仍可使用影片控制列手動播放。
      const start = () => {
        void element.play().catch(() => {});
      };
      if (element.canPlayType("application/vnd.apple.mpegurl")) {
        element.src = url;
        start();
      } else if (Hls.isSupported()) {
        hls = new Hls();
        hls.loadSource(url);
        hls.attachMedia(element);
        hls.once(Hls.Events.MANIFEST_PARSED, start);
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            stop();
            notice.value = "串流載入失敗，請確認來源與跨域設定。";
          }
        });
      } else {
        stop();
        notice.value = "瀏覽器暫不支援 HLS。";
      }
    } catch {
      notice.value = "請輸入有效的 HTTPS HLS 串流網址。";
    }
  }
  function reportPlaybackError() {
    if (playing.value) notice.value = "影像無法播放，請確認來源。";
  }

  onBeforeUnmount(stop);
  return { notice, playing, isDemo, play, stop, reportPlaybackError };
}
