/**
 * PlayerUI.js
 * 播放器UI控制器
 * 负责播放控制面板、进度条、音量控制等UI更新
 */

import { eventBus } from '../core/EventBus.js';
import { formatTime } from '../utils/formatters.js';
import { $, toggleClass, showToast } from '../utils/domUtils.js';

export class PlayerUI {
    constructor(audioEngine, playlistStore, settingsStore) {
        this.audioEngine = audioEngine;
        this.playlistStore = playlistStore;
        this.settingsStore = settingsStore;

        // DOM 元素
        this.playBtn = $('#playBtn');
        this.prevBtn = $('#prevBtn');
        this.nextBtn = $('#nextBtn');
        this.modeBtn = $('#modeBtn');
        this.volumeSlider = $('#volumeSlider');
        this.progressBar = $('.progress-bar');
        this.progress = $('.progress');
        this.timeDisplay = $('#timeDisplay');
        this.trackInfo = $('#trackInfo');

        // 状态
        this.isDraggingProgress = false;

        this.init();
    }

    init() {
        this._bindEvents();
        this._loadSettings();
    }

    /**
     * 绑定DOM事件
     * @private
     */
    _bindEvents() {
        // 播放/暂停
        this.playBtn?.addEventListener('click', () => {
            this._togglePlay();
        });

        // 上一曲/下一曲
        this.prevBtn?.addEventListener('click', () => {
            eventBus.emit('player:prev');
        });

        this.nextBtn?.addEventListener('click', () => {
            eventBus.emit('player:next');
        });

        // 播放模式切换
        this.modeBtn?.addEventListener('click', () => {
            const newMode = this.settingsStore.togglePlayMode();
            this._updateModeUI(newMode);

            // 显示Toast提示
            const tooltips = {
                'sequence': '顺序播放',
                'loop': '单曲循环',
                'shuffle': '随机播放'
            };
            showToast(`模式: ${tooltips[newMode]}`);
        });

        // 音量控制
        this.volumeSlider?.addEventListener('input', (e) => {
            const volume = parseFloat(e.target.value);
            this.audioEngine.setVolume(volume);
            this.settingsStore.setVolume(volume);
        });

        // 进度条拖拽
        this.progressBar?.addEventListener('mousedown', (e) => {
            this.isDraggingProgress = true;
            this._seekToPosition(e);
        });

        document.addEventListener('mousemove', (e) => {
            if (this.isDraggingProgress) {
                this._seekToPosition(e);
            }
        });

        document.addEventListener('mouseup', () => {
            this.isDraggingProgress = false;
        });

        // 键盘快捷键
        this._bindKeyboardShortcuts();

        // EventBus 事件监听
        this._bindBusEvents();
    }

    /**
     * 绑定EventBus事件
     * @private
     */
    _bindBusEvents() {
        // 音频引擎时间更新
        this.audioEngine.on('timeUpdate', ({ currentTime, duration }) => {
            this._updateProgress(currentTime, duration);
        });

        // 播放结束
        this.audioEngine.on('ended', () => {
            eventBus.emit('player:ended');
        });

        // 播放列表变化
        eventBus.on('playlist:indexChanged', ({ index }) => {
            const track = this.playlistStore.getCurrentTrack();
            if (track) {
                this._updateTrackInfo(track);
            }
        });

        // 播放/暂停命令
        eventBus.on('player:play', () => {
            this._play();
        });

        eventBus.on('player:pause', () => {
            this._pause();
        });

        eventBus.on('player:stop', () => {
            this._stop();
        });
    }

