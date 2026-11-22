<script setup lang="ts">
import { Video, Play, Square } from "lucide-vue-next";
import { useHlsPlayer } from "~/composables/client/useHlsPlayer";

const feed = ref(useRuntimeConfig().public.cameraUrl);
const demo = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
const video = useTemplateRef<HTMLVideoElement>("video");
const { notice, playing, isDemo, play, stop, reportPlaybackError } = useHlsPlayer(video);
</script>

<template>
  <div class="camera">
    <div class="camera-screen">
      <video
        ref="video"
        v-show="playing"
        controls
        muted
        playsinline
        @error="reportPlaybackError"
      ></video>
      <div v-if="!playing">
        <Video :size="32" />
        <p>選擇 HLS 串流開始觀看</p>
      </div>
      <span v-if="isDemo" class="camera-sample">HLS 測試影片</span>
    </div>
    <form class="camera-actions" @submit.prevent="play(feed)">
      <label for="feed">CCTV 串流網址</label>
      <div>
        <input
          id="feed"
          v-model.trim="feed"
          placeholder="https://…/stream.m3u8"
        />
        <button class="primary" type="submit"><Play :size="15" />播放</button>
        <button v-if="playing" class="secondary" type="button" @click="stop">
          <Square :size="14" />停止
        </button>
      </div>
    </form>
    <button class="secondary" @click="play(demo, true)">
      播放 HLS 測試影片
    </button>
    <p v-if="notice" role="status">{{ notice }}</p>
  </div>
</template>
