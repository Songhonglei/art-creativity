/**
 * 通用工具函数
 */

/**
 * 格式化时间
 * @param {number} seconds - 秒数
 * @returns {string} 格式化时间字符串
 */
function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
}

/**
 * 格式化日期
 * @param {Date|string} date - 日期
 * @param {string} format - 格式 ('YYYY-MM-DD', 'MM-DD', 'YYYY年MM月DD日')
 * @returns {string} 格式化日期字符串
 */
function formatDate(date, format = 'YYYY-MM-DD') {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hour = String(d.getHours()).padStart(2, '0')
  const minute = String(d.getMinutes()).padStart(2, '0')
  const second = String(d.getSeconds()).padStart(2, '0')

  switch (format) {
    case 'YYYY-MM-DD':
      return `${year}-${month}-${day}`
    case 'MM-DD':
      return `${month}-${day}`
    case 'YYYY年MM月DD日':
      return `${year}年${month}月${day}日`
    case 'YYYY-MM-DD HH:mm':
      return `${year}-${month}-${day} ${hour}:${minute}`
    case 'MM-DD HH:mm':
      return `${month}-${day} ${hour}:${minute}`
    default:
      return d.toLocaleDateString()
  }
}

/**
 * 防抖函数
 * @param {Function} func - 要防抖的函数
 * @param {number} delay - 延迟时间 (毫秒)
 * @returns {Function} 防抖后的函数
 */
function debounce(func, delay = 300) {
  let timer = null
  return function(...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      func.apply(this, args)
    }, delay)
  }
}

/**
 * 节流函数
 * @param {Function} func - 要节流的函数
 * @param {number} delay - 延迟时间 (毫秒)
 * @returns {Function} 节流后的函数
 */
function throttle(func, delay = 300) {
  let lastCall = 0
  return function(...args) {
    const now = Date.now()
    if (now - lastCall >= delay) {
      func.apply(this, args)
      lastCall = now
    }
  }
}

/**
 * 深拷贝
 * @param {*} obj - 要拷贝的对象
 * @returns {*} 拷贝后的对象
 */
function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj
  if (obj instanceof Date) return new Date(obj.getTime())
  if (obj instanceof Array) return obj.map(item => deepClone(item))
  if (typeof obj === 'object') {
    const cloned = {}
    Object.keys(obj).forEach(key => {
      cloned[key] = deepClone(obj[key])
    })
    return cloned
  }
  return obj
}

/**
 * 生成随机ID
 * @param {number} length - ID长度
 * @returns {string} 随机ID
 */
function generateId(length = 8) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * 随机打乱数组
 * @param {Array} array - 要打乱的数组
 * @returns {Array} 打乱后的数组
 */
function shuffleArray(array) {
  const newArray = [...array]
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[newArray[i], newArray[j]] = [newArray[j], newArray[i]]
  }
  return newArray
}

/**
 * 获取数组中的随机元素
 * @param {Array} array - 数组
 * @param {number} count - 元素数量
 * @returns {*} 随机元素
 */
function getRandomElement(array, count = 1) {
  if (count === 1) {
    return array[Math.floor(Math.random() * array.length)]
  }
  return shuffleArray(array).slice(0, count)
}

/**
 * 检查是否为空值
 * @param {*} value - 要检查的值
 * @returns {boolean} 是否为空
 */
function isEmpty(value) {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === 'object') return Object.keys(value).length === 0
  return false
}

/**
 * 数字格式化
 * @param {number} num - 数字
 * @param {string} format - 格式 ('currency', 'percentage', 'decimal')
 * @param {number} decimals - 小数位数
 * @returns {string} 格式化后的字符串
 */
function formatNumber(num, format = 'decimal', decimals = 0) {
  const rounded = decimals > 0 ? num.toFixed(decimals) : Math.round(num)

  switch (format) {
    case 'currency':
      return `¥${Number(rounded).toLocaleString()}`
    case 'percentage':
      return `${Number(rounded).toLocaleString()}%`
    case 'decimal':
    default:
      return Number(rounded).toLocaleString()
  }
}

/**
 * 文件大小格式化
 * @param {number} bytes - 字节数
 * @returns {string} 格式化后的文件大小
 */
function formatFileSize(bytes) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

/**
 * 计算两点之间的距离
 * @param {number} x1 - 点1的x坐标
 * @param {number} y1 - 点1的y坐标
 * @param {number} x2 - 点2的x坐标
 * @param {number} y2 - 点2的y坐标
 * @returns {number} 距离
 */
function calculateDistance(x1, y1, x2, y2) {
  return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2))
}

/**
 * 检查点是否在矩形内
 * @param {number} x - 点的x坐标
 * @param {number} y - 点的y坐标
 * @param {number} rectX - 矩形左上角x坐标
 * @param {number} rectY - 矩形左上角y坐标
 * @param {number} rectWidth - 矩形宽度
 * @param {number} rectHeight - 矩形高度
 * @returns {boolean} 是否在矩形内
 */
