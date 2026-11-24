/**
 * LyricsService.js
 * 歌词服务：在线搜索、缓存、解析LRC格式
 * 集成 Lrclib API
 */

export class LyricsService {
    constructor() {
        this.apiBase = 'https://lrclib.net/api';
        this.cacheKeyPrefix = 'lyrics_';
    }

    /**
     * 搜索在线歌词
     * @param {Object} params - { title, artist, album }
     * @returns {Promise<Object|null>}
     */
    async searchOnline(params) {
        const { title, artist, album = '' } = params;

        if (!title || !artist) {
            throw new Error('歌曲名和艺术家不能为空');
        }

        // 检查缓存
        const cached = this._getCached(title, artist);
        if (cached) {
            console.log('📦 从缓存读取歌词:', title);
            return cached;
        }

        try {
            // 尝试精确匹配
            const result = await this._searchExact(title, artist, album);

            if (result) {
                this._setCache(title, artist, result);
                return result;
            }

            // 降级：模糊搜索
            console.log('⚠️ 精确匹配失败，尝试模糊搜索...');
            const fuzzyResult = await this._searchFuzzy(title, artist);

            if (fuzzyResult) {
                this._setCache(title, artist, fuzzyResult);
                return fuzzyResult;
            }

            return null;
        } catch (error) {
            console.error('❌ 歌词搜索失败:', error);
            return null;
        }
    }

    /**
     * 精确匹配搜索
     * @private
     */
    async _searchExact(title, artist, album) {
        const params = new URLSearchParams({
            track_name: title,
            artist_name: artist,
            ...(album && { album_name: album })
        });

        const url = `${this.apiBase}/get?${params}`;

        try {
            const response = await fetch(url);

            if (!response.ok) {
                return null;
            }

            const data = await response.json();
            return this._parseResponse(data);
        } catch (error) {
            console.warn('精确搜索失败:', error);
            return null;
        }
    }

    /**
     * 模糊搜索
     * @private
     */
    async _searchFuzzy(title, artist) {
        const query = `${artist} ${title}`;
        const url = `${this.apiBase}/search?q=${encodeURIComponent(query)}`;

        try {
            const response = await fetch(url);

            if (!response.ok) {
                return null;
            }

            const results = await response.json();

            if (!results || results.length === 0) {
                return null;
            }

            // 返回第一个结果
            return this._parseResponse(results[0]);
        } catch (error) {
            console.warn('模糊搜索失败:', error);
            return null;
        }
    }

    /**
     * 解析API响应
     * @private
     */
    _parseResponse(data) {
        if (!data) return null;

        return {
            plainLyrics: data.plainLyrics || '',
            syncedLyrics: data.syncedLyrics || '',
            instrumental: data.instrumental || false,
            title: data.trackName || '',
            artist: data.artistName || '',
            album: data.albumName || ''
        };
    }

    /**
     * 解析LRC格式歌词
     * @param {string} lrcText - LRC格式文本
     * @returns {Array<Object>} - [{time: 12.5, text: '歌词'}, ...]
     */
    parseLRC(lrcText) {
        if (!lrcText) return [];

        const lines = lrcText.split('\n');
        const lyrics = [];
        const timeRegex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/g;

        for (const line of lines) {
            const matches = [...line.matchAll(timeRegex)];

            if (matches.length === 0) continue;

            // 提取歌词文本（去除所有时间标签）
            const text = line.replace(timeRegex, '').trim();

            if (!text) continue;

            // 处理多个时间标签（同一句歌词对应多个时间点）
            for (const match of matches) {
                const minutes = parseInt(match[1], 10);
                const seconds = parseInt(match[2], 10);
                const milliseconds = parseInt(match[3].padEnd(3, '0'), 10);

                const time = minutes * 60 + seconds + milliseconds / 1000;

                lyrics.push({ time, text });
            }
        }

        // 按时间排序
        return lyrics.sort((a, b) => a.time - b.time);
    }

    /**
     * 将普通文本转换为LRC格式（添加空时间标签）
     * @param {string} plainText
     * @returns {string}
    */
    plainToLRC(plainText) {
        if (!plainText) return '';

        const lines = plainText.split('\n').filter(line => line.trim());
        return lines.map((line, index) => {
            const time = index * 5; // 假设每行间隔5秒
            const minutes = Math.floor(time / 60);
            const seconds = time % 60;
            return `[${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.00]${line}`;
        }).join('\n');
    }

    /**
     * 缓存键生成
     * @private
     */
    _getCacheKey(title, artist) {
        return `${this.cacheKeyPrefix}${artist}_${title}`.toLowerCase().replace(/\s+/g, '_');
    }

    /**
     * 从缓存读取
     * @private
     */
    _getCached(title, artist) {
        try {
            const key = this._getCacheKey(title, artist);
            const cached = localStorage.getItem(key);

            if (cached) {
                const data = JSON.parse(cached);

                // 检查是否过期（7天）
                const maxAge = 7 * 24 * 60 * 60 * 1000;
                if (Date.now() - data.timestamp < maxAge) {
                    return data.lyrics;
                }

                // 过期则删除
                localStorage.removeItem(key);
            }
        } catch (error) {
            console.warn('缓存读取失败:', error);
        }

        return null;
    }

    /**
     * 写入缓存
     * @private
     */
    _setCache(title, artist, lyrics) {
        try {
            const key = this._getCacheKey(title, artist);
            const data = {
                lyrics,
                timestamp: Date.now()
            };
            localStorage.setItem(key, JSON.stringify(data));
        } catch (error) {
            console.warn('缓存写入失败:', error);
        }
    }

    /**
     * 下载歌词为LRC文件
     * @param {string} lrcText
     * @param {string} filename
     */
    downloadLRC(lrcText, filename = 'lyrics.lrc') {
        const blob = new Blob([lrcText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();

        URL.revokeObjectURL(url);
    }

    /**
     * 清理所有歌词缓存
     */
    clearCache() {
        try {
            const keys = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(this.cacheKeyPrefix)) {
                    keys.push(key);
                }
            }
            keys.forEach(key => localStorage.removeItem(key));
            console.log(`🗑️ 清理了 ${keys.length} 条歌词缓存`);
        } catch (error) {
            console.warn('清理缓存失败:', error);
        }
    }
}
