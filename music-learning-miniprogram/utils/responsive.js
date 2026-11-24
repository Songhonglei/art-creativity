/**
 * 响应式工具
 * 提供页面适配、组件适配、布局适配功能
 */

const deviceManager = require('./device.js')

class ResponsiveManager {
  constructor() {
    this.deviceConfig = deviceManager.getConfig()
    this.breakpoints = {
      mobile: 750,
      tablet: 768,
      desktop: 1024
    }
  }

  /**
   * 获取设备类型类名
   * @returns {string} 设备类型类名
   */
  getDeviceClass() {
    return this.deviceConfig.type || 'phone'
  }

  /**
   * 判断是否为平板设备
   * @returns {boolean} 是否为平板
   */
  isTablet() {
    return this.deviceConfig.isTablet || false
  }

  /**
   * 获取响应式数值
   * @param {number} mobileValue - 手机端数值
   * @param {number} tabletValue - 平板端数值
   * @returns {number} 响应式数值
   */
  getResponsiveValue(mobileValue, tabletValue) {
    return this.isTablet() ? tabletValue : mobileValue
  }

  /**
   * 获取响应式字符串 (rpx单位)
   * @param {number} mobileValue - 手机端数值
   * @param {number} tabletValue - 平板端数值
   * @returns {string} rpx字符串
   */
  getResponsiveRpx(mobileValue, tabletValue) {
    const value = this.getResponsiveValue(mobileValue, tabletValue)
    return `${value}rpx`
  }

  /**
   * 获取网格列数
   * @param {number} defaultColumns - 默认列数
   * @returns {number} 响应式列数
   */
  getGridColumns(defaultColumns = 1) {
    return this.isTablet() ? Math.min(defaultColumns * 2, 3) : defaultColumns
  }

  /**
   * 获取页面配置
   * @param {string} pageType - 页面类型
   * @returns {Object} 页面配置
   */
  getPageConfig(pageType) {
    return deviceManager.getPageConfig(pageType)
  }

  /**
   * 获取组件配置
   * @param {string} componentType - 组件类型
   * @param {Object} defaultConfig - 默认配置
   * @returns {Object} 响应式配置
   */
  getComponentConfig(componentType, defaultConfig = {}) {
    const tabletConfigs = {
      card: {
        padding: 32,
        margin: 20,
        borderRadius: 16,
        shadow: true
      },
      button: {
        padding: 20,
        fontSize: 32,
        borderRadius: 16
      },
      input: {
        padding: 24,
        fontSize: 28,
        height: 80
      },
      modal: {
        width: 600,
        maxWidth: '80%',
        padding: 40
      }
    }

    if (this.isTablet() && tabletConfigs[componentType]) {
      return {
        ...defaultConfig,
        ...tabletConfigs[componentType]
      }
    }

    return defaultConfig
  }

  /**
   * 适配页面数据
   * @param {Object} pageData - 页面数据
   * @returns {Object} 适配后的页面数据
   */
  adaptPageData(pageData) {
    return {
      ...pageData,
      deviceClass: this.getDeviceClass(),
      isTablet: this.isTablet(),
      columns: this.getGridColumns(pageData.columns || 1),
      responsiveData: {
        showSidebar: this.isTablet(),
        largeText: this.isTablet(),
        horizontalLayout: this.isTablet(),
        enhancedInteractions: false // MVP阶段暂不开启
      }
    }
  }

  /**
   * 获取布局配置
   * @param {string} layoutType - 布局类型
   * @returns {Object} 布局配置
   */
  getLayoutConfig(layoutType = 'default') {
    const configs = {
      default: {
        type: this.isTablet() ? 'sidebar' : 'single',
        columns: this.isTablet() ? 2 : 1,
        sidebarWidth: this.isTablet() ? 240 : 0
      },
      learning: {
        type: this.isTablet() ? 'split' : 'single',
        showProgress: this.isTablet(),
        navigationStyle: this.isTablet() ? 'tabs' : 'bottom'
      },
      game: {
        fullScreen: true,
        controlsPosition: this.isTablet() ? 'side' : 'bottom',
        showStats: this.isTablet()
      },
      profile: {
        columns: this.isTablet() ? 2 : 1,
        showAdvanced: this.isTablet(),
        layout: this.isTablet() ? 'grid' : 'list'
      }
    }

    return configs[layoutType] || configs.default
  }

