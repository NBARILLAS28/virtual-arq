// Grabacion del lienzo 3D a video.
// 1) Preferido: WebCodecs (H.264) + mp4-muxer -> MP4 estandar, 30 fps constantes y "faststart",
//    que reproducen WhatsApp, iPhone, Android y Windows.
// 2) Respaldo: MediaRecorder (MP4 o WebM segun el navegador; WebM/MP4 fragmentado puede no abrir en WhatsApp).
import { Muxer, ArrayBufferTarget } from '../vendor/mp4-muxer.js';

const FPS = 30;
const MAX_SIDE = 1280;          // lado mayor del video (WhatsApp lo comprime igual)
const H264 = ['avc1.4d0028', 'avc1.42001f', 'avc1.640028'];   // Main 4.0, Baseline 3.1, High 4.0

export class Recorder {
  constructor(canvas) { this.canvas = canvas; this.active = false; this.chunks = []; this.ext = 'mp4'; this.mode = null; }

  static canWebCodecs() { return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined'; }

  static pickType() {
    if (typeof MediaRecorder === 'undefined') return null;
    const list = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    return list.find((t) => MediaRecorder.isTypeSupported(t)) || null;
  }

  async #startCodecs() {
    const cw = this.canvas.width, ch = this.canvas.height;
    const k = Math.min(1, MAX_SIDE / Math.max(cw, ch));
    const w = Math.max(2, Math.round((cw * k) / 2) * 2), h = Math.max(2, Math.round((ch * k) / 2) * 2);
    let codec = null;
    for (const c of H264) {
      const cfg = { codec: c, width: w, height: h, bitrate: 3_000_000, framerate: FPS };
      try { const s = await VideoEncoder.isConfigSupported(cfg); if (s.supported) { codec = c; break; } } catch (_) {}
    }
    if (!codec) return false;
    this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h;
    this.cx = this.cv.getContext('2d', { alpha: false });
    this.muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: FPS }, fastStart: 'in-memory' });
    this.enc = new VideoEncoder({
      output: (chunk, meta) => this.muxer.addVideoChunk(chunk, meta),
      error: (e) => console.warn('VideoEncoder', e),
    });
    this.enc.configure({ codec, width: w, height: h, bitrate: 3_000_000, framerate: FPS, latencyMode: 'quality', avc: { format: 'avc' } });
    this.t0 = performance.now(); this.idx = 0; this.mode = 'codecs'; this.ext = 'mp4';
    this.active = true;
    return true;
  }

  // Llamar justo despues de renderer.render() en cada cuadro.
  capture(now = performance.now()) {
    if (!this.active || this.mode !== 'codecs') return;
    const target = Math.floor(((now - this.t0) / 1000) * FPS);
    let n = Math.min(target - this.idx + 1, 4);          // si el equipo va lento, repite cuadros para no acelerar el video
    if (n <= 0) return;
    if (this.enc.encodeQueueSize > 8) return;            // codificador saturado: salta
    this.cx.drawImage(this.canvas, 0, 0, this.cv.width, this.cv.height);
    while (n-- > 0) {
      const f = new VideoFrame(this.cv, { timestamp: Math.round((this.idx * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
      this.enc.encode(f, { keyFrame: this.idx % (FPS * 2) === 0 });
      f.close(); this.idx++;
    }
  }

  // Cuadro exacto (modo recorrido grabado): el recorrido avanza 1/30 s por cuadro, sin saltos aunque el equipo vaya lento.
  canAccept() { return this.mode !== 'codecs' || this.enc.encodeQueueSize < 6; }
  pushFrame() {
    if (!this.active || this.mode !== 'codecs') return;
    this.cx.drawImage(this.canvas, 0, 0, this.cv.width, this.cv.height);
    const f = new VideoFrame(this.cv, { timestamp: Math.round((this.idx * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    this.enc.encode(f, { keyFrame: this.idx % (FPS * 2) === 0 });
    f.close(); this.idx++;
  }

  async start() {
    if (Recorder.canWebCodecs()) { try { if (await this.#startCodecs()) return true; } catch (e) { console.warn('WebCodecs no disponible', e); } }
    return this.#startMediaRecorder();
  }

  #startMediaRecorder(fps = FPS) {
    const type = Recorder.pickType();
    if (!type || !this.canvas.captureStream) return false;
    this.mode = 'mr'; this.ext = type.startsWith('video/mp4') ? 'mp4' : 'webm';
    const stream = this.canvas.captureStream(fps);
    this.mr = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
    this.chunks = [];
    this.mr.ondataavailable = (e) => e.data && e.data.size && this.chunks.push(e.data);
    this.mr.start(500);
    this.active = true;
    return true;
  }

  async stop() {
    if (!this.active) return null;
    this.active = false;
    if (this.mode === 'codecs') {
      await this.enc.flush(); this.enc.close(); this.muxer.finalize();
      const blob = new Blob([this.muxer.target.buffer], { type: 'video/mp4' });
      return { blob, url: URL.createObjectURL(blob), ext: 'mp4' };
    }
    return new Promise((resolve) => {
      this.mr.onstop = () => {
        const blob = new Blob(this.chunks, { type: this.mr.mimeType });
        resolve({ blob, url: URL.createObjectURL(blob), ext: this.ext });
      };
      this.mr.stop();
    });
  }
}
