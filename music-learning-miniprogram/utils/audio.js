/**
 * 音频管理器
 * 负责音频播放、音频文件管理、音效处理
 */

class AudioManager {
  constructor() {
    this.audioContext = null
    this.audioPool = {}
    this.pendingAudio = new Map()
    this.activePlayback = new Map()
    this.currentPlaying = null
    this.isInitialized = false
    this.settings = {
      volume: 1.0,
      enabled: true,
      preloadLevel: 'essential' // 'essential' | 'medium' | 'full'
    }
    // 不在构造函数中初始化，延迟到 app.js 中显式调用
  }

  /**
   * 初始化音频系统
   */
  init() {
    if (this.isInitialized) return

    try {
      // 创建音频上下文
      this.audioContext = wx.createWebAudioContext ?
        wx.createWebAudioContext() :
        wx.createInnerAudioContext()

      // 加载设置
      this.loadSettings()

      // 预加载核心音频
      this.preloadEssentialAudio()

      this.isInitialized = true
      console.log('🎵 音频系统初始化成功')

    } catch (error) {
      console.error('❌ 音频系统初始化失败:', error)
      this.fallbackToSimpleAudio()
    }
  }

  /**
   * 降级到简单音频模式
   */
  fallbackToSimpleAudio() {
    console.log('🎵 使用简单音频模式')
    this.audioContext = null
    this.audioPool = {}
    this.settings.preloadLevel = 'none'
  }

  /**
   * 加载音频设置
   */
  loadSettings() {
    try {
      const app = getApp()
      if (!app || !app.globalData || !app.globalData.settings) {
        // 应用未初始化或设置不存在，使用默认设置
        return
      }

      const userSettings = app.globalData.settings
      this.settings = {
        volume: userSettings.soundVolume ?? 1.0,
        enabled: userSettings.soundEnabled !== false,
        preloadLevel: 'essential'
      }
      console.log('🎵 音频设置加载成功:', this.settings)
    } catch (error) {
      console.warn('⚠️ 加载音频设置失败:', error.message)
    }
  }

  /**
   * 预加载核心音频文件
   */
  async preloadEssentialAudio() {
    if (!this.settings.enabled) return

    const essentialAudio = [
      'notes/c.mp3',
      'notes/d.mp3',
      'notes/e.mp3',
      'notes/f.mp3',
      'notes/g.mp3',
      'notes/a.mp3',
      'notes/b.mp3',
      'effects/success.mp3',
      'effects/error.mp3',
      'effects/click.mp3'
    ]

    try {
      for (const audioPath of essentialAudio) {
        await this.preloadAudio(audioPath)
      }
      console.log('🎵 核心音频预加载完成')
    } catch (error) {
      console.warn('⚠️ 核心音频预加载失败:', error)
    }
  }

  /**
   * 预加载单个音频文件
   * @param {string} audioPath - 音频文件路径
   * @returns {Promise} 预加载Promise
   */
  preloadAudio(audioPath) {
    if (this.audioPool[audioPath]) return Promise.resolve(this.audioPool[audioPath])
    if (this.pendingAudio.has(audioPath)) return this.pendingAudio.get(audioPath)

    const pending = new Promise((resolve, reject) => {
      const audio = wx.createInnerAudioContext()
      const finish = (error) => {
        clearTimeout(timer)
        audio.offCanplay(onReady)
        audio.offError(onError)
        if (error) {
          audio.destroy()
          reject(error)
        } else {
          this.audioPool[audioPath] = audio
          resolve(audio)
        }
      }
      const onReady = () => finish()
      const onError = error => finish(error || new Error('音频加载失败'))
      const timer = setTimeout(() => finish(new Error('音频加载超时')), 5000)
      audio.onCanplay(onReady)
      audio.onError(onError)
      audio.src = `/assets/audio/${audioPath}`
    }).finally(() => this.pendingAudio.delete(audioPath))
    this.pendingAudio.set(audioPath, pending)
    return pending
  }

  getAudioInstance(audioPath) {
    return this.preloadAudio(audioPath)
  }

  /**
   * 播放鼓组音效
   * @param {string} drumId - 鼓ID
   * @returns {Promise} 播放Promise
   */
  async playDrum(drumId) {
    if (!this.settings.enabled) return Promise.resolve()

    try {
      const audioPath = `instruments/drums/${drumId}.mp3`
      const audio = await this.getAudioInstance(audioPath)

      if (!audio) {
        console.warn(`⚠️ 鼓组音频不存在: ${drumId}`)
        return this.fallbackBeep()
      }

      return this.playAudio(audio, 0) // 鼓组通常播放到底
    } catch (error) {
      console.error(`❌ 播放鼓组失败: ${drumId}`, error)
      return this.fallbackBeep()
    }
  }

