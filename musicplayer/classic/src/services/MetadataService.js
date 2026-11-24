/**
 * MetadataService.js
 * 音频元数据提取服务（ID3标签解析）
 * 封装 jsmediatags 库
 */

export class MetadataService {
    constructor() {
        this.cache = new Map(); // 内存缓存
        this.cacheKeyPrefix = 'metadata_';
    }

    /**
     * 从文件提取元数据
     * @param {File} file - 音频文件对象
     * @returns {Promise<Object>} - 元数据对象
     */
    async extractFromFile(file) {
        // 检查缓存
        const cached = this._getCached(file);
        if (cached) {
            console.log('📦 从缓存读取元数据:', file.name);
            return cached;
        }

        if (!window.jsmediatags?.read) return this._parseFallback(file);

        return new Promise((resolve) => {
            // 使用 jsmediatags 读取
            window.jsmediatags.read(file, {
                onSuccess: (tag) => {
                    const metadata = this._parseTag(tag, file);
                    this._setCache(file, metadata);
                    resolve(metadata);
                },
                onError: (error) => {
                    console.warn('⚠️ 读取元数据失败:', error);
                    // 降级：使用文件名
                    const fallback = this._parseFallback(file);
                    resolve(fallback);
                }
            });
        });
    }

    /**
     * 解析 ID3 标签
     * @private
     */
    _parseTag(tag, file) {
        const tags = tag.tags || {};

        // 提取封面
        let coverUrl = null;
        if (tags.picture && /^image\/(jpeg|png|gif|webp)$/i.test(tags.picture.format)) {
            const { data, format } = tags.picture;
            const base64 = this._arrayBufferToBase64(data);
            coverUrl = `data:${format};base64,${base64}`;
        }

        // 提取歌词（USLT标签）
        let embeddedLyrics = null;
        if (tags.USLT && tags.USLT.lyrics) {
            embeddedLyrics = tags.USLT.lyrics;
        } else if (tags.lyrics) {
            embeddedLyrics = tags.lyrics;
        }

        return {
            title: tags.title || this._parseFilename(file.name).title,
            artist: tags.artist || '未知艺术家',
            album: tags.album || '',
            year: tags.year || '',
            genre: tags.genre || '',
            track: tags.track || '',
            cover: coverUrl,
            lyrics: embeddedLyrics,
            duration: 0, // 需要音频元素加载后才能获取
            filename: file.name,
            filesize: file.size,
            format: file.type
        };
    }

    /**
     * 降级方案：从文件名解析
     * @private
     */
    _parseFallback(file) {
        const parsed = this._parseFilename(file.name);
        return {
            title: parsed.title,
            artist: parsed.artist || '未知艺术家',
            album: '',
            year: '',
            genre: '',
            track: '',
            cover: null,
            lyrics: null,
            duration: 0,
            filename: file.name,
            filesize: file.size,
            format: file.type
        };
    }

    /**
     * 从文件名解析标题和艺术家
     * 支持格式: "艺术家 - 歌曲名.mp3" 或 "歌曲名.mp3"
     * @private
     */
    _parseFilename(filename) {
        const nameWithoutExt = filename.replace(/\.[^.]+$/, '');

        // 尝试分割 "艺术家 - 歌曲名"
        if (nameWithoutExt.includes(' - ')) {
            const [artist, title] = nameWithoutExt.split(' - ');
            return { title: title.trim(), artist: artist.trim() };
        }

        return { title: nameWithoutExt, artist: null };
    }

    /**
     * ArrayBuffer 转 Base64
     * @private
     */
    _arrayBufferToBase64(buffer) {
        let binary = '';
        const bytes = new Uint8Array(buffer);
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return window.btoa(binary);
    }

    /**
     * 生成缓存键
     * @private
     */
    _getCacheKey(file) {
        return `${file.name}_${file.size}_${file.lastModified}`;
    }

    /**
     * 从缓存读取
     * @private
     */
    _getCached(file) {
        const key = this._getCacheKey(file);

        // 内存缓存
        if (this.cache.has(key)) {
            return this.cache.get(key);
        }

        // LocalStorage 缓存
        try {
            const stored = localStorage.getItem(this.cacheKeyPrefix + key);
            if (stored) {
                const metadata = JSON.parse(stored);
                this.cache.set(key, metadata); // 回填内存缓存
                return metadata;
            }
        } catch (e) {
            console.warn('缓存读取失败:', e);
        }

        return null;
    }

    /**
     * 写入缓存
     * @private
     */
    _setCache(file, metadata) {
        const key = this._getCacheKey(file);

        // 内存缓存
        this.cache.set(key, metadata);

        // LocalStorage 缓存（不包含封面，太大）
        try {
            const toStore = { ...metadata, cover: null };
            localStorage.setItem(this.cacheKeyPrefix + key, JSON.stringify(toStore));
        } catch (e) {
            console.warn('缓存写入失败（可能超出限制）:', e);
        }
    }

    /**
     * 清理旧缓存（超过30天）
     */
    clearOldCache() {
        const now = Date.now();
        const maxAge = 30 * 24 * 60 * 60 * 1000; // 30天

        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(this.cacheKeyPrefix)) {
                    const data = JSON.parse(localStorage.getItem(key));
                    if (data.timestamp && (now - data.timestamp > maxAge)) {
                        localStorage.removeItem(key);
                    }
                }
            }
        } catch (e) {
            console.warn('清理缓存失败:', e);
        }
    }

    /**
     * 批量提取元数据
     * @param {Array<File>} files
     * @returns {Promise<Array<Object>>}
     */
    async extractBatch(files) {
        return Promise.all(files.map(file => this.extractFromFile(file)));
    }
}
