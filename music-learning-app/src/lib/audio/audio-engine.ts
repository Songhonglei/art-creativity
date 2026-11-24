import * as Tone from 'tone'
import { Note, Chord, AudioSettings, Scale } from '@/types/audio.types'

class AudioEngine {
  private synth: Tone.PolySynth | null = null
  private settings: AudioSettings = {
    volume: 0.7,
    tempo: 120,
    instrument: 'piano'
  }
  private isInitialized = false
  private initializing: Promise<void> | null = null

  async initialize(): Promise<void> {
    const resumeAudio = Tone.start()
    if (this.isInitialized) return resumeAudio
    if (this.initializing) {
      await Promise.all([resumeAudio, this.initializing])
      return
    }
    this.initializing = this.createSynth(resumeAudio).finally(() => { this.initializing = null })
    return this.initializing
  }

  private async createSynth(resumeAudio: Promise<void>): Promise<void> {
    try {
      // 启动 Tone.js 音频上下文
      await resumeAudio

      // 创建合成器
      this.synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.02,
          decay: 0.1,
          sustain: 0.3,
          release: 1
        }
      }).toDestination()

      // 设置音量
      this.synth.volume.value = -10

      this.isInitialized = true
      console.log('Audio engine initialized successfully')
    } catch (error) {
      console.error('Failed to initialize audio engine:', error)
      throw error
    }
  }

  // 播放单个音符
  playNote(note: Note, duration: number = 0.5): void {
    if (!this.synth || !this.isInitialized) {
      console.warn('Audio engine not initialized')
      return
    }

    try {
      const noteName = `${note.name}${note.octave}`
      this.synth.triggerAttackRelease(noteName, duration)

      // 添加视觉效果反馈
      this.addVisualFeedback(note)
    } catch (error) {
      console.error('Error playing note:', error)
    }
  }

  // 播放和弦
  playChord(chord: Chord, duration: number = 1): void {
    if (!this.synth || !this.isInitialized) return

    try {
      const notes = chord.notes.map(note => `${note.name}${note.octave}`)
      this.synth.triggerAttackRelease(notes, duration)

      // 添加和弦视觉反馈
      this.addChordVisualFeedback(chord)
    } catch (error) {
      console.error('Error playing chord:', error)
    }
  }

  // 播放音阶
  playScale(scale: Scale, noteDuration: number = 0.3): void {
    if (!this.synth || !this.isInitialized) return

    try {
      const now = Tone.now()
      scale.notes.forEach((note, index) => {
        const noteName = `${note.name}${note.octave}`
        const time = now + (index * noteDuration)
        this.synth!.triggerAttackRelease(noteName, noteDuration, time)
      })
    } catch (error) {
      console.error('Error playing scale:', error)
    }
  }

  // 设置音量
  setVolume(volume: number): void {
    this.settings.volume = Math.max(0, Math.min(1, volume))
    if (this.synth) {
      this.synth.volume.value = -10 + (this.settings.volume * 20)
    }
  }

  // 设置乐器
  setInstrument(instrument: AudioSettings['instrument']): void {
    this.settings.instrument = instrument

    if (this.synth) {
      switch (instrument) {
        case 'piano':
          this.synth.set({
            oscillator: { type: 'sine' },
            envelope: { attack: 0.02, decay: 0.1, sustain: 0.3, release: 1 }
          })
          break
        case 'synth':
          this.synth.set({
            oscillator: { type: 'sawtooth' },
            envelope: { attack: 0.1, decay: 0.2, sustain: 0.4, release: 0.8 }
          })
          break
        case 'organ':
          this.synth.set({
            oscillator: { type: 'square' },
            envelope: { attack: 0.01, decay: 0.1, sustain: 0.8, release: 0.3 }
          })
          break
        case 'strings':
          this.synth.set({
            oscillator: { type: 'triangle' },
            envelope: { attack: 0.3, decay: 0.1, sustain: 0.7, release: 2 }
          })
          break
      }
    }
  }

  // 停止所有音频
  stopAll(): void {
    if (this.synth) {
      this.synth.releaseAll()
    }
  }

  // 渐进停止音乐播放
  async fadeOut(duration: number = 1000): Promise<void> {
    if (!this.synth) return

    try {
      // 获取当前音量
      const currentVolume = this.synth.volume.value

      // 创建音量淡出动画
      const fadeSteps = 50
      const stepDuration = duration / fadeSteps
      const volumeStep = currentVolume / fadeSteps

      for (let i = 0; i < fadeSteps; i++) {
        this.synth.volume.value = currentVolume - (volumeStep * (i + 1))
        await new Promise(resolve => setTimeout(resolve, stepDuration))
      }

      // 确保停止所有正在播放的音符
      this.synth.releaseAll()

      // 恢复原始音量
      this.synth.volume.value = currentVolume
    } catch (error) {
      console.error('Error fading out audio:', error)
      this.stopAll()
    }
  }

  // 获取当前设置
  getSettings(): AudioSettings {
    return { ...this.settings }
  }

  // 检查是否已初始化
  isReady(): boolean {
    return this.isInitialized
  }

  // 清理资源
  dispose(): void {
    if (this.synth) {
      this.synth.dispose()
      this.synth = null
    }
    this.isInitialized = false
  }

  // 视觉反馈（使用 DOM 事件）
  private addVisualFeedback(note: Note): void {
    // 发送自定义事件供 UI 组件监听
    const event = new CustomEvent('notePlayed', {
      detail: { note, timestamp: Date.now() }
    })
    window.dispatchEvent(event)
  }

  // 和弦视觉反馈
  private addChordVisualFeedback(chord: Chord): void {
    const event = new CustomEvent('chordPlayed', {
      detail: { chord, timestamp: Date.now() }
    })
    window.dispatchEvent(event)
  }
}

// 创建单例实例
export const audioEngine = new AudioEngine()

// 导出一些实用的音符数据
export const noteFrequencies: Record<string, number> = {
  'C3': 130.81,
  'C#3': 138.59,
  'D3': 146.83,
  'D#3': 155.56,
  'E3': 164.81,
  'F3': 174.61,
  'F#3': 185.00,
  'G3': 196.00,
  'G#3': 207.65,
  'A3': 220.00,
  'A#3': 233.08,
  'B3': 246.94,
  'C4': 261.63,
  'C#4': 277.18,
  'D4': 293.66,
  'D#4': 311.13,
  'E4': 329.63,
  'F4': 349.23,
  'F#4': 369.99,
  'G4': 392.00,
  'G#4': 415.30,
  'A4': 440.00,
  'A#4': 466.16,
  'B4': 493.88,
  'C5': 523.25,
}

export const noteColors: Record<string, string> = {
  'C': '#ef4444',
  'D': '#f59e0b',
  'E': '#84cc16',
  'F': '#10b981',
  'G': '#3b82f6',
  'A': '#6366f1',
  'B': '#a855f7',
}