  /**
   * 播放吉他音效
   * @param {string} note - 基础音名
   * @param {number} fret - 品格数
   * @returns {Promise} 播放Promise
   */
  async playGuitarNote(note, fret) {
    if (!this.settings.enabled) return
    const step = Number(fret)
    if (!Number.isInteger(step) || step < 0 || step > 12) return
    try {
      const audio = await this.getAudioInstance(`instruments/guitar/${note.toLowerCase()}.mp3`)
      return this.playAudio(audio, 500, 2 ** (step / 12))
    } catch (error) {
      console.warn('吉他音频加载失败', error)
      return this.fallbackBeep()
    }
  }

  /**
   * 播放音符
   * @param {string} note - 音符名称 (C, D, E, F, G, A, B)
   * @param {number} duration - 持续时间 (毫秒)
   * @param {number} octave - 八度 (默认4)
   * @returns {Promise} 播放Promise
   */
  async playNote(note, duration = 500, octave = 4) {
    if (!this.settings.enabled) return Promise.resolve()

    try {
      // 规范化文件名: C# -> c-sharp
      const parsed = /^([a-g])(#?)([0-8])?$/i.exec(note)
      if (!parsed) return this.fallbackBeep()
      const pitch = parsed[1].toLowerCase()
      const targetOctave = parsed[3] ? Number(parsed[3]) : octave
      const sharp = Boolean(parsed[2])
      const file = targetOctave === 3 || targetOctave === 4 || (targetOctave === 5 && pitch === 'c' && !sharp)
        ? `instruments/piano/${pitch}${sharp ? 's' : ''}${targetOctave}.mp3`
        : `notes/${pitch}${sharp ? '-sharp' : ''}.mp3`
      const audio = await this.getAudioInstance(file)

      if (!audio) {
        console.warn(`⚠️ 音符音频不存在: ${note}`)
        return this.fallbackBeep()
      }

      return this.playAudio(audio, duration)
    } catch (error) {
      console.error(`❌ 播放音符失败: ${note}`, error)
      return this.fallbackBeep()
    }
  }

  /**
   * 播放和弦
   * @param {Array<string>} notes - 音符数组
   * @param {number} duration - 持续时间 (毫秒)
   * @returns {Promise} 播放Promise
   */
  async playChord(notes, duration = 1000) {
    if (!this.settings.enabled) return Promise.resolve()

    try {
      const promises = notes.map(note => this.playNote(note, duration))
      return Promise.all(promises)
    } catch (error) {
      console.error('❌ 播放和弦失败:', error)
      return Promise.resolve()
    }
  }

  /**
   * 播放音程
   * @param {string} note1 - 第一个音符
   * @param {string} note2 - 第二个音符
   * @param {number} interval - 间隔时间 (毫秒)
   * @returns {Promise} 播放Promise
   */
  async playInterval(note1, note2, interval = 500) {
    if (!this.settings.enabled) return Promise.resolve()

    try {
      await this.playNote(note1)
      setTimeout(async () => {
        await this.playNote(note2)
      }, interval)
    } catch (error) {
      console.error('❌ 播放音程失败:', error)
    }
  }

  /**
   * 播放音效
   * @param {string} effectName - 音效名称
   * @returns {Promise} 播放Promise
   */
  async playEffect(effectName) {
    if (!this.settings.enabled) return Promise.resolve()

    try {
      const audioPath = `effects/${effectName}.mp3`
      const audio = await this.getAudioInstance(audioPath)

      if (!audio) {
        console.warn(`⚠️ 音效文件不存在: ${effectName}`)
        return Promise.resolve()
      }

      return this.playAudio(audio, 1000)
    } catch (error) {
      console.error(`❌ 播放音效失败: ${effectName}`, error)
      return Promise.resolve()
    }
  }

  /**
   * 播放乐器音色
   * @param {string} instrument - 乐器名称
   * @param {string} note - 音符名称
   * @param {number} duration - 持续时间
   * @returns {Promise} 播放Promise
   */
  async playInstrument(instrument, note, duration = 500) {
    if (!this.settings.enabled) return Promise.resolve()

    try {
      // 规范化文件名: C#3 -> cs3 (钢琴/吉他等乐器文件通常用s代替#)
      const safeNote = note.toLowerCase().replace('#', 's')
      const audioPath = `instruments/${instrument}/${safeNote}.mp3`
      const audio = await this.getAudioInstance(audioPath)

      if (!audio) {
        // 回退到基础音符
        return this.playNote(note, duration)
      }

      return this.playAudio(audio, duration)
    } catch (error) {
      console.error(`❌ 播放乐器音频失败: ${instrument} - ${note}`, error)
      return this.playNote(note, duration)
    }
  }

  /**
   * 播放音频文件
   * @param {Object} audio - 音频实例
   * @param {number} duration - 持续时间
   * @returns {Promise} 播放Promise
   */
  playAudio(audio, duration, rate = 1) {
    if (!audio) return Promise.reject(new Error('音频实例不存在'))
    const previous = this.activePlayback.get(audio)
    if (previous) previous()
    audio.stop()
    return new Promise((resolve, reject) => {
      let timer
      const finish = (error) => {
        if (this.activePlayback.get(audio) !== onEnded) return
        this.activePlayback.delete(audio)
        clearTimeout(timer)
        audio.offEnded(onEnded)
        audio.offError(onError)
        if (error) reject(error)
        else resolve()
      }
      const onEnded = () => finish()
      const onError = error => finish(error || new Error('音频播放失败'))
      this.activePlayback.set(audio, onEnded)
      audio.onEnded(onEnded)
      audio.onError(onError)
      audio.volume = this.settings.volume
      if ('playbackRate' in audio) audio.playbackRate = rate
      if (duration > 0) timer = setTimeout(() => {
        audio.stop()
        finish()
      }, duration)
      try {
        audio.play()
      } catch (error) {
        finish(error)
      }
    })
  }

  /**
   * 降级蜂鸣声
   * @returns {Promise} 蜂鸣声Promise
   */
  fallbackBeep() {
    return new Promise((resolve) => {
      if (!this.settings.enabled) {
        resolve()
        return
      }

      // 使用系统蜂鸣
      wx.vibrateShort({
        type: 'light'
      })

      setTimeout(resolve, 100)
    })
  }

  /**
   * 停止所有音频
   */
  stopAll() {
    Object.values(this.audioPool).forEach(audio => {
      if (audio) {
        const finish = this.activePlayback.get(audio)
        if (finish) finish()
        audio.stop()
      }
    })
  }

  /**
   * 设置音量
   * @param {number} volume - 音量 (0.0 - 1.0)
   */
  setVolume(volume) {
    this.settings.volume = Math.max(0, Math.min(1, volume))

    // 更新所有音频的音量
    Object.values(this.audioPool).forEach(audio => {
      if (audio) {
        audio.volume = this.settings.volume
      }
    })
  }

  /**
   * 启用/禁用音频
   * @param {boolean} enabled - 是否启用
   */
  setEnabled(enabled) {
    this.settings.enabled = enabled

    if (!enabled) {
      this.stopAll()
    }
  }

  /**
   * 获取当前音量
   * @returns {number} 当前音量
   */
  getVolume() {
    return this.settings.volume
  }

  /**
   * 获取音频启用状态
   * @returns {boolean} 是否启用
   */
  isEnabled() {
    return this.settings.enabled
  }

  /**
   * 清理音频资源
   */
  dispose() {
    this.stopAll()

    Object.values(this.audioPool).forEach(audio => {
      if (audio) {
        audio.destroy()
      }
    })

    this.audioPool = {}
    this.audioContext = null
    this.isInitialized = false
  }

  /**
   * 获取音频统计信息
   * @returns {Object} 音频统计
   */
  getStats() {
    return {
      initialized: this.isInitialized,
      enabled: this.settings.enabled,
      volume: this.settings.volume,
      poolSize: Object.keys(this.audioPool).length,
      preloadLevel: this.settings.preloadLevel
    }
  }

  /**
   * 调试音频系统
   */
  debug() {
    console.group('🎵 AudioManager Debug Info')
    console.log('Initialized:', this.isInitialized)
    console.log('Enabled:', this.settings.enabled)
    console.log('Volume:', this.settings.volume)
    console.log('Audio Pool Size:', Object.keys(this.audioPool).length)
    console.log('Preloaded Files:', Object.keys(this.audioPool))
    console.log('Stats:', this.getStats())
    console.groupEnd()
  }
}

// 创建全局单例
const audioManager = new AudioManager()

module.exports = audioManager