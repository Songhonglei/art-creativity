/**
 * AudioEngine.js
 * 封装 Web Audio API，负责音频播放、音量控制、均衡器和频谱分析
 */

export class AudioEngine {
    constructor() {
        // 初始化 AudioContext
        this.context = null;
        this.audioElement = null;
        this.source = null;
        this.gainNode = null;
        this.analyser = null;

        // EQ 均衡器节点
        this.eqBands = [];
        this.eqFrequencies = [60, 230, 910, 3600, 14000];

        // 状态
        this.isInitialized = false;
        this.currentUrl = null;

        // 事件回调
        this.callbacks = {
            onTimeUpdate: null,
            onEnded: null,
            onError: null,
            onLoadedMetadata: null
        };
    }

    /**
     * 初始化音频系统（单例模式）
     */
    async init() {
        if (this.isInitialized) return;

        try {
            // 创建 AudioContext
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.context = new AudioContextClass();

            // 创建音频元素
            this.audioElement = new Audio();
            this.audioElement.crossOrigin = 'anonymous';

            // 创建音频节点图
            this.source = this.context.createMediaElementSource(this.audioElement);
            this.gainNode = this.context.createGain();
            this.analyser = this.context.createAnalyser();
            this.analyser.fftSize = 256;

            // 创建 EQ 均衡器
            this._createEQ();

            // 连接音频节点: source -> EQ chain -> gain -> analyser -> destination
            let currentNode = this.source;

            for (const band of this.eqBands) {
                currentNode.connect(band);
                currentNode = band;
            }

            currentNode.connect(this.gainNode);
            this.gainNode.connect(this.analyser);
            this.analyser.connect(this.context.destination);

            // 绑定事件监听
            this._bindEvents();

            this.isInitialized = true;
            console.log('✅ AudioEngine initialized');
        } catch (error) {
            console.error('❌ Failed to initialize AudioEngine:', error);
            throw error;
        }
    }

    /**
     * 创建 5 段参数均衡器
     * @private
     */
    _createEQ() {
        this.eqBands = this.eqFrequencies.map(freq => {
            const filter = this.context.createBiquadFilter();
            filter.type = 'peaking';
            filter.frequency.value = freq;
            filter.Q.value = 1.0;
            filter.gain.value = 0; // 默认不调整
            return filter;
        });
    }

    /**
     * 绑定音频元素事件
     * @private
     */
    _bindEvents() {
        this.audioElement.addEventListener('timeupdate', () => {
            if (this.callbacks.onTimeUpdate) {
                this.callbacks.onTimeUpdate({
                    currentTime: this.audioElement.currentTime,
                    duration: this.audioElement.duration || 0
                });
            }
        });

        this.audioElement.addEventListener('ended', () => {
            if (this.callbacks.onEnded) {
                this.callbacks.onEnded();
            }
        });

        this.audioElement.addEventListener('error', (e) => {
            if (this.callbacks.onError) {
                this.callbacks.onError(e);
            }
        });

        this.audioElement.addEventListener('loadedmetadata', () => {
            if (this.callbacks.onLoadedMetadata) {
                this.callbacks.onLoadedMetadata({
                    duration: this.audioElement.duration
                });
            }
        });
    }

    /**
     * 加载音频文件
     * @param {string} url - 音频文件 URL 或 Blob URL
     */
    async load(url) {
        if (!this.isInitialized) {
            await this.init();
        }

        this.currentUrl = url;
        this.audioElement.src = url;
        await this.audioElement.load();
    }

    /**
     * 播放音频
     */
    async play() {
        if (!this.isInitialized) {
            await this.init();
        }

        // 恢复 AudioContext（某些浏览器需要用户交互后才能播放）
        if (this.context.state === 'suspended') {
            await this.context.resume();
        }

        await this.audioElement.play();
    }

    /**
     * 暂停音频
     */
    pause() {
        this.audioElement.pause();
    }

    /**
     * 停止音频
     */
    stop() {
        this.audioElement.pause();
        this.audioElement.currentTime = 0;
    }

    /**
     * 设置音量
     * @param {number} value - 音量值 (0.0 - 1.0)
     */
    setVolume(value) {
        if (this.gainNode) {
            this.gainNode.gain.value = Math.max(0, Math.min(1, value));
        }
    }

    /**
     * 获取当前音量
     * @returns {number}
     */
    getVolume() {
        return this.gainNode ? this.gainNode.gain.value : 1;
    }

    /**
     * 跳转到指定时间
     * @param {number} time - 目标时间（秒）
     */
    seek(time) {
        if (this.audioElement && !isNaN(this.audioElement.duration)) {
            this.audioElement.currentTime = Math.max(0, Math.min(time, this.audioElement.duration));
        }
    }

    /**
     * 获取当前播放时间
     * @returns {number}
     */
    getCurrentTime() {
        return this.audioElement ? this.audioElement.currentTime : 0;
    }

    /**
     * 获取音频总时长
     * @returns {number}
     */
    getDuration() {
        return this.audioElement && !isNaN(this.audioElement.duration) ? this.audioElement.duration : 0;
    }

    /**
     * 判断是否正在播放
     * @returns {boolean}
     */
    isPlaying() {
        return this.audioElement && !this.audioElement.paused;
    }

    /**
     * 设置 EQ 某个频段的增益
     * @param {number} bandIndex - 频段索引 (0-4)
     * @param {number} gain - 增益值 (dB, -12 到 +12)
     */
    setEQGain(bandIndex, gain) {
        if (this.eqBands[bandIndex]) {
            this.eqBands[bandIndex].gain.value = gain;
        }
    }

    /**
     * 获取 EQ 某个频段的增益
     * @param {number} bandIndex
     * @returns {number}
     */
    getEQGain(bandIndex) {
        return this.eqBands[bandIndex] ? this.eqBands[bandIndex].gain.value : 0;
    }

    /**
     * 应用 EQ 预设
     * @param {Array<number>} preset - 5 个频段的增益值数组
     */
    applyEQPreset(preset) {
        preset.forEach((gain, index) => {
            this.setEQGain(index, gain);
        });
    }

    /**
     * 重置 EQ（所有频段增益归零）
     */
    resetEQ() {
        this.eqBands.forEach(band => {
            band.gain.value = 0;
        });
    }

    /**
     * 获取频谱数据（用于可视化）
     * @returns {Uint8Array}
     */
    getSpectrumData() {
        if (!this.analyser) return new Uint8Array(0);

        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        this.analyser.getByteFrequencyData(dataArray);
        return dataArray;
    }

    /**
     * 注册事件回调
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     */
    on(event, callback) {
        if (this.callbacks.hasOwnProperty(`on${event.charAt(0).toUpperCase() + event.slice(1)}`)) {
            this.callbacks[`on${event.charAt(0).toUpperCase() + event.slice(1)}`] = callback;
        }
    }

    /**
     * 销毁音频引擎
     */
    destroy() {
        if (this.audioElement) {
            this.audioElement.pause();
            this.audioElement.src = '';
        }

        if (this.context) {
            this.context.close();
        }

        this.isInitialized = false;
        console.log('🗑️ AudioEngine destroyed');
    }
}
