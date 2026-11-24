/**
 * domUtils.js
 * DOM 操作辅助函数
 */

/**
 * 查询单个元素
 * @param {string} selector
 * @param {Element} parent
 * @returns {Element|null}
 */
export function $(selector, parent = document) {
    return parent.querySelector(selector);
}

/**
 * 查询多个元素
 * @param {string} selector
 * @param {Element} parent
 * @returns {NodeList}
 */
export function $$(selector, parent = document) {
    return parent.querySelectorAll(selector);
}

/**
 * 创建元素
 * @param {string} tag
 * @param {Object} attrs
 * @param {string|Element} content
 * @returns {Element}
 */
export function createElement(tag, attrs = {}, content = null) {
    const el = document.createElement(tag);

    Object.entries(attrs).forEach(([key, value]) => {
        if (key === 'class') {
            el.className = value;
        } else if (key === 'dataset') {
            Object.entries(value).forEach(([dataKey, dataValue]) => {
                el.dataset[dataKey] = dataValue;
            });
        } else if (key.startsWith('on')) {
            el.addEventListener(key.substring(2).toLowerCase(), value);
        } else {
            el.setAttribute(key, value);
        }
    });

    if (content !== null) {
        if (typeof content === 'string') {
            el.textContent = content;
        } else if (content instanceof Element) {
            el.appendChild(content);
        }
    }

    return el;
}

/**
 * 切换类名
 * @param {Element} el
 * @param {string} className
 * @param {boolean} force
 */
export function toggleClass(el, className, force) {
    if (force !== undefined) {
        el.classList.toggle(className, force);
    } else {
        el.classList.toggle(className);
    }
}

/**
 * 显示/隐藏元素
 * @param {Element} el
 * @param {boolean} show
 */
export function toggleDisplay(el, show) {
    if (show) {
        el.style.display = '';
    } else {
        el.style.display = 'none';
    }
}

/**
 * Toast 消息提示
 * @param {string} message
 * @param {string} type - 'info', 'success', 'error', 'warning'
 * @param {number} duration - 毫秒
 */
export function showToast(message, type = 'info', duration = 3000) {
    const container = document.querySelector('.toast-container') || createToastContainer();

    const toast = createElement('div', {
        class: `toast ${type}`
    });

    // 图标
    const iconSvg = getToastIcon(type);
    const iconSpan = createElement('span', { class: 'toast-icon' });
    iconSpan.innerHTML = iconSvg;

    const messageSpan = createElement('span', {}, message);

    toast.appendChild(iconSpan);
    toast.appendChild(messageSpan);

    container.appendChild(toast);

    // 触发动画
    setTimeout(() => toast.classList.add('show'), 10);

    // 自动移除
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

/**
 * 创建 Toast 容器
 * @private
 */
function createToastContainer() {
    const container = createElement('div', { class: 'toast-container' });
    document.body.appendChild(container);
    return container;
}

/**
 * 获取 Toast 图标 SVG
 * @private
 */
function getToastIcon(type) {
    const icons = {
        info: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
        success: '<svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
        error: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>',
        warning: '<svg viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>'
    };
    return icons[type] || icons.info;
}
