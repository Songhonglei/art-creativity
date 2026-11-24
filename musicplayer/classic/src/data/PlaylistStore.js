/**
 * PlaylistStore.js
 * 播放列表数据管理，使用 IndexedDB 持久化
 */

import { eventBus } from '../core/EventBus.js';
import { db, STORES } from '../utils/indexedDB.js';

export class PlaylistStore {
    constructor() {
        this.playlist = [];
        this.currentIndex = -1;
        this.storageKey = 'playlist_data';

        // 从 IndexedDB 加载数据
        this.load();
    }

    /**
     * 添加歌曲到播放列表
     * @param {Object} track - { url, title, artist, album, duration, cover, file }
     */
    addTrack(track) {
        this.playlist.push({
            id: this._generateId(),
            url: track.url,
            title: track.title || '未知标题',
            artist: track.artist || '未知艺术家',
            album: track.album || '',
            duration: track.duration || 0,
            cover: track.cover || null,
            file: track.file || null // File 对象（本地文件）
        });

        this.save();
        eventBus.emit('playlist:changed', { playlist: this.playlist });
        eventBus.emit('playlist:trackAdded', { track: this.playlist[this.playlist.length - 1] });
    }

    /**
     * 批量添加歌曲
     * @param {Array} tracks
     */
    addTracks(tracks) {
        tracks.forEach(track => {
            this.playlist.push({
                id: this._generateId(),
                url: track.url,
                title: track.title || '未知标题',
                artist: track.artist || '未知艺术家',
                album: track.album || '',
                duration: track.duration || 0,
                cover: track.cover || null,
                file: track.file || null
            });
        });

        this.save();
        eventBus.emit('playlist:changed', { playlist: this.playlist });
    }

    /**
     * 移除歌曲
     * @param {number} index - 歌曲索引
     */
    removeTrack(index) {
        if (index < 0 || index >= this.playlist.length) return;

        const removed = this.playlist.splice(index, 1)[0];

        // 如果移除的是当前播放的歌曲
        if (index === this.currentIndex) {
            this.currentIndex = -1;
            eventBus.emit('player:stop');
        } else if (index < this.currentIndex) {
            this.currentIndex--;
        }

        this.save();
        eventBus.emit('playlist:changed', { playlist: this.playlist });
        eventBus.emit('playlist:trackRemoved', { track: removed, index });
    }

    /**
     * 清空播放列表
     */
    clear() {
        this.playlist = [];
        this.currentIndex = -1;
        this.save();
        eventBus.emit('playlist:changed', { playlist: this.playlist });
        eventBus.emit('playlist:cleared');
    }

    /**
     * 移动歌曲位置（用于拖拽排序）
     * @param {number} fromIndex
     * @param {number} toIndex
     */
    moveTrack(fromIndex, toIndex) {
        if (fromIndex === toIndex) return;
        if (fromIndex < 0 || fromIndex >= this.playlist.length) return;
        if (toIndex < 0 || toIndex >= this.playlist.length) return;

        const [track] = this.playlist.splice(fromIndex, 1);
        this.playlist.splice(toIndex, 0, track);

        // 更新 currentIndex
        if (fromIndex === this.currentIndex) {
            this.currentIndex = toIndex;
        } else if (fromIndex < this.currentIndex && toIndex >= this.currentIndex) {
            this.currentIndex--;
        } else if (fromIndex > this.currentIndex && toIndex <= this.currentIndex) {
            this.currentIndex++;
        }

        this.save();
        eventBus.emit('playlist:changed', { playlist: this.playlist });
    }

    /**
     * 设置当前播放索引
     * @param {number} index
     */
    setCurrentIndex(index) {
        if (index < -1 || index >= this.playlist.length) return;

        this.currentIndex = index;
        eventBus.emit('playlist:indexChanged', { index: this.currentIndex });
    }

    /**
     * 获取当前播放的歌曲
     * @returns {Object|null}
     */
    getCurrentTrack() {
        return this.playlist[this.currentIndex] || null;
    }

    /**
     * 获取下一首歌曲的索引
     * @param {string} mode - 播放模式: 'sequence', 'loop', 'shuffle'
     * @returns {number}
     */
    getNextIndex(mode = 'sequence') {
        if (this.playlist.length === 0) return -1;

        switch (mode) {
            case 'loop':
                // 单曲循环
                return this.currentIndex;

            case 'shuffle':
                // 随机播放
                return Math.floor(Math.random() * this.playlist.length);

            case 'sequence':
            default:
                // 顺序播放
                return (this.currentIndex + 1) % this.playlist.length;
        }
    }

    /**
     * 获取上一首歌曲的索引
     * @returns {number}
     */
    getPrevIndex() {
        if (this.playlist.length === 0) return -1;

        return this.currentIndex <= 0
            ? this.playlist.length - 1
            : this.currentIndex - 1;
    }

    /**
     * 获取播放列表
     * @returns {Array}
     */
    getTracks() {
        return [...this.playlist];
    }

    /**
     * 获取播放列表长度
     * @returns {number}
     */
    getLength() {
        return this.playlist.length;
    }

    /**
     * 保存到 IndexedDB
     */
    async save() {
        try {
            const serializable = this.playlist.map(track => ({
                id: track.id,
                url: track.url.startsWith('blob:') ? null : track.url,
                title: track.title,
                artist: track.artist,
                album: track.album,
                duration: track.duration,
                cover: track.cover,
                isLocal: track.url.startsWith('blob:')
            }));

            await db.set(STORES.PLAYLIST, this.storageKey, {
                playlist: serializable,
                currentIndex: this.currentIndex,
                version: '3.0',
                timestamp: Date.now()
            });
        } catch (error) {
            console.error('Failed to save to IndexedDB:', error);
        }
    }

    /**
     * 从 IndexedDB 加载
     */
    async load() {
        try {
            const data = await db.get(STORES.PLAYLIST, this.storageKey);
            if (!data) return;

            this.playlist = (data.playlist || [])
                .filter(track => !track.isLocal && track.url)
                .map(track => ({
                    ...track,
                    file: null
                }));

            this.currentIndex = -1;

            eventBus.emit('playlist:loaded', { playlist: this.playlist });
        } catch (error) {
            console.error('Failed to load from IndexedDB:', error);
            this.playlist = [];
        }
    }

    /**
     * 生成唯一 ID
     * @private
     */
    _generateId() {
        return `track_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
}
