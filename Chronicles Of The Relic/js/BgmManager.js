/**
 * BgmManager.js
 * Implementasi resmi YouTube IFrame Player API untuk BGM Dragon Chase.
 * Video ID: l6X_Bk6cva4 (https://youtu.be/l6X_Bk6cva4?si=M4DaSPH0mrLRQkw4)
 *
 * Ketentuan:
 * - Hanya membuat satu player YouTube (tidak pernah membuat iframe baru tiap frame).
 * - Tidak mengklaim musik berjalan sebelum status YT.PlayerState.PLAYING dilaporkan.
 * - Menangani BUFFERING, PLAYING, PAUSED, ENDED, dan ERROR dengan jelas.
 * - Tidak mengganti sumber musik secara otomatis jika gagal.
 */
const YOUTUBE_BGM_VIDEO_ID = 'l6X_Bk6cva4';

class BgmManager {
  constructor() {
    this.player = null;
    this.apiLoaded = false;
    this.apiLoading = false;
    this.isReady = false;
    this.isPrimed = false;

    this.ytState = 'UNSTARTED'; // UNSTARTED | BUFFERING | PLAYING | PAUSED | ENDED | ERROR
    this.currentTrack = null;
    this.isPlaying = false;
    this.isPaused = false;
    this.pendingPlay = false;

    this.targetVolume = 0.7;
    this.muted = false;
    this.currentGain = 0;
    this.fadeRaf = null;

    this.lastErrorMessage = '';
    this.onStatusCallback = null;

    this.loadSettings();
    this.initYouTubeAPI();
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem('relic_runner_audio');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.musicVolume === 'number') this.targetVolume = parsed.musicVolume;
        if (typeof parsed.muted === 'boolean') this.muted = parsed.muted;
      }
    } catch (_) {}
  }

  setStatusCallback(cb) {
    this.onStatusCallback = cb;
  }

  notifyStatus(msg, isError = false) {
    if (isError) {
      this.lastErrorMessage = msg;
      console.error(`[BgmManager YouTube ERROR] ${msg}`);
    }
    if (this.onStatusCallback) {
      this.onStatusCallback(msg, isError);
    }
  }

  initYouTubeAPI() {
    if (this.apiLoaded || this.apiLoading) return;
    this.apiLoading = true;

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      this.apiLoaded = true;
      this.createPlayer();
    };

    if (window.YT && window.YT.Player) {
      this.apiLoaded = true;
      this.createPlayer();
      return;
    }

    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = () => {
      this.ytState = 'ERROR';
      this.notifyStatus('Gagal memuat YouTube IFrame Player API (periksa koneksi internet).', true);
    };
    document.head.appendChild(tag);
  }

  createPlayer() {
    if (this.player) return;
    const container = document.getElementById('yt-bgm-player');
    if (!container) {
      this.notifyStatus('Elemen #yt-bgm-player tidak ditemukan di halaman.', true);
      return;
    }

    try {
      this.player = new window.YT.Player('yt-bgm-player', {
        height: '160',
        width: '240',
        videoId: YOUTUBE_BGM_VIDEO_ID,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1
        },
        events: {
          onReady: (e) => this.handleReady(e),
          onStateChange: (e) => this.handleStateChange(e),
          onError: (e) => this.handleError(e)
        }
      });
    } catch (err) {
      this.ytState = 'ERROR';
      this.notifyStatus(`Gagal menginisialisasi YouTube Player: ${err.message}`, true);
    }
  }

  handleReady() {
    this.isReady = true;
    this.applyVolumeToPlayer();
    this.notifyStatus(`YouTube Player siap (ID: ${YOUTUBE_BGM_VIDEO_ID}).`, false);

    if (this.pendingPlay && this.currentTrack === 'dragon_chase' && !this.isPaused) {
      this.pendingPlay = false;
      this.startYouTubePlayback(1.6);
    }
  }

  handleStateChange(event) {
    const YT = window.YT;
    if (!YT || !YT.PlayerState) return;
    const s = event.data;

    if (s === YT.PlayerState.BUFFERING) {
      this.ytState = 'BUFFERING';
      this.notifyStatus('YouTube BGM: Buffering...', false);
    } else if (s === YT.PlayerState.PLAYING) {
      this.ytState = 'PLAYING';
      // Jika ini hanya priming senyap saat user klik Mulai Petualangan (masih di Dormant Statue)
      if (!this.isPrimed && this.currentTrack !== 'dragon_chase') {
        this.isPrimed = true;
        this.player.pauseVideo();
        this.player.seekTo(0, true);
        this.applyVolumeToPlayer();
        return;
      }
      this.isPrimed = true;
      this.isPlaying = true;
      this.isPaused = false;
      this.notifyStatus(`YouTube BGM: PLAYING (${YOUTUBE_BGM_VIDEO_ID})`, false);
    } else if (s === YT.PlayerState.PAUSED) {
      this.ytState = 'PAUSED';
      this.isPlaying = false;
      if (this.currentTrack === 'dragon_chase') {
        this.notifyStatus('YouTube BGM: PAUSED', false);
      }
    } else if (s === YT.PlayerState.ENDED) {
      this.ytState = 'ENDED';
      this.isPlaying = false;
      // Loop otomatis selama gameplay masih berjalan
      if (this.currentTrack === 'dragon_chase' && !this.isPaused) {
        this.player.seekTo(0, true);
        this.player.playVideo();
      }
    }
  }

  handleError(event) {
    this.ytState = 'ERROR';
    this.isPlaying = false;
    const code = event ? event.data : -1;
    let detail = `Kode error YouTube: ${code}.`;
    if (code === 2) detail = 'Parameter video ID YouTube tidak valid (Error 2).';
    else if (code === 5) detail = 'Error pemutar HTML5 YouTube (Error 5).';
    else if (code === 100) detail = 'Video YouTube tidak ditemukan atau bersifat privat (Error 100).';
    else if (code === 101 || code === 150) {
      detail = 'Pemilik video YouTube tidak mengizinkan pemutaran tersemat / embedded playback (Error 101/150).';
    }
    this.notifyStatus(detail, true);
  }

  applyVolumeToPlayer() {
    if (!this.player || !this.isReady) return;
    if (this.muted) {
      this.player.mute();
      this.player.setVolume(0);
    } else {
      this.player.unMute();
      const vol = Math.round(Math.max(0, Math.min(1, this.targetVolume * this.currentGain)) * 100);
      this.player.setVolume(vol);
    }
  }

  setVolume(v) {
    this.targetVolume = Math.max(0, Math.min(1, v));
    this.applyVolumeToPlayer();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.applyVolumeToPlayer();
  }

  /**
   * Menyiapkan playVideo() melalui interaksi pengguna yang sah (tombol Start Game / Play)
   * tanpa membocorkan suara sebelum fase Dragon Chase.
   */
  primeOnUserGesture() {
    if (this.isPrimed || !this.isReady || !this.player) return;
    if (this.currentTrack === 'dragon_chase') return;
    try {
      this.player.mute();
      this.player.playVideo();
    } catch (_) {}
  }

  /**
   * Memulai pemutaran BGM YouTube saat fase Dragon Chase dimulai (hanya 1x, dengan fade-in).
   */
  playChaseBGM(fadeInSec = 1.8) {
    if (this.currentTrack === 'dragon_chase' && (this.isPlaying || this.ytState === 'BUFFERING') && !this.isPaused) {
      return;
    }

    this.currentTrack = 'dragon_chase';
    this.isPaused = false;

    if (!this.isReady || !this.player) {
      this.pendingPlay = true;
      this.notifyStatus('Menunggu YouTube Player siap untuk memutar BGM...', false);
      return;
    }

    this.startYouTubePlayback(fadeInSec);
  }

  startYouTubePlayback(fadeInSec) {
    if (!this.player || !this.isReady) return;
    this.currentGain = 0;
    this.applyVolumeToPlayer();

    try {
      this.player.playVideo();
      this.fadeTo(1.0, fadeInSec);
    } catch (err) {
      this.ytState = 'ERROR';
      this.notifyStatus(`Gagal memanggil playVideo(): ${err.message}`, true);
    }
  }

  pause() {
    if (this.currentTrack !== 'dragon_chase' || this.isPaused) return;
    this.isPaused = true;
    if (this.fadeRaf) {
      cancelAnimationFrame(this.fadeRaf);
      this.fadeRaf = null;
    }
    if (this.player && this.isReady) {
      this.player.pauseVideo();
    }
  }

  resume() {
    if (this.currentTrack !== 'dragon_chase' || !this.isPaused) return;
    this.isPaused = false;
    if (this.player && this.isReady) {
      this.applyVolumeToPlayer();
      this.player.playVideo();
    }
  }

  stop(fadeOutSec = 0.8) {
    this.pendingPlay = false;
    if (this.currentTrack === null && !this.isPlaying && !this.isPaused) return;
    this.isPaused = false;

    if (!this.player || !this.isReady || fadeOutSec <= 0) {
      if (this.fadeRaf) {
        cancelAnimationFrame(this.fadeRaf);
        this.fadeRaf = null;
      }
      if (this.player && this.isReady) {
        this.player.pauseVideo();
        this.player.seekTo(0, true);
      }
      this.isPlaying = false;
      this.currentTrack = null;
      this.currentGain = 0;
      return;
    }

    this.fadeTo(0, fadeOutSec, () => {
      if (this.player && this.isReady) {
        this.player.pauseVideo();
        this.player.seekTo(0, true);
      }
      this.isPlaying = false;
      this.currentTrack = null;
    });
  }

  fadeTo(targetGain, durationSec, onDone) {
    if (this.fadeRaf) {
      cancelAnimationFrame(this.fadeRaf);
      this.fadeRaf = null;
    }
    const startGain = this.currentGain;
    const startTime = performance.now();
    const durMs = Math.max(50, durationSec * 1000);

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / durMs);
      this.currentGain = startGain + (targetGain - startGain) * t;
      this.applyVolumeToPlayer();
      if (t < 1) {
        this.fadeRaf = requestAnimationFrame(step);
      } else {
        this.fadeRaf = null;
        if (onDone) onDone();
      }
    };
    this.fadeRaf = requestAnimationFrame(step);
  }
}