  /**
   * 获取字体大小配置
   * @param {string} sizeType - 字体大小类型
   * @returns {Object} 字体配置
   */
  getFontSizeConfig(sizeType = 'normal') {
    const configs = {
      small: {
        mobile: 24,
        tablet: 28
      },
      normal: {
        mobile: 28,
        tablet: 32
      },
      large: {
        mobile: 32,
        tablet: 36
      },
      xl: {
        mobile: 36,
        tablet: 42
      },
      xxl: {
        mobile: 42,
        tablet: 48
      }
    }

    const config = configs[sizeType] || configs.normal
    return {
      value: this.isTablet() ? config.tablet : config.mobile,
      rpx: `${this.isTablet() ? config.tablet : config.mobile}rpx`
    }
  }

  /**
   * 获取间距配置
   * @param {string} spacingType - 间距类型
   * @returns {Object} 间距配置
   */
  getSpacingConfig(spacingType = 'normal') {
    const configs = {
      none: { mobile: 0, tablet: 0 },
      small: { mobile: 8, tablet: 12 },
      normal: { mobile: 16, tablet: 24 },
      large: { mobile: 24, tablet: 32 },
      xl: { mobile: 32, tablet: 48 }
    }

    const config = configs[spacingType] || configs.normal
    return {
      value: this.isTablet() ? config.tablet : config.mobile,
      rpx: `${this.isTablet() ? config.tablet : config.mobile}rpx`
    }
  }

  /**
   * 适配组件尺寸
   * @param {Object} baseSize - 基础尺寸
   * @param {number} multiplier - 倍数
   * @returns {Object} 适配后尺寸
   */
  adaptSize(baseSize, multiplier = 1) {
    const baseValue = this.isTablet() ? baseSize.tablet || baseSize.mobile : baseSize.mobile
    const adaptedValue = Math.round(baseValue * multiplier)

    return {
      value: adaptedValue,
      rpx: `${adaptedValue}rpx`,
      px: `${adaptedValue / 2}px`
    }
  }

  /**
   * 获取触摸目标尺寸
   * @param {string} targetType - 目标类型
   * @returns {Object} 触摸目标尺寸
   */
  getTouchTargetSize(targetType = 'button') {
    const configs = {
      button: {
        mobile: { width: 80, height: 80 },
        tablet: { width: 100, height: 100 }
      },
      icon: {
        mobile: { width: 60, height: 60 },
        tablet: { width: 80, height: 80 }
      },
      small: {
        mobile: { width: 48, height: 48 },
        tablet: { width: 60, height: 60 }
      }
    }

    const config = configs[targetType] || configs.button
    const deviceConfig = this.isTablet() ? config.tablet : config.mobile

    return {
      width: `${deviceConfig.width}rpx`,
      height: `${deviceConfig.height}rpx`,
      minWidth: `${deviceConfig.width}rpx`,
      minHeight: `${deviceConfig.height}rpx`
    }
  }

  /**
   * 适配动画配置
   * @param {string} animationType - 动画类型
   * @returns {Object} 动画配置
   */
  getAnimationConfig(animationType = 'default') {
    const configs = {
      default: {
        duration: this.isTablet() ? 300 : 200,
        easing: 'ease'
      },
      fast: {
        duration: this.isTablet() ? 150 : 100,
        easing: 'ease'
      },
      slow: {
        duration: this.isTablet() ? 500 : 400,
        easing: 'ease-in-out'
      },
      bounce: {
        duration: this.isTablet() ? 400 : 300,
        easing: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)'
      }
    }

    return configs[animationType] || configs.default
  }

  /**
   * 获取安全区域配置
   * @returns {Object} 安全区域配置
   */
  getSafeAreaConfig() {
    return {
      top: 'constant(safe-area-inset-top)',
      bottom: 'constant(safe-area-inset-bottom)',
      topEnv: 'env(safe-area-inset-top)',
      bottomEnv: 'env(safe-area-inset-bottom)'
    }
  }

  /**
   * 刷新设备配置
   */
  refresh() {
    this.deviceConfig = deviceManager.getConfig()
  }

  /**
   * 调试响应式信息
   */
  debug() {
    console.group('📱 ResponsiveManager Debug Info')
    console.log('Device Config:', this.deviceConfig)
    console.log('Device Class:', this.getDeviceClass())
    console.log('Is Tablet:', this.isTablet())
    console.log('Layout Config:', this.getLayoutConfig())
    console.log('Font Size Config:', this.getFontSizeConfig())
    console.log('Spacing Config:', this.getSpacingConfig())
    console.groupEnd()
  }
}

// 创建全局单例
const responsiveManager = new ResponsiveManager()

module.exports = responsiveManager