/**
 * AnimationController.js
 * Canvas动画控制器 - 管理唱片纹路、标签图案、水波和唱臂动画
 * 从原版 musicplayer.js 提取并模块化
 */

export class AnimationController {
    constructor(audioEngine, eventBus) {
        this.audioEngine = audioEngine;
        this.eventBus = eventBus;

        // 动画参数（从原版保留）
        this.ARM_UP = -28;
        this.ARM_DOWN = -11;
        this.ARM_SPEED = 0.015;
        this.VINYL_ACCEL_SPEED = 0.008;

        // DOM 元素
        this.tonearm = null;
        this.vinylElement = null;
        this.vinylCanvas = null;
        this.labelCanvas = null;
        this.waterCanvas = null;

        // Canvas 上下文
        this.vinylCtx = null;
        this.labelCtx = null;
        this.waterCtx = null;

        // 动画状态
        this.armTarget = this.ARM_UP;
        this.armPos = this.ARM_UP;
        this.vinylSpeed = 0;
        this.vinylTargetSpeed = 0;
        this.vinylRot = 0;
        this.labelTime = 0;
        this.labelSpin = 0;
        this.labelTargetSpeed = 0;
        this.waterAmpSm = 0;
        this.waterAmpTarget = 0;

        // 动画循环ID
        this.animationId = null;
    }

    /**
     * 初始化动画系统
     */
    init() {
        // 获取DOM元素
        this.tonearm = document.getElementById('tonearm');
        this.vinylElement = document.getElementById('vinyl');
        this.vinylCanvas = document.getElementById('vinylCanvas');
        this.labelCanvas = document.getElementById('labelCanvas');
        this.waterCanvas = document.getElementById('waterCanvas');

        if (!this.tonearm || !this.vinylCanvas || !this.labelCanvas || !this.waterCanvas) {
            console.error('❌ AnimationController: Required DOM elements not found');
            return;
        }

        // 设置唱臂内部结构
        this.tonearm.innerHTML = `<div class="tonearm-metal"></div><div class="tonearm-head"></div>`;

        // 获取Canvas上下文
        this.vinylCtx = this.vinylCanvas.getContext('2d');
        this.labelCtx = this.labelCanvas.getContext('2d');
        this.waterCtx = this.waterCanvas.getContext('2d');

        // 绘制静态唱片纹路
        this.drawVinylGrooveStatic();

        // 绑定事件
        this._bindEvents();

        // 启动动画循环
        this.start();

        console.log('✅ AnimationController initialized');
    }

    /**
     * 绑定EventBus事件
     * @private
     */
    _bindEvents() {
        // 播放状态变化
        this.eventBus.on('player:playing', () => {
            this.startPlaying();
        });

        this.eventBus.on('player:paused', () => {
            this.stopPlaying();
        });

        this.eventBus.on('player:stop', () => {
            this.stopPlaying();
        });
    }

    /**
     * 开始播放（唱臂下降，唱片旋转）
     */
    startPlaying() {
        this.armTarget = this.ARM_DOWN;
        this.vinylTargetSpeed = 0.6; // 唱片旋转速度
        this.labelTargetSpeed = 0.02; // 标签旋转速度
        this.vinylElement?.classList.add('playing');
    }

    /**
     * 停止播放（唱臂抬起，唱片减速）
     */
    stopPlaying() {
        this.armTarget = this.ARM_UP;
        this.vinylTargetSpeed = 0;
        this.labelTargetSpeed = 0;
        this.vinylElement?.classList.remove('playing');
    }

    /**
     * 主动画循环
     * @private
     */
    _animate() {
        // 1. 唱臂物理动画
        this.armPos += (this.armTarget - this.armPos) * this.ARM_SPEED;
        if (Math.abs(this.armTarget - this.armPos) < 0.1) {
            this.armPos = this.armTarget;
        }
        if (this.tonearm) {
            this.tonearm.style.transform = `rotate(${this.armPos}deg)`;
        }

        // 2. 唱片旋转物理动画
        this.vinylSpeed += (this.vinylTargetSpeed - this.vinylSpeed) * this.VINYL_ACCEL_SPEED;
        if (Math.abs(this.vinylTargetSpeed - this.vinylSpeed) < 0.001) {
            this.vinylSpeed = this.vinylTargetSpeed;
        }

        this.vinylRot += this.vinylSpeed;
        if (this.vinylElement) {
            this.vinylElement.style.transform = `rotate(${this.vinylRot}deg)`;
        }

        // 3. 标签内部动画（颜色循环）
        this.labelSpin += (this.labelTargetSpeed - this.labelSpin) * this.VINYL_ACCEL_SPEED;
        if (Math.abs(this.labelTargetSpeed - this.labelSpin) < 0.001) {
            this.labelSpin = this.labelTargetSpeed;
        }
        this.labelTime += this.labelSpin * 80;
        this.drawLabelPattern(this.labelTime);

        // 4. 水波纹（基于音频频域）
        if (this.audioEngine.isPlaying() && this.vinylTargetSpeed > 0.05) {
            const spectrumData = this.audioEngine.getSpectrumData();
            if (spectrumData.length > 0) {
                // 取低频部分计算振幅
                const lowFreq = Array.from(spectrumData.slice(1, 16));
                this.waterAmpTarget = lowFreq.reduce((a, b) => a + b, 0) / 340;
            }
        } else {
            this.waterAmpTarget = 0;
        }
        this.waterAmpSm += (this.waterAmpTarget - this.waterAmpSm) * 0.16;
        this.drawWaterWave();

        // 继续循环
        this.animationId = requestAnimationFrame(() => this._animate());
    }

