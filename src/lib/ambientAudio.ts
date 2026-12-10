export type AmbientSoundKind = 'none' | 'brown' | 'rain' | 'hum'

class AmbientAudioEngine {
  private ctx: AudioContext | null = null
  private gainNode: GainNode | null = null
  private sourceNode: AudioNode | null = null
  private oscNode: OscillatorNode | null = null
  private currentKind: AmbientSoundKind = 'none'

  start(kind: AmbientSoundKind, volume = 0.25) {
    this.stop()
    this.currentKind = kind
    if (kind === 'none') return

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    const ctx = new AudioCtx()
    this.ctx = ctx
    const gain = ctx.createGain()
    gain.gain.value = Math.max(0, Math.min(1, volume)) * 0.35
    gain.connect(ctx.destination)
    this.gainNode = gain

    if (kind === 'hum') {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = 110
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 240
      osc.connect(filter)
      filter.connect(gain)
      osc.start()
      this.oscNode = osc
      return
    }

    // Generate 3-second noise buffer for brown noise or filtered rain
    const bufferSize = ctx.sampleRate * 3
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)

    if (kind === 'brown') {
      let lastOut = 0
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1
        data[i] = (lastOut + 0.02 * white) / 1.02
        lastOut = data[i]
        data[i] *= 3.2
      }
    } else {
      // Soft rain: pink-ish filtered noise
      let b0 = 0
      let b1 = 0
      let b2 = 0
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1
        b0 = 0.99765 * b0 + white * 0.099046
        b1 = 0.963 * b1 + white * 0.2965164
        b2 = 0.57 * b2 + white * 1.0526913
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12
      }
    }

    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = kind === 'brown' ? 380 : 1200

    src.connect(filter)
    filter.connect(gain)
    src.start()
    this.sourceNode = src
  }

  setVolume(volume: number) {
    if (this.gainNode) {
      this.gainNode.gain.value = Math.max(0, Math.min(1, volume)) * 0.35
    }
  }

  stop() {
    try {
      if (this.sourceNode && 'stop' in this.sourceNode) {
        ;(this.sourceNode as AudioBufferSourceNode).stop()
      }
      this.oscNode?.stop()
      this.ctx?.close()
    } catch {
      // Ignore already-stopped nodes
    }
    this.sourceNode = null
    this.oscNode = null
    this.gainNode = null
    this.ctx = null
    this.currentKind = 'none'
  }

  getKind() {
    return this.currentKind
  }
}

export const ambientAudio = new AmbientAudioEngine()
