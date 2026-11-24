/**
 * IndexedDBHelper.js
 * IndexedDB 封装工具
 * 提供简单的key-value存储接口
 */

const DB_NAME = 'MusicPlayerDB';
const DB_VERSION = 1;
const STORES = {
    PLAYLIST: 'playlist',
    SETTINGS: 'settings',
    METADATA: 'metadata',
    LYRICS: 'lyrics'
};

class IndexedDBHelper {
    constructor() {
        this.db = null;
        this.initPromise = null;
    }

    /**
     * 初始化数据库
     */
    async init() {
        if (this.initPromise) return this.initPromise;

        this.initPromise = new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => {
                console.error('IndexedDB打开失败:', request.error);
                reject(request.error);
            };

            request.onsuccess = () => {
                this.db = request.result;
                console.log('✅ IndexedDB initialized');
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // 创建各个object store
                if (!db.objectStoreNames.contains(STORES.PLAYLIST)) {
                    db.createObjectStore(STORES.PLAYLIST);
                }
                if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
                    db.createObjectStore(STORES.SETTINGS);
                }
                if (!db.objectStoreNames.contains(STORES.METADATA)) {
                    const metadataStore = db.createObjectStore(STORES.METADATA);
                    metadataStore.createIndex('timestamp', 'timestamp', { unique: false });
                }
                if (!db.objectStoreNames.contains(STORES.LYRICS)) {
                    const lyricsStore = db.createObjectStore(STORES.LYRICS);
                    lyricsStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                console.log('✅ IndexedDB stores created');
            };
        });

        return this.initPromise;
    }

    /**
     * 保存数据
     * @param {string} storeName - store名称
     * @param {string} key - 键名
     * @param {*} value - 值
     */
    async set(storeName, key, value) {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.put(value, key);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    /**
     * 获取数据
     * @param {string} storeName - store名称
     * @param {string} key - 键名
     * @returns {Promise<*>}
     */
    async get(storeName, key) {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.get(key);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    /**
     * 删除数据
     * @param {string} storeName - store名称
     * @param {string} key - 键名
     */
    async delete(storeName, key) {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.delete(key);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    /**
     * 清空store
     * @param {string} storeName - store名称
     */
    async clear(storeName) {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.clear();

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    /**
     * 获取所有键
     * @param {string} storeName - store名称
     */
    async getAllKeys(storeName) {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.getAllKeys();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    /**
     * 获取所有数据
     * @param {string} storeName - store名称
     */
    async getAll(storeName) {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
}

// 导出单例
export const db = new IndexedDBHelper();
export { STORES };