    /**
     * 启动动画循环
     */
    start() {
        if (!this.animationId) {
            this._animate();
        }
    }

    /**
     * 停止动画循环
     */
    stop() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    /**
     * 绘制静态唱片纹路（只调用一次）
     */
    drawVinylGrooveStatic() {
        const ctx = this.vinylCtx;
        if (!ctx) return;

        ctx.clearRect(0, 0, 320, 320);
        ctx.save();

        // 主要纹路圈
        for (let i = 0; i < 15; i++) {
            const radius = Math.max(5, 156 - i * 11.5);
            ctx.beginPath();
            ctx.arc(160, 160, radius, Math.PI * 0.5, Math.PI * 2.1);
            ctx.strokeStyle = `rgba(255,234,120,${0.018 - 0.001 * i})`;
            ctx.lineWidth = 1.9 - i * 0.11;
            ctx.shadowBlur = (i === 0 ? 25 : 0);
            ctx.shadowColor = '#fff28829';
            ctx.stroke();
        }

        ctx.shadowBlur = 0;

        // 次级纹路圈
        for (let i = 20; i < 48; i++) {
            let rad = Math.max(5, 157 - i * 5.23);
            ctx.beginPath();
            ctx.arc(160, 160, rad, 0, 2 * Math.PI);
            ctx.strokeStyle = `rgba(191,174,43,${0.022 - 0.0012 * i})`;
            ctx.lineWidth = 0.73 - i * 0.019;
            ctx.globalAlpha = 0.71;
            ctx.stroke();
        }

        ctx.globalAlpha = 1;

        // 随机噪点（模拟唱片划痕）
        for (let i = 0; i < 8; i++) {
            const a = Math.random() * 2 * Math.PI;
            const r = Math.max(5, Math.random() * 145 + 10);
            const dotRadius = Math.max(0.5, Math.random() * 2.7 + 0.9);
            ctx.beginPath();
            ctx.arc(160 + Math.cos(a) * r, 160 + Math.sin(a) * r, dotRadius, 0, 2 * Math.PI);
            ctx.fillStyle = 'rgba(105,96,60,0.07)';
            ctx.fill();
        }

        ctx.restore();
    }

    /**
     * 绘制标签动态图案
     * @param {number} time - 时间参数
     */
    drawLabelPattern(time = 0) {
        const ctx = this.labelCtx;
        if (!ctx) return;

        ctx.clearRect(0, 0, 78, 78);

        // 绘制扇形花瓣
        for (let i = 0; i < 18; i++) {
            let ang = Math.PI * 2 * i / 18 + time / 800; // 内部旋转
            let r = 32 + 6 * Math.cos(time / 370 + i * 3);

            ctx.save();
            ctx.translate(39, 39);
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(r, 3.8);
            ctx.lineTo(r, 11.1);
            ctx.lineTo(0, 11.1);
            ctx.closePath();
            ctx.fillStyle = `hsl(${(time / 8 + i * 20) % 360},88%,68%)`;
            ctx.globalAlpha = 0.84 - (i % 3) * 0.13;
            ctx.fill();
            ctx.restore();
        }

        // 中心圆
        ctx.beginPath();
        ctx.arc(39, 39, 19, 0, 2 * Math.PI);
        ctx.fillStyle = '#e8ee45';
        ctx.globalAlpha = 0.81;
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#fff";
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;

        // 内圈
        ctx.beginPath();
        ctx.arc(39, 39, 8, 0, 2 * Math.PI);
        ctx.fillStyle = '#fff7d2';
        ctx.fill();
    }

    /**
     * 绘制水波动画
     */
    drawWaterWave() {
        const ctx = this.waterCtx;
        if (!ctx) return;

        ctx.clearRect(0, 0, 420, 420);

        const N = 7; // 波纹数量
        const R = 184; // 半径
        const baseWid = 16 + this.waterAmpSm * 24;
        const amp = 13 + this.waterAmpSm * 33;
        const hueBase = (this.labelTime / 25) % 360;

        for (let n = 0; n < N; n++) {
            ctx.save();
            ctx.translate(210, 210);
            ctx.beginPath();

            // 渐变色
            let grad = ctx.createLinearGradient(
                (n - N / 2) * 30, -R,
                (n - N / 2) * 44, +R
            );
            grad.addColorStop(0, `hsla(${(hueBase + n * 40) % 360},91%,63%,.49)`);
            grad.addColorStop(0.5, `hsla(${(hueBase + n * 40 + 90) % 360},91%,83%,.76)`);
            grad.addColorStop(1, `hsla(${(hueBase + n * 40 + 160) % 360},91%,48%,.39)`);

            // 绘制波纹路径
            for (let a = 0; a < 362; a += 13) {
                let rad = R - 17 + n * baseWid / N +
                    amp * Math.sin((a / 36) + this.labelTime / 430 + n * 1.1);
                let x = Math.cos(a * Math.PI / 180) * rad;
                let y = Math.sin(a * Math.PI / 180) * rad;
                ctx.lineTo(x, y);
            }

            ctx.globalAlpha = 0.13 + n * 0.07;
            ctx.strokeStyle = grad;
            ctx.lineWidth = baseWid - 2.2 * n;
            ctx.shadowBlur = 18 - n * 2;
            ctx.shadowColor = `hsla(${(hueBase + n * 42) % 360},99%,70%,.49)`;
            ctx.stroke();
            ctx.restore();
        }
    }

    /**
     * 销毁动画控制器
     */
    destroy() {
        this.stop();
        console.log('🗑️ AnimationController destroyed');
    }
}
