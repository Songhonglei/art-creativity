/**
 * SettingsStore.js
 * 用户设置数据管理，使用 IndexedDB 持久化
 */

import { eventBus } from '../core/EventBus.js';
import { db, STORES } from '../utils/indexedDB.js';

export class SettingsStore {
    constructor() {
        this.storageKey = 'user_settings';

        // 默认设置
        this.settings = {
            volume: 0.7,
            playMode: 'sequence', // sequence, loop, shuffle
            eqPreset: 'Flat',
            eqValues: [0, 0, 0, 0, 0], // 5个频段
            lastPlayedIndex: -1
        };

        this.load();
    }

    /**
     * 设置音量
     * @param {number} volume - 0.0 到 1.0
     */
    setVolume(volume) {
        this.settings.volume = Math.max(0, Math.min(1, volume));
        this.save();
        eventBus.emit('settings:volumeChanged', { volume: this.settings.volume });
    }

    /**
     * 获取音量
     * @returns {number}
     */
    getVolume() {
        return this.settings.volume;
    }

    /**
     * 设置播放模式
     * @param {string} mode - 'sequence', 'loop', 'shuffle'
     */
    setPlayMode(mode) {
        if (['sequence', 'loop', 'shuffle'].includes(mode)) {
            this.settings.playMode = mode;
            this.save();
            eventBus.emit('settings:playModeChanged', { mode: this.settings.playMode });
        }
    }

    /**
     * 获取播放模式
     * @returns {string}
     */
    getPlayMode() {
        return this.settings.playMode;
    }

    /**
     * 切换播放模式
     * @returns {string} 新的播放模式
     */
    togglePlayMode() {
        const modes = ['sequence', 'loop', 'shuffle'];
        const currentIndex = modes.indexOf(this.settings.playMode);
        const nextMode = modes[(currentIndex + 1) % modes.length];
        this.setPlayMode(nextMode);
        return nextMode;
    }

    /**
     * 设置 EQ 预设名称
     * @param {string} preset
     */
    setEQPreset(preset) {
        this.settings.eqPreset = preset;
        this.save();
    }

    /**
     * 获取 EQ 预设名称
     * @returns {string}
     */
    getEQPreset() {
        return this.settings.eqPreset;
    }

    /**
     * 设置 EQ 值
     * @param {Array<number>} values - 5个频段的增益值
     */
    setEQValues(values) {
        if (values.length === 5) {
            this.settings.eqValues = [...values];
            this.save();
            eventBus.emit('settings:eqChanged', { values: this.settings.eqValues });
        }
    }

    /**
     * 获取 EQ 值
     * @returns {Array<number>}
     */
    getEQValues() {
        return [...this.settings.eqValues];
    }

    /**
     * 设置单个 EQ 频段的值
     * @param {number} bandIndex - 频段索引 (0-4)
     * @param {number} value - 增益值
     */
    setEQBand(bandIndex, value) {
        if (bandIndex >= 0 && bandIndex < 5) {
            this.settings.eqValues[bandIndex] = value;
            this.save();
        }
    }

    /**
     * 保存最后播放的歌曲索引
     * @param {number} index
     */
    setLastPlayedIndex(index) {
        this.settings.lastPlayedIndex = index;
        this.save();
    }

    /**
     * 获取最后播放的歌曲索引
     * @returns {number}
     */
    getLastPlayedIndex() {
        return this.settings.lastPlayedIndex;
    }

    /**
     * 保存到 IndexedDB
     */
    async save() {
        try {
            await db.set(STORES.SETTINGS, this.storageKey, {
                ...this.settings,
                timestamp: Date.now()
            });
        } catch (error) {
            console.error('Failed to save settings to IndexedDB:', error);
        }
    }

    /**
     * 从 IndexedDB 加载
     */
    async load() {
        try {
            const data = await db.get(STORES.SETTINGS, this.storageKey);
            if (data) {
                this.settings = { ...this.settings, ...data };
                delete this.settings.timestamp; // 移除timestamp字段
                eventBus.emit('settings:loaded', { settings: this.settings });
            }
        } catch (error) {
            console.error('Failed to load settings from IndexedDB:', error);
        }
    }

    /**
     * 重置为默认设置
     */
    reset() {
        this.settings = {
            volume: 0.7,
            playMode: 'sequence',
            eqPreset: 'Flat',
            eqValues: [0, 0, 0, 0, 0],
            lastPlayedIndex: -1
        };
        this.save();
        eventBus.emit('settings:reset');
    }
}
