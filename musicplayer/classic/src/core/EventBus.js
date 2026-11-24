/**
 * EventBus.js
 * 简单的发布-订阅模式实现，用于模块间解耦通信
 */

export class EventBus {
    constructor() {
        this.events = {};
    }

    /**
     * 订阅事件
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     * @returns {Function} 取消订阅函数
     */
    on(event, callback) {
        if (!this.events[event]) {
            this.events[event] = [];
        }

        this.events[event].push(callback);

        // 返回取消订阅函数
        return () => this.off(event, callback);
    }

    /**
     * 取消订阅事件
     * @param {string} event - 事件名称
     * @param {Function} callback - 要移除的回调函数
     */
    off(event, callback) {
        if (!this.events[event]) return;

        this.events[event] = this.events[event].filter(cb => cb !== callback);
    }

    /**
     * 触发事件
     * @param {string} event - 事件名称
     * @param {*} data - 传递给回调的数据
     */
    emit(event, data) {
        if (!this.events[event]) return;

        this.events[event].forEach(callback => {
            try {
                callback(data);
            } catch (error) {
                console.error(`Error in event "${event}" handler:`, error);
            }
        });
    }

    /**
     * 订阅一次性事件（触发后自动取消订阅）
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     */
    once(event, callback) {
        const onceWrapper = (data) => {
            callback(data);
            this.off(event, onceWrapper);
        };

        this.on(event, onceWrapper);
    }

    /**
     * 清除所有事件监听器
     */
    clear() {
        this.events = {};
    }

    /**
     * 清除特定事件的所有监听器
     * @param {string} event - 事件名称
     */
    clearEvent(event) {
        delete this.events[event];
    }
}

// 创建全局单例
export const eventBus = new EventBus();
