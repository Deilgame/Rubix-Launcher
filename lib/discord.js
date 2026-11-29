// RUBIX Launcher 1.3.3
'use strict';
// Минимальный клиент Discord Rich Presence (локальный IPC), без сторонних пакетов.
// Кадр: [opcode:int32 LE][длина:int32 LE][JSON]. Opcode 0 = handshake, 1 = frame, 2 = close.
const net = require('net');
const path = require('path');
const crypto = require('crypto');

const defaultPipe = (i) =>
  process.platform === 'win32'
    ? `\\\\?\\pipe\\discord-ipc-${i}`
    : path.join(process.env.XDG_RUNTIME_DIR || process.env.TMPDIR || '/tmp', `discord-ipc-${i}`);

class DiscordRpc {
  constructor({ pipePath = defaultPipe, retryMs = 15000 } = {}) {
    this.pipePath = pipePath;
    this.retryMs = retryMs;
    this.enabled = false;
    this.clientId = '';
    this.activity = null;
    this.sock = null;
    this.ready = false;
    this.buf = Buffer.alloc(0);
    this.timer = null;
    this.gen = 0; // поколение подключения: отбрасывает события старых сокетов
  }

  configure({ enabled, clientId }) {
    const id = String(clientId || '').trim();
    const on = !!enabled && /^\d{15,25}$/.test(id);
    if (on === this.enabled && id === this.clientId) return;
    this.stop();
    this.enabled = on;
    this.clientId = id;
    if (on) this._connect(0);
  }

  set(activity) {
    this.activity = activity;
    this._push();
  }

  stop() {
    this.gen++;
    clearTimeout(this.timer);
    this.enabled = false;
    this.ready = false;
    if (this.sock) {
      try { this.sock.destroy(); } catch {}
      this.sock = null;
    }
  }

  _retry() {
    if (!this.enabled) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this._connect(0), this.retryMs);
  }

  // перебираем discord-ipc-0..9: Discord занимает первый свободный
  _connect(i) {
    if (!this.enabled) return;
    if (i > 9) return this._retry();
    const gen = ++this.gen;
    const sock = net.createConnection(this.pipePath(i));
    this.sock = sock;
    this.buf = Buffer.alloc(0);
    let opened = false;
    sock.on('connect', () => {
      opened = true;
      this._write(0, { v: 1, client_id: this.clientId });
    });
    sock.on('data', (d) => gen === this.gen && this._onData(d));
    sock.on('error', () => {
      if (gen !== this.gen) return;
      if (!opened) this._connect(i + 1);
    });
    sock.on('close', () => {
      if (gen !== this.gen) return;
      this.ready = false;
      this.sock = null;
      if (opened) this._retry();
    });
  }

  _write(op, payload) {
    if (!this.sock || this.sock.destroyed) return;
    const json = Buffer.from(JSON.stringify(payload));
    const head = Buffer.alloc(8);
    head.writeInt32LE(op, 0);
    head.writeInt32LE(json.length, 4);
    this.sock.write(Buffer.concat([head, json]));
  }

  _onData(d) {
    this.buf = Buffer.concat([this.buf, d]);
    while (this.buf.length >= 8) {
      const op = this.buf.readInt32LE(0);
      const len = this.buf.readInt32LE(4);
      if (this.buf.length < 8 + len) break;
      let msg = null;
      try { msg = JSON.parse(this.buf.slice(8, 8 + len).toString('utf8')); } catch {}
      this.buf = this.buf.slice(8 + len);
      if (op === 2) { try { this.sock.destroy(); } catch {} return; }
      if (op === 3) this._write(4, msg || {}); // ping → pong
      if (msg && msg.evt === 'READY') {
        this.ready = true;
        this._push();
      }
    }
  }

  _push() {
    if (!this.ready) return;
    this._write(1, {
      cmd: 'SET_ACTIVITY',
      args: { pid: process.pid, activity: this.activity || undefined },
      nonce: crypto.randomUUID(),
    });
  }
}

module.exports = { DiscordRpc };