    /**
     * 键盘快捷键
     * @private
     */
    _bindKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // 如果在输入框中，不响应快捷键
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    this._togglePlay();
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    eventBus.emit('player:prev');
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    eventBus.emit('player:next');
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this._adjustVolume(0.05);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this._adjustVolume(-0.05);
                    break;
            }
        });
    }

    /**
     * 加载设置
     * @private
     */
    _loadSettings() {
        // 恢复音量
        const volume = this.settingsStore.getVolume();
        this.audioEngine.setVolume(volume);
        if (this.volumeSlider) {
            this.volumeSlider.value = volume;
        }

        // 恢复播放模式
        const mode = this.settingsStore.getPlayMode();
        this._updateModeUI(mode);
    }

    /**
     * 切换播放/暂停
     * @private
     */
    async _togglePlay() {
        if (this.audioEngine.isPlaying()) {
            await this._pause();
        } else {
            await this._play();
        }
    }

    /**
     * 播放
     * @private
     */
    async _play() {
        try {
            await this.audioEngine.play();
            this._updatePlayButtonUI(true);
            eventBus.emit('player:playing');
        } catch (error) {
            console.error('播放失败:', error);
        }
    }

    /**
     * 暂停
     * @private
     */
    async _pause() {
        this.audioEngine.pause();
        this._updatePlayButtonUI(false);
        eventBus.emit('player:paused');
    }

    /**
     * 停止
     * @private
     */
    _stop() {
        this.audioEngine.stop();
        this._updatePlayButtonUI(false);
        this._updateProgress(0, 0);
    }

    /**
     * 更新播放按钮UI
     * @private
     */
    _updatePlayButtonUI(isPlaying) {
        const playIcon = $('#playIcon');
        const pauseIcon = $('#pauseIcon');

        if (playIcon && pauseIcon) {
            playIcon.style.display = isPlaying ? 'none' : 'block';
            pauseIcon.style.display = isPlaying ? 'block' : 'none';
        }
    }

    /**
     * 更新播放模式UI
     * @private
     */
    _updateModeUI(mode) {
        if (!this.modeBtn) return;

        // 更新工具提示
        const tooltips = {
            'sequence': '顺序播放',
            'loop': '单曲循环',
            'shuffle': '随机播放'
        };
        this.modeBtn.title = `播放模式: ${tooltips[mode]}`;

        // 更新样式（与原版一致）
        this.modeBtn.style.opacity = mode === 'sequence' ? '0.5' : '1';

        if (mode === 'shuffle') {
            this.modeBtn.style.color = '#ffc107'; // 金色
        } else if (mode === 'loop') {
            this.modeBtn.style.color = '#ff4d4d'; // 红色
        } else {
            this.modeBtn.style.color = '#fff'; // 白色
        }
    }

    /**
     * 更新进度条
     * @private
     */
    _updateProgress(currentTime, duration) {
        if (this.isDraggingProgress) return;

        const percentage = duration > 0 ? (currentTime / duration) * 100 : 0;

        if (this.progress) {
            this.progress.style.width = `${percentage}%`;
        }

        if (this.timeDisplay) {
            const current = formatTime(currentTime);
            const total = formatTime(duration);
            this.timeDisplay.textContent = `${current} / ${total}`;
        }
    }

    /**
     * 拖拽进度条跳转
     * @private
     */
    _seekToPosition(e) {
        if (!this.progressBar) return;

        const rect = this.progressBar.getBoundingClientRect();
        const percentage = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const duration = this.audioEngine.getDuration();
        const seekTime = duration * percentage;

        this.audioEngine.seek(seekTime);
    }

    /**
     * 调整音量
     * @private
     */
    _adjustVolume(delta) {
        const currentVolume = this.audioEngine.getVolume();
        const newVolume = Math.max(0, Math.min(1, currentVolume + delta));

        this.audioEngine.setVolume(newVolume);
        this.settingsStore.setVolume(newVolume);

        if (this.volumeSlider) {
            this.volumeSlider.value = newVolume;
        }
    }

    /**
     * 更新歌曲信息显示
     * @private
     */
    _updateTrackInfo(track) {
        if (!this.trackInfo) return;

        const title = track.title || '未知标题';
        const artist = track.artist || '未知艺术家';

        this.trackInfo.textContent = `${artist} - ${title}`;
    }

    /**
     * 加载并播放歌曲
     * @param {Object} track
     */
    async loadAndPlay(track) {
        try {
            await this.audioEngine.load(track.url);
            this._updateTrackInfo(track);
            await this._play();
        } catch (error) {
            console.error('加载歌曲失败:', error);
            eventBus.emit('player:error', { error });
        }
    }
}
