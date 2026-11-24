/**
 * 设备适配管理器
 * 负责设备类型检测、响应式配置管理、屏幕适配
 */

class DeviceManager {
  constructor() {
    this.systemInfo = null
    this.deviceConfig = {}
    this.init()
  }

  /**
   * 初始化设备管理器
   */
  init() {
    // 使用新的 API 替代 wx.getSystemInfoSync()
    const windowInfo = wx.getWindowInfo()
    const deviceInfo = wx.getDeviceInfo()

    // 合并信息以兼容旧代码
    this.systemInfo = {
      screenWidth: windowInfo.screenWidth,
      screenHeight: windowInfo.screenHeight,
      windowWidth: windowInfo.windowWidth,
      windowHeight: windowInfo.windowHeight,
      pixelRatio: windowInfo.pixelRatio,
      platform: deviceInfo.platform,
      model: deviceInfo.model,
      system: deviceInfo.system
    }

    this.deviceType = this.detectDeviceType()
    this.orientation = this.detectOrientation()
    this.setupResponsiveConfig()

    console.log('📱 设备信息:', {
      type: this.deviceType,
      orientation: this.orientation,
      screenWidth: this.systemInfo.screenWidth,
      screenHeight: this.systemInfo.screenHeight,
      pixelRatio: this.systemInfo.pixelRatio
    })
  }

  /**
   * 检测设备类型
   * @returns {string} 设备类型: 'phone' | 'tablet' | 'large-phone'
   */
  detectDeviceType() {
    const { screenWidth, screenHeight, model, platform } = this.systemInfo

    // 基于屏幕宽度判断
    if (screenWidth >= 768) {
      return 'tablet'
    } else if (screenWidth >= 414) {
      return 'large-phone'
    } else {
      return 'phone'
    }
  }

  /**
   * 检测屏幕方向
   * @returns {string} 屏幕方向: 'portrait' | 'landscape'
   */
  detectOrientation() {
    const { screenWidth, screenHeight } = this.systemInfo
    return screenWidth > screenHeight ? 'landscape' : 'portrait'
  }

  /**
   * 设置响应式配置
   */
  setupResponsiveConfig() {
    const configs = {
      phone: {
        type: 'phone',
        isTablet: false,
        columns: 1,
        sidebar: false,
        navigation: 'bottom-tabs',
        fontSize: 'small',
        spacing: 'tight',
        padding: 24,
        gap: 16
      },
      'large-phone': {
        type: 'large-phone',
        isTablet: false,
        columns: 1,
        sidebar: false,
        navigation: 'bottom-tabs',
        fontSize: 'medium',
        spacing: 'normal',
        padding: 32,
        gap: 20
      },
      tablet: {
        type: 'tablet',
        isTablet: true,
        columns: 2,
        sidebar: true,
        navigation: 'top-tabs',
        fontSize: 'large',
        spacing: 'loose',
        padding: 48,
        gap: 32
      }
    }

    this.deviceConfig = configs[this.deviceType]

    // 添加系统信息
    this.deviceConfig.systemInfo = {
      screenWidth: this.systemInfo.screenWidth,
      screenHeight: this.systemInfo.screenHeight,
      pixelRatio: this.systemInfo.pixelRatio,
      platform: this.systemInfo.platform,
      model: this.systemInfo.model,
      orientation: this.orientation
    }

    // 保存到本地存储
    wx.setStorageSync('deviceConfig', this.deviceConfig)
  }

  /**
   * 获取设备配置
   * @returns {Object} 设备配置对象
   */
  getConfig() {
    return this.deviceConfig
  }

  /**
   * 获取响应式值
   * @param {string} key - 配置键名
   * @param {*} defaultValue - 默认值
   * @returns {*} 响应式值
   */
  getResponsiveValue(key, defaultValue = null) {
    return this.deviceConfig[key] || defaultValue
  }

  /**
   * 计算响应式尺寸 (rpx单位)
   * @param {number} baseSize - 基础尺寸
   * @param {boolean} isTablet - 是否使用平板尺寸
   * @returns {string} rpx尺寸字符串
   */
  rpx(baseSize, isTablet = null) {
    const useTablet = isTablet !== null ? isTablet : this.deviceConfig.isTablet
    const multiplier = useTablet ? 1.2 : 1.0
    const size = baseSize * multiplier
    return `${Math.round(size)}rpx`
  }

