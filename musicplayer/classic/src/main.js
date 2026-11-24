/**
 * main.js
 * 应用入口文件
 * 初始化所有模块并协调它们之间的通信
 */

// 核心层
import { AudioEngine } from './core/AudioEngine.js';
import { eventBus } from './core/EventBus.js';

// 数据层
import { PlaylistStore } from './data/PlaylistStore.js';
import { SettingsStore } from './data/SettingsStore.js';

// 服务层
import { MetadataService } from './services/MetadataService.js';
import { LyricsService } from './services/LyricsService.js';

// UI层
import { PlayerUI } from './ui/PlayerUI.js';
import { PlaylistUI } from './ui/PlaylistUI.js';
import { LyricsUI } from './ui/LyricsUI.js';
import { EQUI } from './ui/EQUI.js';
import { AnimationController } from './ui/AnimationController.js';

// 工具
import { showToast } from './utils/domUtils.js';

/**
 * 主应用类
 */
class MusicPlayerApp {
    constructor() {
        this.initialized = false;

        // 核心模块
        this.audioEngine = null;

        // 数据层
        this.playlistStore = null;
        this.settingsStore = null;

        // 服务层
        this.metadataService = null;
        this.lyricsService = null;

        // UI层
        this.playerUI = null;
        this.playlistUI = null;
        this.lyricsUI = null;
        this.equi = null;
        this.animationController = null;
    }

    /**
     * 初始化应用
     */
    async init() {
        if (this.initialized) return;

        console.log('🎵 初始化经典唱片机...');

        try {
            // 1. 初始化数据层
            this.playlistStore = new PlaylistStore();
            this.settingsStore = new SettingsStore();
            console.log('✅ 数据层初始化完成');

            // 2. 初始化核心层
            this.audioEngine = new AudioEngine();
            await this.audioEngine.init();
            console.log('✅ 音频引擎初始化完成');

            // 3. 初始化服务层
            this.metadataService = new MetadataService();
            this.lyricsService = new LyricsService();
            console.log('✅ 服务层初始化完成');

            // 4. 初始化UI层
            this.playerUI = new PlayerUI(
                this.audioEngine,
                this.playlistStore,
                this.settingsStore
            );

            this.playlistUI = new PlaylistUI(
                this.playlistStore,
                this.metadataService
            );

            this.lyricsUI = new LyricsUI(this.lyricsService);
            this.lyricsUI.setAudioEngine(this.audioEngine);

            this.equi = new EQUI(
                this.audioEngine,
                this.settingsStore
            );

            // 5. 初始化动画控制器
            this.animationController = new AnimationController(
                this.audioEngine,
                eventBus
            );
            this.animationController.init();

            console.log('✅ UI层初始化完成');

            // 5. 绑定全局事件
            this._bindGlobalEvents();

            this.initialized = true;
            console.log('🎉 应用初始化成功！');

            showToast('欢迎使用经典唱片机 🎵', 'success');
        } catch (error) {
            console.error('❌ 应用初始化失败:', error);
            showToast('初始化失败，请刷新重试', 'error');
        }
    }

    /**
     * 绑定全局事件
     * @private
     */
    _bindGlobalEvents() {
        // 播放第一首歌曲
        eventBus.on('player:playFirst', () => {
            if (this.playlistStore.getLength() > 0) {
                this.playlistStore.setCurrentIndex(0);
                const track = this.playlistStore.getCurrentTrack();
                this.playerUI.loadAndPlay(track);
            }
        });

        // 加载并播放指定歌曲
        eventBus.on('player:loadTrack', ({ track }) => {
            this.playerUI.loadAndPlay(track);
        });

        // 播放上一曲
        eventBus.on('player:prev', () => {
            const prevIndex = this.playlistStore.getPrevIndex();
            if (prevIndex >= 0) {
                this.playlistStore.setCurrentIndex(prevIndex);
                const track = this.playlistStore.getCurrentTrack();
                this.playerUI.loadAndPlay(track);
            }
        });

        // 播放下一曲
        eventBus.on('player:next', () => {
            const mode = this.settingsStore.getPlayMode();
            const nextIndex = this.playlistStore.getNextIndex(mode);
            if (nextIndex >= 0) {
                this.playlistStore.setCurrentIndex(nextIndex);
                const track = this.playlistStore.getCurrentTrack();
                this.playerUI.loadAndPlay(track);
            }
        });

        // 歌曲播放结束
        eventBus.on('player:ended', () => {
            const mode = this.settingsStore.getPlayMode();

            if (mode === 'loop') {
                // 单曲循环：重新播放当前歌曲
                const track = this.playlistStore.getCurrentTrack();
                this.playerUI.loadAndPlay(track);
            } else {
                // 顺序/随机：播放下一曲
                eventBus.emit('player:next');
            }
        });

        // 错误处理
        eventBus.on('player:error', ({ error }) => {
            console.error('播放错误:', error);
            showToast('播放出错，跳过此曲', 'error');
            eventBus.emit('player:next');
        });

        // 页面卸载时保存状态
        window.addEventListener('beforeunload', () => {
            this.playlistStore.save();
            this.settingsStore.save();
        });
    }

    /**
     * 销毁应用
     */
    destroy() {
        this.audioEngine?.destroy();
        this.equi?.destroy();
        this.animationController?.destroy();
        eventBus.clear();
        console.log('🗑️ 应用已销毁');
    }
}

// 创建并初始化应用
const app = new MusicPlayerApp();

// 等待DOM加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        app.init();
    });
} else {
    app.init();
}

// 导出到全局（方便调试）
window.musicPlayerApp = app;
window.eventBus = eventBus;

export default app;
