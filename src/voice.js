export class VoiceChat {
  constructor(sendSignal) {
    this.sendSignal = sendSignal;
    this.stream = null;
    this.peers = new Map();
  }

  async start(remoteIds = [], localId = '') {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    await Promise.all(remoteIds.map(id => this.connect(id, String(localId) < String(id))));
  }

  async connect(peerId, initiator = false) {
    if (!peerId || this.peers.has(peerId) || !this.stream) return;
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    const entry = { pc, audio: null };
    this.peers.set(peerId, entry);
    this.stream.getTracks().forEach(track => pc.addTrack(track, this.stream));
    pc.onicecandidate = event => {
      if (event.candidate) this.sendSignal(peerId, { candidate: event.candidate });
    };
    pc.ontrack = event => {
      if (!entry.audio) {
        entry.audio = new Audio();
        entry.audio.autoplay = true;
        entry.audio.playsInline = true;
      }
      entry.audio.srcObject = event.streams[0];
      entry.audio.play().catch(() => {});
    };
    pc.onconnectionstatechange = () => {
      if (['failed', 'closed'].includes(pc.connectionState)) this.drop(peerId);
    };
    if (initiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.sendSignal(peerId, { description: pc.localDescription });
    }
  }

  async handleSignal(peerId, signal) {
    if (!this.stream || !signal) return;
    await this.connect(peerId, false);
    const entry = this.peers.get(peerId);
    if (!entry) return;
    const pc = entry.pc;
    if (signal.description) {
      await pc.setRemoteDescription(signal.description);
      if (signal.description.type === 'offer') {
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.sendSignal(peerId, { description: pc.localDescription });
      }
    } else if (signal.candidate) {
      try { await pc.addIceCandidate(signal.candidate); } catch {}
    }
  }

  drop(peerId) {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    entry.pc.close();
    if (entry.audio) entry.audio.srcObject = null;
    this.peers.delete(peerId);
  }

  stop() {
    for (const id of [...this.peers.keys()]) this.drop(id);
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
  }
}