function isPointInRect(x, y, rectX, rectY, rectWidth, rectHeight) {
  return x >= rectX && x <= rectX + rectWidth && y >= rectY && y <= rectY + rectHeight
}

/**
 * 获取URL参数
 * @param {string} url - URL字符串
 * @returns {Object} 参数对象
 */
function getUrlParams(url = '') {
  const params = {}
  const searchParams = new URLSearchParams(url.split('?')[1] || '')
  for (const [key, value] of searchParams) {
    params[key] = value
  }
  return params
}

/**
 * 验证邮箱格式
 * @param {string} email - 邮箱地址
 * @returns {boolean} 是否有效
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * 验证手机号格式
 * @param {string} phone - 手机号
 * @returns {boolean} 是否有效
 */
function isValidPhone(phone) {
  const phoneRegex = /^1[3-9]\d{9}$/
  return phoneRegex.test(phone)
}

/**
 * 获取星座
 * @param {string} birthday - 生日 (YYYY-MM-DD)
 * @returns {string} 星座名称
 */
function getZodiacSign(birthday) {
  const date = new Date(birthday)
  const month = date.getMonth() + 1
  const day = date.getDate()

  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return '白羊座'
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return '金牛座'
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return '双子座'
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return '巨蟹座'
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return '狮子座'
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return '处女座'
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return '天秤座'
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return '天蝎座'
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return '射手座'
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return '摩羯座'
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return '水瓶座'
  if ((month === 2 && day >= 19) || (month === 3 && day <= 20)) return '双鱼座'
  return '未知'
}

/**
 * 获取农历信息
 * @param {Date} date - 日期
 * @returns {Object} 农历信息
 */
function getLunarDate(date) {
  // 这里简化处理，实际项目中应该使用专业的农历库
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    weekDay: date.getDay(),
    isWeekend: date.getDay() === 0 || date.getDay() === 6
  }
}

/**
 * 延迟执行
 * @param {number} ms - 延迟时间 (毫秒)
 * @returns {Promise} Promise对象
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 重试函数
 * @param {Function} fn - 要重试的函数
 * @param {number} times - 重试次数
 * @param {number} delayMs - 重试间隔 (毫秒)
 * @returns {Promise} Promise对象
 */
async function retry(fn, times = 3, delayMs = 1000) {
  let lastError

  for (let i = 0; i < times; i++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      if (i < times - 1) {
        await delay(delayMs)
      }
    }
  }

  throw lastError
}

/**
 * 颜色工具
 */
const colorUtils = {
  /**
   * HEX转RGB
   * @param {string} hex - HEX颜色值
   * @returns {Object} RGB对象
   */
  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null
  },

  /**
   * RGB转HEX
   * @param {number} r - 红色值 (0-255)
   * @param {number} g - 绿色值 (0-255)
   * @param {number} b - 蓝色值 (0-255)
   * @returns {string} HEX颜色值
   */
  rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => {
      const hex = x.toString(16)
      return hex.length === 1 ? '0' + hex : hex
    }).join('')
  },

  /**
   * 获取对比色
   * @param {string} hex - HEX颜色值
   * @returns {string} 对比色 (黑色或白色)
   */
  getContrastColor(hex) {
    const rgb = this.hexToRgb(hex)
    if (!rgb) return '#000000'

    const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255
    return luminance > 0.5 ? '#000000' : '#FFFFFF'
  }
}

/**
 * 数组工具
 */
const arrayUtils = {
  /**
   * 数组去重
   * @param {Array} array - 数组
   * @param {string} key - 对象数组去重的键名
   * @returns {Array} 去重后的数组
   */
  unique(array, key = null) {
    if (key) {
      const seen = new Set()
      return array.filter(item => {
        const value = item[key]
        if (seen.has(value)) {
          return false
        }
        seen.add(value)
        return true
      })
    }
    return [...new Set(array)]
  },

  /**
   * 数组分组
   * @param {Array} array - 数组
   * @param {string|Function} key - 分组键名或函数
   * @returns {Object} 分组后的对象
   */
  groupBy(array, key) {
    return array.reduce((groups, item) => {
      const groupKey = typeof key === 'function' ? key(item) : item[key]
      if (!groups[groupKey]) {
        groups[groupKey] = []
      }
      groups[groupKey].push(item)
      return groups
    }, {})
  }
}

module.exports = {
  formatTime,
  formatDate,
  debounce,
  throttle,
  deepClone,
  generateId,
  shuffleArray,
  getRandomElement,
  isEmpty,
  formatNumber,
  formatFileSize,
  calculateDistance,
  isPointInRect,
  getUrlParams,
  isValidEmail,
  isValidPhone,
  getZodiacSign,
  getLunarDate,
  delay,
  retry,
  colorUtils,
  arrayUtils
}