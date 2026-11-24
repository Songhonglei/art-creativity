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
      intervalsMastered: []
    },

    // 学习步骤
    steps: [
      {
        title: '音程概念',
        description: '学习音程基础知识',
        icon: '🎼'
      },
      {
        title: '音程练习',
        description: '听辨不同音程类型',
        icon: '🎵'
      },
      {
        title: '互动问答',
        description: '测试音程识别能力',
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

    // 音程数据
    intervalTypes: [
      {
        name: '大二度',
        semitones: 2,
        symbol: 'M2',
        consonance: 'dissonant',
        description: '包含2个半音',
        examples: [{root: 'C', note: 'D'}, {root: 'D', note: 'E'}]
      },
      {
        name: '小三度',
        semitones: 3,
        symbol: 'm3',
        consonance: 'consonant',
        description: '包含3个半音',
        examples: [{root: 'C', note: 'Eb'}, {root: 'D', note: 'F'}]
      },
      {
        name: '大三度',
        semitones: 4,
        symbol: 'M3',
        consonance: 'consonant',
        description: '包含4个半音',
        examples: [{root: 'C', note: 'E'}, {root: 'D', note: 'F#'}]
      },
      {
        name: '纯四度',
        semitones: 5,
        symbol: 'P4',
        consonance: 'perfect',
        description: '包含5个半音',
        examples: [{root: 'C', note: 'F'}, {root: 'D', note: 'G'}]
      },
      {
        name: '纯五度',
        semitones: 7,
        symbol: 'P5',
        consonance: 'perfect',
        description: '包含7个半音',
        examples: [{root: 'C', note: 'G'}, {root: 'D', note: 'A'}]
      },
      {
        name: '大六度',
        semitones: 9,
        symbol: 'M6',
        consonance: 'consonant',
        description: '包含9个半音',
        examples: [{root: 'C', note: 'A'}, {root: 'D', note: 'B'}]
      },
      {
        name: '小七度',
        semitones: 10,
        symbol: 'm7',
        consonance: 'dissonant',
        description: '包含10个半音',
        examples: [{root: 'C', note: 'Bb'}, {root: 'D', note: 'C'}]
      },
      {
        name: '纯八度',
        semitones: 12,
        symbol: 'P8',
        consonance: 'perfect',
        description: '包含12个半音',
        examples: [{root: 'C', note: 'C(高)'}, {root: 'D', note: 'D(高)'}]
      }
    ],

    // 当前选中的音程
    selectedInterval: null,
    playingInterval: false,
    currentRootNote: 'C',
    playMode: 'melodic', // melodic, harmonic

    // 协和性分类
    consonanceTypes: {
      perfect: {
        name: '完全协和音程',
        description: '听起来最和谐、稳定',
        intervals: ['纯四度', '纯五度', '纯八度'],
        color: '#07C160'
      },
      consonant: {
        name: '协和音程',
        description: '听起来较和谐、悦耳',
        intervals: ['小三度', '大三度', '大六度'],
        color: '#1989FA'
      },
      dissonant: {
        name: '不协和音程',
        description: '听起来较紧张、需要解决',
        intervals: ['大二度', '小七度'],
        color: '#FF6034'
      }
    },

    // 问答系统
    currentQuestionIndex: 0,
    questions: [
      {
        question: '听音辨析：这是哪种音程？',
        type: 'listening',
        interval: { root: 'C', note: 'G', semitones: 7, name: '纯五度' },
        options: ['纯四度', '纯五度', '大三度', '小三度'],
        correct: 1,
        explanation: 'C到G是纯五度，包含7个半音，是最和谐的音程之一。'
      },
      {
        question: '听音辨析：这个音程听起来如何？',
        type: 'listening',
        interval: { root: 'C', note: 'Bb', semitones: 10, name: '小七度' },
        options: ['和谐稳定', '紧张不和谐', '明亮开阔', '温暖柔和'],
        correct: 1,
        explanation: '小七度是不协和音程，听起来紧张，通常需要解决到协和音程。'
      },
      {
        question: '音程理论：纯五度包含几个半音？',
        type: 'theory',
        options: ['5个', '6个', '7个', '8个'],
        correct: 2,
        explanation: '纯五度包含7个半音，如C到G。纯五度是最和谐的音程之一。'
      },
      {
        question: '音程分类：大三度属于哪种音程类型？',
        type: 'theory',
        options: ['完全协和音程', '协和音程', '不协和音程', '增音程'],
        correct: 1,
        explanation: '大三度属于协和音程，听起来和谐悦耳，常用于旋律和和声构建。'
      },
      {
        question: '听音辨析：这是哪个协和音程？',
        type: 'listening',
        interval: { root: 'C', note: 'E', semitones: 4, name: '大三度' },
        options: ['大三度', '小三度', '纯四度', '大二度'],
        correct: 0,
        explanation: 'C到E是大三度，包含4个半音，是明亮的协和音程。'
      },
      {
        question: '综合听力：这个音程的度数是？',
        type: 'listening',
        interval: { root: 'D', note: 'F', semitones: 3, name: '小三度' },
        options: ['二度', '三度', '四度', '五度'],
        correct: 1,
        explanation: 'D到F是三度关系（D-E-F），包含3个半音，是小三度音程。'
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
      intervalCharacteristics: [
        {
          type: 'perfect',
          icon: '✨',
          title: '完全协和',
          description: '最和谐稳定，常作为音乐结束的音程',
          examples: ['纯四度', '纯五度', '纯八度']
        },
        {
          type: 'consonant',
          icon: '🌟',
          title: '协和',
          description: '和谐悦耳，音乐中常用的音程',
          examples: ['小三度', '大三度', '大六度']
        },
        {
          type: 'dissonant',
          icon: '⚡',
          title: '不协和',
          description: '紧张需要解决，制造音乐张力',
          examples: ['大二度', '小七度']
        }
      ],
      intervalConstruction: [
        { step: 1, title: '确定根音', description: '选择一个基础音符作为起点' },
        { step: 2, title: '计算半音', description: '根据音程类型确定半音数量' },
        { step: 3, title: '找到冠音', description: '从根音向上数出相应半音数' },
        { step: 4, title: '验证音程', description: '检查音程质量和协和性' }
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
      intervalsMastered: []
    }
  },

  onLoad() {
    console.log('🎼 音程识别练习模块加载')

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
      const progress = storageManager.getModuleProgress('interval')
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

      storageManager.setModuleProgress('interval', updatedProgress)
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
   * 选择音程类型
   */
  onSelectInterval(e) {
    const { interval } = e.currentTarget.dataset

    // 震动反馈
    wx.vibrateShort({
      type: 'light'
    })

    this.setData({
      selectedInterval: interval
    })

    // 播放音程示例
    this.playIntervalExample(interval)
  },

  /**
   * 选择根音
   */
  onSelectRootNote(e) {
    const { note } = e.currentTarget.dataset
    this.setData({
      currentRootNote: note
    })

    // 如果已选择音程类型，播放新的音程
    if (this.data.selectedInterval) {
      this.playIntervalWithRoot(note, this.data.selectedInterval)
    }
  },

  /**
   * 切换播放模式
   */
  onTogglePlayMode() {
    const newMode = this.data.playMode === 'melodic' ? 'harmonic' : 'melodic'
    this.setData({
      playMode: newMode
    })

    // 重新播放当前音程
    if (this.data.selectedInterval) {
      this.playIntervalExample(this.data.selectedInterval)
    }
  },

  /**
   * 播放音程示例
   */
  playIntervalExample(interval) {
    this.playIntervalWithRoot(this.data.currentRootNote, interval)
  },

  /**
   * 播放指定根音的音程
   */
  playIntervalWithRoot(rootNote, interval) {
    try {
      const app = getApp()
      if (app.audioManager && app.audioManager.isEnabled()) {
        this.setData({ playingInterval: true })

        // 构建音程
        const note2 = this.getIntervalNote(rootNote, interval.semitones)

        if (this.data.playMode === 'melodic') {
          // 旋律式：先后播放
          app.audioManager.playInterval(rootNote, note2, 500).then(() => {
            this.setData({ playingInterval: false })
          }).catch((error) => {
            console.warn('音程播放失败:', error)
            this.setData({ playingInterval: false })
          })
        } else {
          // 和声式：同时播放
          app.audioManager.playChord([rootNote, note2], 1500).then(() => {
            this.setData({ playingInterval: false })
          }).catch((error) => {
            console.warn('音程播放失败:', error)
            this.setData({ playingInterval: false })
          })
        }
      }
    } catch (error) {
      console.error('播放音程失败:', error)
      this.setData({ playingInterval: false })
    }
  },

  /**
   * 根据半音数计算目标音符
   */
  getIntervalNote(rootNote, semitones) {
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
    const rootIndex = notes.indexOf(rootNote)
    const targetIndex = (rootIndex + semitones) % 12
    return notes[targetIndex]
  },

  /**
   * 播放音程对比
   */
  playIntervalComparison() {
    const intervals = this.data.intervalTypes.filter(interval =>
      interval.consonance === 'perfect'
    ).slice(0, 3)

    let index = 0
    const playNext = () => {
      if (index < intervals.length) {
        const interval = intervals[index]
        this.playIntervalWithRoot('C', interval)
        index++
        setTimeout(playNext, 2000)
      }
    }

    playNext()
  },

  /**
   * 播放所有音程类型
   */
  playAllIntervals() {
    let index = 0
    const intervals = this.data.intervalTypes

    const playNext = () => {
      if (index < intervals.length) {
        const interval = intervals[index]
        this.playIntervalWithRoot('C', interval)

        // 高亮当前播放的音程
        this.setData({
          selectedInterval: interval
        })

        index++
        setTimeout(playNext, 1800)
      } else {
        // 播放完成后清除选中状态
        this.setData({
          selectedInterval: null
        })
      }
    }

    playNext()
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
          this.playQuizInterval()
        }, 500)
      }
    } else {
      // 测验完成
      this.finishQuiz()
    }
  },

  /**
   * 播放测验音程
   */
  playQuizInterval() {
    const { interval } = this.data.currentQuestion

    try {
      const app = getApp()
      if (app.audioManager && app.audioManager.isEnabled()) {
        // 旋律式播放测验音程
        app.audioManager.playInterval(interval.root, interval.note, 600)
      }
    } catch (error) {
      console.error('播放测验音程失败:', error)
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
      app.updateScore(10, 'interval')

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

    // 统计掌握的音程类型
    const intervalsMastered = this.calculateMasteredIntervals()

    const result = {
      score,
      correct,
      total,
      accuracy,
      timeSpent,
      grade,
      intervalsMastered
    }

    // 更新进度
    const app = getApp()
    const newScore = this.data.moduleProgress.score + score
    const newAccuracy = Math.round((newScore / 100) * 100)

    app.setModuleProgress('interval', {
      score: newScore,
      accuracy: newAccuracy,
      completed: accuracy >= 60,
      attempts: this.data.moduleProgress.attempts + 1,
      intervalsMastered: intervalsMastered
    })

    this.setData({
      testResult: result,
      currentStep: 3,
      pageType: 'result'
    })
  },

  /**
   * 计算掌握的音程类型
   */
  calculateMasteredIntervals() {
    // 根据答题正确率判断掌握的音程类型
    const correctListening = this.data.questions
      .filter(q => q.type === 'listening')
      .map((q, index) => this.data.answerTimes[index] > 0)
      .filter(Boolean).length

    const mastered = []
    if (correctListening >= 2) mastered.push('协和音程识别')
    if (correctListening >= 3) mastered.push('音程分类掌握')
    if (this.data.correctAnswers >= 5) mastered.push('理论应用能力')

    return mastered
  },

  /**
   * 完成模块
   */
  completeModule() {
    // 标记模块完成
    const app = getApp()
    app.setModuleProgress('interval', {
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
      title: '🎼 我正在学习音程识别',
      path: '/pages/modules/theory/interval/interval',
      imageUrl: '/assets/images/share-interval.png'
    }
  }
})