  /**
   * 获取乐器组件尺寸配置
   * @param {string} instrumentType - 乐器类型
   * @returns {Object} 乐器尺寸配置
   */
  getInstrumentConfig(instrumentType) {
    const configs = {
      piano: {
        keyWidth: this.deviceConfig.isTablet ? 80 : 60,
        keyHeight: this.deviceConfig.isTablet ? 200 : 140,
        blackKeyWidth: this.deviceConfig.isTablet ? 56 : 40,
        blackKeyHeight: this.deviceConfig.isTablet ? 120 : 90,
        visibleKeys: this.deviceConfig.isTablet ? 14 : 10,
        showLabels: true,
        enableMultiTouch: false // MVP阶段暂不支持
      },
      guitar: {
        fretWidth: this.deviceConfig.isTablet ? 56 : 40,
        stringSpacing: this.deviceConfig.isTablet ? 32 : 24,
        nutWidth: this.deviceConfig.isTablet ? 560 : 400,
        fretCount: this.deviceConfig.isTablet ? 15 : 12,
        showFretNumbers: this.deviceConfig.isTablet,
        stringCount: 6
      },
      ukulele: {
        fretWidth: this.deviceConfig.isTablet ? 64 : 50,
        stringSpacing: this.deviceConfig.isTablet ? 28 : 20,
        nutWidth: this.deviceConfig.isTablet ? 400 : 320,
        fretCount: 12,
        showFretNumbers: false,
        stringCount: 4
      },
      drums: {
        padSize: this.deviceConfig.isTablet ? 160 : 120,
        padSpacing: this.deviceConfig.isTablet ? 24 : 16,
        layout: this.deviceConfig.isTablet ? '3x2' : '2x2',
        showPadLabels: true
      },
      harmonica: {
        holeWidth: this.deviceConfig.isTablet ? 80 : 60,
        holeHeight: this.deviceConfig.isTablet ? 140 : 100,
        holeCount: 10,
        orientation: 'horizontal'
      },
      guqin: {
        length: this.deviceConfig.isTablet ? 800 : 600,
        stringSpacing: this.deviceConfig.isTablet ? 40 : 30,
        huiSize: this.deviceConfig.isTablet ? 24 : 20,
        stringCount: 7,
        huiCount: 13
      }
    }

    return configs[instrumentType] || {}
  }

  /**
   * 获取页面配置
   * @param {string} pageType - 页面类型
   * @returns {Object} 页面配置
   */
  getPageConfig(pageType) {
    const configs = {
      home: {
        showSidebar: this.deviceConfig.isTablet,
        columns: this.deviceConfig.columns,
        layout: this.deviceConfig.isTablet ? 'sidebar' : 'full'
      },
      learning: {
        showSidebar: this.deviceConfig.isTablet,
        splitScreen: this.deviceConfig.isTablet,
        layout: this.deviceConfig.isTablet ? 'split' : 'single'
      },
      game: {
        fullScreen: true,
        controlsPosition: this.deviceConfig.isTablet ? 'side' : 'bottom',
        showStats: this.deviceConfig.isTablet
      },
      profile: {
        columns: this.deviceConfig.columns,
        showAdvanced: this.deviceConfig.isTablet
      }
    }

    return configs[pageType] || {}
  }

  /**
   * 检查是否支持特定功能
   * @param {string} feature - 功能名称
   * @returns {boolean} 是否支持
   */
  supports(feature) {
    const features = {
      'multi-touch': this.deviceConfig.isTablet,
      'split-screen': this.deviceConfig.isTablet,
      'sidebar': this.deviceConfig.isTablet,
      'landscape': this.orientation === 'landscape',
      'high-dpi': this.systemInfo.pixelRatio >= 2,
      'performance-mode': this.systemInfo.platform === 'ios'
    }

    return features[feature] || false
  }

  /**
   * 获取性能配置
   * @returns {Object} 性能配置
   */
  getPerformanceConfig() {
    const baseConfig = {
      animationQuality: this.deviceConfig.isTablet ? 'high' : 'medium',
      maxConcurrentAudio: 4,
      preloadStrategy: 'essential',
      imageQuality: this.deviceConfig.isTablet ? 'high' : 'medium'
    }

    // 根据设备性能调整
    if (this.systemInfo.platform === 'ios') {
      return {
        ...baseConfig,
        animationQuality: 'high',
        maxConcurrentAudio: 6,
        enableAdvancedAnimations: true
      }
    }

    return baseConfig
  }

  /**
   * 获取可访问性配置
   * @returns {Object} 可访问性配置
   */
  getAccessibilityConfig() {
    return {
      fontSize: this.deviceConfig.fontSize,
      highContrast: false,
      reduceMotion: false,
      screenReader: false,
      keyboardNavigation: this.deviceConfig.isTablet
    }
  }

  /**
   * 监听设备方向变化
   * @param {Function} callback - 回调函数
   */
  onOrientationChange(callback) {
    wx.onDeviceOrientationChange((res) => {
      this.orientation = res.deviceOrientation
      this.deviceConfig.systemInfo.orientation = this.orientation
      wx.setStorageSync('deviceConfig', this.deviceConfig)
      callback(res)
    })
  }

  /**
   * 监听窗口大小变化
   * @param {Function} callback - 回调函数
   */
  onWindowResize(callback) {
    wx.onWindowResize((res) => {
      this.systemInfo.windowWidth = res.size.windowWidth
      this.systemInfo.windowHeight = res.size.windowHeight
      callback(res)
    })
  }

  /**
   * 调试信息输出
   */
  debug() {
    console.group('📱 DeviceManager Debug Info')
    console.log('Device Type:', this.deviceType)
    console.log('Orientation:', this.orientation)
    console.log('Config:', this.deviceConfig)
    console.log('System Info:', this.systemInfo)
    console.log('Supports Multi-touch:', this.supports('multi-touch'))
    console.log('Supports Split-screen:', this.supports('split-screen'))
    console.groupEnd()
  }
}

// 创建全局单例
const deviceManager = new DeviceManager()

module.exports = deviceManager