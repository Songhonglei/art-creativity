const responsiveManager = require('../../../../utils/responsive.js')
const storageManager = require('../../../../utils/storage.js')

Page({
  data: {
    // 响应式数据
    deviceClass: '',
    isTablet: false,

    // 模块状态
    currentStep: 0,
    totalSteps: 4,
    moduleProgress: {
      completed: false,
      score: 0,
      accuracy: 0,
      attempts: 0,
      patternsMastered: [],
      tempoSettings: {
        preferred: 120,
        comfortable: [60, 80, 100, 120, 140, 160]
      }
    },

    // 学习步骤
    steps: [
      {
        title: '节奏基础',
        description: '学习节奏的基本概念',
        icon: '🥁'
      },
      {
        title: '节拍练习',
        description: '掌握不同节拍模式',
        icon: '⏱️'
      },
      {
        title: '节奏问答',
        description: '测试节奏掌握能力',
        icon: '❓'
      },
      {
        title: '完成测试',
        description: '总结学习成果',
        icon: '🎉'
      }
    ],

    // 当前页面状态
    pageType: 'introduction', // introduction, learning, quiz, result

    // 节奏数据
    noteValues: [
      {
        name: '全音符',
        symbol: '𝅝',
        beats: 4,
        dotted: false,
        description: '持续4拍',
        color: '#FF6B6B'
      },
      {
        name: '二分音符',
        symbol: '𝅗𝅥',
        beats: 2,
        dotted: false,
        description: '持续2拍',
        color: '#4ECDC4'
      },
      {
        name: '四分音符',
        symbol: '♩',
        beats: 1,
        dotted: false,
        description: '持续1拍',
        color: '#45B7D1'
      },
      {
        name: '八分音符',
        symbol: '♪',
        beats: 0.5,
        dotted: false,
        description: '持续半拍',
        color: '#9B59B6'
      },
      {
        name: '十六分音符',
        symbol: '𝅮',
        beats: 0.25,
        dotted: false,
        description: '持续1/4拍',
        color: '#2ECC71'
      }
    ],

    rests: [
      {
        name: '全休止符',
        symbol: '𝄻',
        beats: 4,
        description: '休止4拍',
        color: '#FF6B6B'
      },
      {
        name: '二分休止符',
        symbol: '𝄼',
        beats: 2,
        description: '休止2拍',
        color: '#4ECDC4'
      },
      {
        name: '四分休止符',
        symbol: '𝄽',
        beats: 1,
        description: '休止1拍',
        color: '#45B7D1'
      },
      {
        name: '八分休止符',
        symbol: '𝄾',
        beats: 0.5,
        description: '休止半拍',
        color: '#9B59B6'
      }
    ],

    // 节拍模式
    timeSignatures: [
      {
        name: '2/4拍',
        beatsPerMeasure: 2,
        beatValue: 4,
        description: '每小节2拍，四分音符为一拍',
        commonIn: '进行曲、波尔卡'
      },
      {
        name: '3/4拍',
        beatsPerMeasure: 3,
        beatValue: 4,
        description: '每小节3拍，四分音符为一拍',
        commonIn: '圆舞曲、小步舞'
      },
      {
        name: '4/4拍',
        beatsPerMeasure: 4,
        beatValue: 4,
        description: '每小节4拍，四分音符为一拍',
        commonIn: '流行音乐、古典音乐'
      },
      {
        name: '6/8拍',
        beatsPerMeasure: 6,
        beatValue: 8,
        description: '每小节6拍，八分音符为一拍',
        commonIn: '爱尔兰音乐、船歌'
      }
    ],

    // 节奏练习模式
    rhythmPatterns: [
      {
        name: '基础节奏',
        difficulty: 'basic',
        pattern: [
          { type: 'note', value: 1, symbol: '♩' }, // 四分音符
          { type: 'note', value: 1, symbol: '♩' }, // 四分音符
          { type: 'note', value: 1, symbol: '♩' }, // 四分音符
          { type: 'note', value: 1, symbol: '♩' }  // 四分音符
        ],
        tempo: 80,
        description: '均匀的四分音符'
      },
      {
        name: '二分与四分',
        difficulty: 'basic',
        pattern: [
          { type: 'note', value: 2, symbol: '𝅗𝅥' }, // 二分音符
          { type: 'note', value: 1, symbol: '♩' }, // 四分音符
          { type: 'note', value: 1, symbol: '♩' }  // 四分音符
        ],
        tempo: 80,
        description: '二分音符与四分音符组合'
      },
      {
        name: '八分音符练习',
        difficulty: 'intermediate',
        pattern: [
          { type: 'note', value: 1, symbol: '♩' },    // 四分音符
          { type: 'note', value: 0.5, symbol: '♪' }, // 八分音符
          { type: 'note', value: 0.5, symbol: '♪' }, // 八分音符
          { type: 'note', value: 1, symbol: '♩' },    // 四分音符
          { type: 'note', value: 1, symbol: '♩' }     // 四分音符
        ],
        tempo: 100,
        description: '四分音符与八分音符组合'
      },
      {
        name: '十六分音符',
        difficulty: 'advanced',
        pattern: [
          { type: 'note', value: 0.5, symbol: '♪' },   // 八分音符
          { type: 'note', value: 0.25, symbol: '𝅮' }, // 十六分音符
          { type: 'note', value: 0.25, symbol: '𝅮' }, // 十六分音符
          { type: 'note', value: 0.5, symbol: '♪' },   // 八分音符
          { type: 'note', value: 1, symbol: '♩' },    // 四分音符
          { type: 'note', value: 1, symbol: '♩' }     // 四分音符
        ],
        tempo: 120,
        description: '包含十六分音符的复杂节奏'
      },
      {
        name: '混合练习',
        difficulty: 'advanced',
        pattern: [
          { type: 'rest', value: 1, symbol: '𝄽' },    // 四分休止符
          { type: 'note', value: 1, symbol: '♩' },    // 四分音符
          { type: 'note', value: 0.5, symbol: '♪' },   // 八分音符
          { type: 'note', value: 0.5, symbol: '♪' },   // 八分音符
          { type: 'note', value: 2, symbol: '𝅗𝅥' }    // 二分音符
        ],
        tempo: 90,
        description: '音符与休止符的混合练习'
      }
    ],

    // 节拍器设置
    metronome: {
      enabled: false,
      tempo: 120,
      beatsPerMeasure: 4,
      currentBeat: 0,
      accentFirstBeat: true,
      volume: 0.8
    },

    // 练习状态
    selectedPattern: null,
    isPlaying: false,
    playbackPosition: 0,
    currentBeat: 0,
    beatIndicator: 0,

    // 问答系统
    currentQuestionIndex: 0,
    questions: [
      {
        question: '这个节奏模式包含几个八分音符？',
        type: 'pattern_analysis',
        pattern: [
          { type: 'note', value: 1, symbol: '♩' },
          { type: 'note', value: 0.5, symbol: '♪' },
          { type: 'note', value: 0.5, symbol: '♪' },
          { type: 'note', value: 1, symbol: '♩' }
        ],
        options: ['0个', '1个', '2个', '3个'],
        correct: 2,
        explanation: '节奏模式中有2个八分音符（♪），每个八分音符占半拍。'
      },
      {
        question: '听节奏：这是哪种拍号的感觉？',
        type: 'listening',
        audioPattern: {
          tempo: 120,
          beatsPerMeasure: 3,
          pattern: [
            { type: 'note', value: 1, symbol: '♩' },
            { type: 'note', value: 1, symbol: '♩' },
            { type: 'note', value: 1, symbol: '♩' }
          ]
        },
        options: ['2/4拍', '3/4拍', '4/4拍', '6/8拍'],
        correct: 1,
        explanation: '这是3/4拍的感觉，每小节有3拍，具有华尔兹的律动感。'
      },
      {
        question: '二分音符在4/4拍中占多少拍？',
        type: 'theory',
        options: ['1拍', '2拍', '3拍', '4拍'],
        correct: 1,
        explanation: '二分音符持续2拍，在4/4拍中占据半个小节的时间。'
      },
      {
        question: '这个节奏的总时值是多少拍？',
        type: 'calculation',
        pattern: [
          { type: 'note', value: 2, symbol: '𝅗𝅥' },
          { type: 'note', value: 1, symbol: '♩' },
          { type: 'note', value: 1, symbol: '♩' }
        ],
        options: ['2拍', '3拍', '4拍', '5拍'],
        correct: 2,
        explanation: '二分音符(2拍) + 四分音符(1拍) + 四分音符(1拍) = 4拍'
      },
      {
        question: '听节奏：这个模式的节奏特点是？',
        type: 'listening',
        audioPattern: {
          tempo: 100,
          beatsPerMeasure: 4,
          pattern: [
            { type: 'note', value: 0.5, symbol: '♪' },
            { type: 'note', value: 0.5, symbol: '♪' },
            { type: 'note', value: 0.5, symbol: '♪' },
            { type: 'note', value: 0.5, symbol: '♪' },
            { type: 'note', value: 2, symbol: '𝅗𝅥' }
          ]
        },
        options: ['前长后短', '前短后长', '均匀节奏', '复杂切分'],
        correct: 1,
        explanation: '这个模式是前短后长的节奏，前面是4个八分音符，后面是二分音符。'
      },
      {
        question: '四分休止符的作用是？',
        type: 'theory',
        options: ['延长音符', ' silence/停顿', '增加音量', '改变音高'],
        correct: 1,
        explanation: '休止符表示音乐的停顿，四分休止符停顿1拍的时间。'
      }
    ],

    currentQuestion: null,
    selectedAnswer: -1,
    showExplanation: false,
    correctAnswers: 0,
    quizStartTime: 0,
    answerTimes: [],

    // 学习内容
    learningContent: {
      rhythmConcepts: [
        {
          concept: '节拍',
          description: '音乐中的基本时间单位，像心跳一样规律',
          icon: '❤️',
          example: '心跳：咚-咚-咚-咚'
        },
        {
          concept: '节奏',
          description: '音符长短的有机组合，是音乐的骨架',
          icon: '🏗️',
          example: '长长短短的音的排列'
        },
        {
          concept: '拍号',
          description: '表示每小节拍数和以什么音符为一拍',
          icon: '📊',
          example: '4/4表示每小节4拍，四分音符为一拍'
        }
      ],
      practiceTips: [
        {
          title: '从慢开始',
          description: '先用较慢的速度练习，准确后再提高速度',
          icon: '🐢'
        },
        {
          title: '数拍子',
          description: '大声数出拍数：1-2-3-4，��助建立节奏感',
          icon: '🔢'
        },
        {
          title: '身体律动',
          description: '用脚打拍子或用手拍腿，让身体感受节奏',
          icon: '💃'
        },
        {
          title: '分解练习',
          description: '困难的部分单独练习，然后连接完整模式',
          icon: '🧩'
        }
      ]
    },

    // 测试结果
    testResult: {
      score: 0,
      correct: 0,
      total: 0,
      accuracy: 0,
      timeSpent: 0,
      grade: '',
      skillsMastered: []
    }
  },

  onLoad() {
    console.log('🥁 节奏训练模块加载')

    // 响应式适配
    this.adaptPage()

    // 初始化模块
    this.initModule()

    // 记录开始时间
    this.startTime = Date.now()
  },

  onShow() {
    // 刷新进度
    this.loadProgress()
  },

  onUnload() {
    // 停止节拍器
    this.stopMetronome()

    // 保存进度和时间
    this.saveProgress()
  },

  /**
   * 响应式适配
   */
  adaptPage() {
    const adaptedData = responsiveManager.adaptPageData({})
    this.setData({
      deviceClass: adaptedData.deviceClass,
      isTablet: adaptedData.isTablet
    })
  },

  /**
   * 初始化模块
   */
  initModule() {
    // 加载保存的进度
    this.loadProgress()

    // 设置第一题
    this.setData({
      currentQuestion: this.data.questions[0],
      pageType: 'introduction'
    })
  },

  /**
   * 加载进度
   */
  loadProgress() {
    try {
      const progress = storageManager.getModuleProgress('rhythm')
      this.setData({
        moduleProgress: progress
      })
    } catch (error) {
      console.error('❌ 加载进度失败:', error)
    }
  },

  /**
   * 保存进度
   */
  saveProgress() {
    try {
      const timeSpent = Math.floor((Date.now() - this.startTime) / 1000)
      const updatedProgress = {
        ...this.data.moduleProgress,
        timeSpent: this.data.moduleProgress.timeSpent + timeSpent
      }

      storageManager.setModuleProgress('rhythm', updatedProgress)
    } catch (error) {
      console.error('❌ 保存进度失败:', error)
    }
  },

  /**
   * 进入下一步
   */
  onNextStep() {
    const nextStep = this.data.currentStep + 1

    if (nextStep >= this.data.totalSteps) {
      // 完成模块
      this.completeModule()
    } else {
      this.setData({
        currentStep: nextStep,
        pageType: this.getPageTypeByStep(nextStep)
      })
    }
  },

  /**
   * 根据步骤获取页面类型
   */
  getPageTypeByStep(step) {
    const pageTypes = ['introduction', 'learning', 'quiz', 'result']
    return pageTypes[step] || 'introduction'
  },

  /**
   * 上一步
   */
  onPrevStep() {
    const prevStep = Math.max(0, this.data.currentStep - 1)
    this.setData({
      currentStep: prevStep,
      pageType: this.getPageTypeByStep(prevStep)
    })
  },

  /**
   * 开始学习
   */
  onStartLearning() {
    this.setData({
      currentStep: 1,
      pageType: 'learning'
    })
  },

  /**
   * 选择节奏模式
   */
  onSelectPattern(e) {
    const { pattern } = e.currentTarget.dataset

    // 震动反馈
    wx.vibrateShort({
      type: 'light'
    })

    this.setData({
      selectedPattern: pattern
    })

    // 停止当前播放
    this.stopPlayback()
  },

  /**
   * 播放节奏模式
   */
  async playPattern() {
    if (!this.data.selectedPattern) {
      wx.showToast({
        title: '请先选择节奏模式',
        icon: 'none'
      })
      return
    }

    if (this.data.isPlaying) {
      this.stopPlayback()
      return
    }

    this.setData({ isPlaying: true })

    try {
      await this.playRhythmPattern(this.data.selectedPattern)
    } catch (error) {
      console.error('播放节奏失败:', error)
      this.setData({ isPlaying: false })
    }
  },

  /**
   * 播放节奏模式
   */
  async playRhythmPattern(pattern) {
    const tempo = pattern.tempo || this.data.metronome.tempo
    const beatDuration = 60000 / tempo // 每拍的毫秒数

    for (let i = 0; i < pattern.pattern.length; i++) {
      if (!this.data.isPlaying) break

      const item = pattern.pattern[i]
      const duration = item.value * beatDuration

      // 更新当前位置
      this.setData({
        playbackPosition: i,
        currentBeat: i + 1
      })

      // 播放声音
      if (item.type === 'note') {
        this.playRhythmSound(item.value)
      } else if (item.type === 'rest') {
        // 休止符不播放声音，但要等待时间
      }

      // 等待持续时间
      await this.sleep(duration)
    }

    // 播放完成
    this.setData({
      isPlaying: false,
      playbackPosition: 0,
      currentBeat: 0
    })
  },

  /**
   * 停止播放
   */
  stopPlayback() {
    this.setData({
      isPlaying: false,
      playbackPosition: 0,
      currentBeat: 0
    })
  },

  /**
   * 播放节奏声音
   */
  playRhythmSound(duration) {
    try {
      const app = getApp()
      if (app.audioManager && app.audioManager.isEnabled()) {
        // 根据音符时值播放不同的音效
        const note = this.getNoteByDuration(duration)
        app.audioManager.playNote(note, 300)
      }
    } catch (error) {
      console.error('播放节奏声音失败:', error)
    }
  },

  /**
   * 根据时值获取音符
   */
  getNoteByDuration(duration) {
    // 根据音符时值分配不同的音高
    if (duration >= 2) return 'C'     // 长音符用低音
    if (duration >= 1) return 'E'     // 中等音符用中音
    if (duration >= 0.5) return 'G'   // 短音符用高音
    return 'A'                        // 最短音符用最高音
  },

  /**
   * 睡眠函数
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  },

  /**
   * 调整速度
   */
  onTempoChange(e) {
    const tempo = e.detail.value
    this.setData({
      'metronome.tempo': tempo
    })
  },

  /**
   * 启动节拍器
   */
  startMetronome() {
    if (this.data.metronome.enabled) {
      this.stopMetronome()
      return
    }

    this.setData({
      'metronome.enabled': true,
      'metronome.currentBeat': 0
    })

    this.runMetronome()
  },

  /**
   * 停止节拍器
   */
  stopMetronome() {
    this.setData({
      'metronome.enabled': false,
      'metronome.currentBeat': 0
    })
  },

  /**
   * 运行节拍器
   */
  runMetronome() {
    if (!this.data.metronome.enabled) return

    const { tempo, beatsPerMeasure, accentFirstBeat, volume } = this.data.metronome
    const beatDuration = 60000 / tempo

    // 播放节拍声音
    const currentBeat = this.data.metronome.currentBeat + 1
    const isAccent = accentFirstBeat && currentBeat === 1

    this.playMetronomeClick(isAccent, volume)

    // 更新当前拍
    this.setData({
      'metronome.currentBeat': currentBeat % beatsPerMeasure
    })

    // 递归调用下一拍
    setTimeout(() => {
      this.runMetronome()
    }, beatDuration)
  },

  /**
   * 播放节拍器声音
   */
  playMetronomeClick(isAccent, volume) {
    try {
      const app = getApp()
      if (app.audioManager && app.audioManager.isEnabled()) {
        // 强拍用高音，弱拍用低音
        const note = isAccent ? 'G' : 'C'
        app.audioManager.playNote(note, 100)
      }
    } catch (error) {
      console.error('播放节拍器声音失败:', error)
    }
  },

  /**
   * 开始测验
   */
  onStartQuiz() {
    this.setData({
      currentStep: 2,
      pageType: 'quiz',
      currentQuestionIndex: 0,
      correctAnswers: 0,
      showExplanation: false,
      selectedAnswer: -1,
      answerTimes: [],
      quizStartTime: Date.now()
    })

    this.loadQuestion()
  },

  /**
   * 加载问题
   */
  loadQuestion() {
    const index = this.data.currentQuestionIndex
    if (index < this.data.questions.length) {
      this.setData({
        currentQuestion: this.data.questions[index],
        selectedAnswer: -1,
        showExplanation: false
      })

      // 播放听力题音频
      if (this.data.currentQuestion.type === 'listening') {
        setTimeout(() => {
          this.playQuizRhythm()
        }, 500)
      }
    } else {
      // 测验完成
      this.finishQuiz()
    }
  },

  /**
   * 播放测验节奏
   */
  async playQuizRhythm() {
    const { audioPattern } = this.data.currentQuestion

    try {
      // 播放两遍
      await this.playRhythmPattern({
        pattern: audioPattern.pattern,
        tempo: audioPattern.tempo
      })

      // 短暂停顿
      await this.sleep(1000)

      await this.playRhythmPattern({
        pattern: audioPattern.pattern,
        tempo: audioPattern.tempo
      })
    } catch (error) {
      console.error('播放测验节奏失败:', error)
    }
  },

  /**
   * 选择答案
   */
  onSelectAnswer(e) {
    const { answerIndex } = e.currentTarget.dataset
    const { currentQuestion } = this.data
    const answerTime = Date.now()

    // 震动反馈
    wx.vibrateShort({
      type: 'light'
    })

    this.setData({
      selectedAnswer: answerIndex,
      answerTimes: [...this.data.answerTimes, answerTime - this.data.quizStartTime]
    })

    // 检查答案
    const isCorrect = answerIndex === currentQuestion.correct

    if (isCorrect) {
      this.setData({
        correctAnswers: this.data.correctAnswers + 1
      })

      // 更新分数
      const app = getApp()
      app.updateScore(10, 'rhythm')

      // 成功反馈
      wx.showToast({
        title: '回答正确！🎉',
        icon: 'success',
        duration: 1500
      })
    } else {
      // 错误反馈
      wx.showToast({
        title: '回答错误',
        icon: 'error',
        duration: 1500
      })
    }

    // 显示解释
    this.setData({
      showExplanation: true
    })
  },

  /**
   * 下一题
   */
  onNextQuestion() {
    const nextIndex = this.data.currentQuestionIndex + 1
    this.setData({
      currentQuestionIndex: nextIndex
    })

    if (nextIndex < this.data.questions.length) {
      setTimeout(() => {
        this.loadQuestion()
      }, 300)
    } else {
      this.finishQuiz()
    }
  },

  /**
   * 完成测验
   */
  finishQuiz() {
    const correct = this.data.correctAnswers
    const total = this.data.questions.length
    const accuracy = Math.round((correct / total) * 100)
    const score = correct * 10
    const timeSpent = Math.floor((Date.now() - this.data.quizStartTime) / 1000)

    // 计算等级
    let grade = ''
    if (accuracy >= 90) grade = '优秀'
    else if (accuracy >= 80) grade = '良好'
    else if (accuracy >= 70) grade = '中等'
    else if (accuracy >= 60) grade = '及格'
    else grade = '需要努力'

    // 统计掌握的技能
    const skillsMastered = this.calculateMasteredSkills()

    const result = {
      score,
      correct,
      total,
      accuracy,
      timeSpent,
      grade,
      skillsMastered
    }

    // 更新进度
    const app = getApp()
    const newScore = this.data.moduleProgress.score + score
    const newAccuracy = Math.round((newScore / 100) * 100)

    app.setModuleProgress('rhythm', {
      score: newScore,
      accuracy: newAccuracy,
      completed: accuracy >= 60,
      attempts: this.data.moduleProgress.attempts + 1,
      patternsMastered: skillsMastered
    })

    this.setData({
      testResult: result,
      currentStep: 3,
      pageType: 'result'
    })
  },

  /**
   * 计算掌握的技能
   */
  calculateMasteredSkills() {
    const mastered = []
    const correctListening = this.data.questions
      .filter(q => q.type === 'listening')
      .map((q, index) => this.data.answerTimes[index] > 0)
      .filter(Boolean).length

    if (correctListening >= 2) mastered.push('节奏听辨能力')
    if (this.data.correctAnswers >= 4) mastered.push('节奏理论知识')
    if (this.data.correctAnswers >= 5) mastered.push('复杂节奏分析')

    return mastered
  },

  /**
   * 完成模块
   */
  completeModule() {
    // 标记模块完成
    const app = getApp()
    app.setModuleProgress('rhythm', {
      completed: true,
      score: Math.max(this.data.moduleProgress.score, 50),
      accuracy: 100,
      attempts: this.data.moduleProgress.attempts + 1
    })

    wx.showToast({
      title: '🎉 模块完成！',
      icon: 'success',
      duration: 2000
    })

    // 返回首页
    setTimeout(() => {
      wx.navigateBack()
    }, 2000)
  },

  /**
   * 重置测验
   */
  onResetQuiz() {
    this.setData({
      currentStep: 2,
      pageType: 'quiz',
      currentQuestionIndex: 0,
      correctAnswers: 0,
      selectedAnswer: -1,
      showExplanation: false
    })

    this.loadQuestion()
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    return {
      title: '🥁 我正在学习节奏训练',
      path: '/pages/modules/theory/rhythm/rhythm',
      imageUrl: '/assets/images/share-rhythm.png'
    }
  }
})