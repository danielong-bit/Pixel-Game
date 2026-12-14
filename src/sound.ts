export class NightSound {
  private ctx?: AudioContext
  private gain?: GainNode
  on = false
  toggle() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      const output = (this.gain = ctx.createGain())
      output.connect(ctx.destination)
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      const rain = ctx.createBufferSource()
      rain.buffer = buffer
      rain.loop = true
      const low = ctx.createBiquadFilter()
      low.frequency.value = 780
      rain.connect(low).connect(output)
      rain.start()
      for (const hz of [73.4, 73.8, 110]) {
        const bass = ctx.createOscillator()
        const volume = ctx.createGain()
        volume.gain.value = 0.16
        bass.frequency.value = hz
        bass.connect(volume).connect(output)
        bass.start()
      }
    }
    this.on = !this.on
    if (this.on) void this.ctx.resume()
    this.gain!.gain.setTargetAtTime(this.on ? 0.17 : 0, this.ctx.currentTime, 0.04)
    this.note(523)
  }
  note(hz: number, length = 1.3) {
    if (!this.ctx || !this.on) return
    const t = this.ctx.currentTime
    for (const ratio of [1, 2.03, 3.96]) {
      const wave = this.ctx.createOscillator(),
        volume = this.ctx.createGain()
      wave.frequency.value = hz * ratio
      volume.gain.setValueAtTime(0, t)
      volume.gain.linearRampToValueAtTime(0.47 / ratio, t + 0.012)
      volume.gain.exponentialRampToValueAtTime(0.0001, t + length / ratio)
      wave.connect(volume).connect(this.gain!)
      wave.start(t)
      wave.stop(t + length)
    }
  }
}
