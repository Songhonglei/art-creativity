/**
 * EQUI.js
 * EQ均衡器UI控制器 - 使用旋钮交互（与原版一致）
 * 负责EQ控制、预设切换、旋钮拖拽交互
 */

import { eventBus } from '../core/EventBus.js';
import { $, $$, showToast } from '../utils/domUtils.js';

export class EQUI {
    constructor(audioEngine, settingsStore) {
        this.audioEngine = audioEngine;
        this.settingsStore = settingsStore;

        // DOM 元素
        this.panel = $('#eqPanel');
        this.toggleBtn = $('#eqToggle');
        this.closeBtn = $('#closeEQ');

        // EQ 预设
        this.presets = {
            'flat': [0, 0, 0, 0, 0],
            'bass': [8, 5, 0, -2, -3],
            'vocal': [-2, -2, 4, 3, 0],
            'treble': [-3, -2, 0, 5, 8],
            'rock': [6, 3, -2, 2, 4],
            'pop': [3, 2, 0, 2, 4],
            'classical': [0, 0, 0, 0, 2],
            'jazz': [4, 2, -1, 1, 3]
        };

        this.init();
    }

    init() {
        this._bindEvents();
        this._setupKnobs();
        this._loadSettings();
    }

    /**
     * 绑定事件
     * @private
     */
    _bindEvents() {
        // 打开/关闭面板
        this.toggleBtn?.addEventListener('click', () => {
            this._togglePanel();
        });

        this.closeBtn?.addEventListener('click', () => {
            this._closePanel();
        });

        // 预设按钮
        $$('.preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const preset = btn.dataset.preset;
                this._applyPreset(preset);
            });
        });
    }

    /**
     * 设置旋钮交互（完整复制原版逻辑）
     * @private
     */
    _setupKnobs() {
        const knobs = document.querySelectorAll('.eq-knob');

        knobs.forEach((knob, index) => {
            let isDragging = false;
            let startAngle = 0;
            let currentRotation = 0; // -135 to 135 degrees
            const minAngle = -135;
            const maxAngle = 135;
            const minValue = -12;
            const maxValue = 12;

            const knobBody = knob.querySelector('.knob-body');
            const knobValue = knob.querySelector('.knob-value');
            const indicator = knob.querySelector('.knob-indicator');

            // 角度转dB值
            const angleToValue = (angle) => {
                const normalized = (angle - minAngle) / (maxAngle - minAngle);
                return minValue + normalized * (maxValue - minValue);
            };

            // dB值转角度
            const valueToAngle = (value) => {
                const normalized = (value - minValue) / (maxValue - minValue);
                return minAngle + normalized * (maxAngle - minAngle);
            };

            // 更新旋钮
            const updateKnob = (angle) => {
                currentRotation = Math.max(minAngle, Math.min(maxAngle, angle));
                knobBody.style.transform = `rotate(${currentRotation}deg)`;

                const value = angleToValue(currentRotation);
                const roundedValue = Math.round(value * 2) / 2; // Round to 0.5
                knobValue.textContent = roundedValue >= 0 ? `+${roundedValue}dB` : `${roundedValue}dB`;

                // Update EQ filter via AudioEngine
                this.audioEngine.setEQGain(index, roundedValue);

                // Store value in dataset
                knob.dataset.value = roundedValue;

                // Save to settings
                this.settingsStore.setEQBand(index, roundedValue);

                // Reset preset buttons (custom setting)
                $$('.preset-btn').forEach(b => b.classList.remove('active'));
            };

            // 从事件获取角度
            const getAngleFromEvent = (e) => {
                const rect = knobBody.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;

                const clientX = e.clientX || (e.touches && e.touches[0].clientX);
                const clientY = e.clientY || (e.touches && e.touches[0].clientY);

                const deltaX = clientX - centerX;
                const deltaY = clientY - centerY;

                // Calculate angle in degrees (-180 to 180)
                let angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);
                // Convert to our coordinate system (0 degrees = top)
                angle = angle + 90;

                return angle;
            };

            // 开始拖拽
            const onStart = (e) => {
                isDragging = true;
                startAngle = getAngleFromEvent(e);
                knob.style.cursor = 'grabbing';
                e.preventDefault();
            };

            // 拖拽中
            const onMove = (e) => {
                if (!isDragging) return;

                const angle = getAngleFromEvent(e);
                let delta = angle - startAngle;

                // Handle wrap-around
                if (delta > 180) delta -= 360;
                if (delta < -180) delta += 360;

                const newRotation = currentRotation + delta;
                updateKnob(newRotation);

                startAngle = angle;
                e.preventDefault();
            };

            // 结束拖拽
            const onEnd = () => {
                isDragging = false;
                knob.style.cursor = 'pointer';
            };

            // Mouse events
            knob.addEventListener('mousedown', onStart);
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onEnd);

            // Touch events for mobile
            knob.addEventListener('touchstart', onStart, { passive: false });
            document.addEventListener('touchmove', onMove, { passive: false });
            document.addEventListener('touchend', onEnd);

            // Initialize at 0
            updateKnob(0);

            // Store updateKnob function for preset application
            knob._updateKnob = updateKnob;
            knob._valueToAngle = valueToAngle;
        });
    }

    /**
     * 加载设置
     * @private
     */
    _loadSettings() {
        const preset = this.settingsStore.getEQPreset();
        const values = this.settingsStore.getEQValues();

        // 应用EQ值
        const knobs = document.querySelectorAll('.eq-knob');
        values.forEach((value, index) => {
            this.audioEngine.setEQGain(index, value);

            // Update knob UI
            if (knobs[index] && knobs[index]._updateKnob && knobs[index]._valueToAngle) {
                const angle = knobs[index]._valueToAngle(value);
                knobs[index]._updateKnob(angle);
            }
        });

        // 高亮预设按钮
        this._highlightPreset(preset);
    }

    /**
     * 应用EQ预设
     * @private
     */
    _applyPreset(presetName) {
        const values = this.presets[presetName];
        if (!values) return;

        // 应用到旋钮
        const knobs = document.querySelectorAll('.eq-knob');
        values.forEach((value, index) => {
            // Update AudioEngine
            this.audioEngine.setEQGain(index, value);

            // Update knob UI
            if (knobs[index] && knobs[index]._updateKnob && knobs[index]._valueToAngle) {
                const angle = knobs[index]._valueToAngle(value);
                knobs[index]._updateKnob(angle);
            }
        });

        // 保存设置
        this.settingsStore.setEQPreset(presetName);
        this.settingsStore.setEQValues(values);

        // 高亮按钮
        this._highlightPreset(presetName);

        showToast(`已应用 ${presetName} 预设`, 'success');
    }

    /**
     * 高亮预设按钮
     * @private
     */
    _highlightPreset(presetName) {
        $$('.preset-btn').forEach(btn => {
            if (btn.dataset.preset === presetName) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    /**
     * 切换面板
     * @private
     */
    _togglePanel() {
        this.panel?.classList.toggle('open');
    }

    /**
     * 关闭面板
     * @private
     */
    _closePanel() {
        this.panel?.classList.remove('open');
    }

    /**
     * 销毁
     */
    destroy() {
        // Cleanup if needed
    }
}
