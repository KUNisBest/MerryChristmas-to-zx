import './dev/errorScreen';
import './ui/simple.css';
import './app/engine';
import type { AuroraApi } from './types/aurora';

const api = (): AuroraApi => window.__aurora as AuroraApi;

function whenReady(callback: () => void): void {
  if (window.__aurora) {
    callback();
    return;
  }

  const timer = window.setInterval(() => {
    if (!window.__aurora) return;
    window.clearInterval(timer);
    callback();
  }, 60);
}

function describeGesture(apiValue: AuroraApi): { text: string; state: string } {
  if (!apiValue.camera.running) {
    return {
      text: '拖动环绕 · 滚轮缩放',
      state: 'idle',
    };
  }

  const gesture = apiValue.gesture();
  if (gesture.committed === 'fist') {
    return {
      text: '握拳已识别 · 粒子正在聚拢',
      state: 'active',
    };
  }
  if (gesture.committed === 'five' || gesture.committed === 'open') {
    return {
      text: '手掌已识别 · 粒子正在分散',
      state: 'active',
    };
  }
  if (gesture.state === 'CANDIDATE' && gesture.candidate === 'fist') {
    return {
      text: '检测到拳头 · 保持一下即可聚拢',
      state: 'active',
    };
  }
  if (gesture.state === 'CANDIDATE' && (gesture.candidate === 'five' || gesture.candidate === 'open')) {
    return {
      text: '检测到张开手掌 · 保持一下即可分散',
      state: 'active',
    };
  }
  return {
    text: '手势已开启 · 等待手掌进入画面',
    state: 'active',
  };
}

whenReady(() => {
  const aurora = api();
  const checkbox = document.getElementById('gestureEnabled') as HTMLInputElement | null;
  const status = document.getElementById('gestureStatus') as HTMLParagraphElement | null;
  const snowRange = document.getElementById('snowDensity') as HTMLInputElement | null;
  const snowValue = document.getElementById('snowDensityValue') as HTMLOutputElement | null;

  if (snowRange && snowValue) {
    const syncSnow = () => {
      const percent = Number(snowRange.value);
      snowRange.style.setProperty('--snow-fill', `${percent}%`);
      snowRange.setAttribute('aria-valuetext', `${percent}%`);
      snowValue.value = `${percent}%`;
      aurora.setSnowDensity(percent / 100);
    };
    snowRange.value = String(Math.round(aurora.snowDensity * 100));
    snowRange.addEventListener('input', syncSnow);
    syncSnow();
  }

  if (!checkbox || !status) return;

  const setStatus = (text: string, state = 'idle') => {
    status.textContent = text;
    status.dataset.state = state;
  };

  checkbox.addEventListener('change', async () => {
    if (checkbox.checked) {
      checkbox.disabled = true;
      setStatus('正在请求摄像头权限并加载手势模型…', 'active');
      const enabled = await aurora.enableGesture();
      checkbox.disabled = false;
      checkbox.checked = enabled;
      if (!enabled) {
        setStatus('摄像头或手势模型不可用，仍可继续拖动浏览', 'error');
      } else {
        setStatus(describeGesture(aurora).text, 'active');
      }
      return;
    }

    aurora.disableGesture();
    setStatus('拖动环绕 · 滚轮缩放');
  });

  window.setInterval(() => {
    if (!checkbox.checked) return;
    const next = describeGesture(aurora);
    if (status.textContent !== next.text || status.dataset.state !== next.state) {
      setStatus(next.text, next.state);
    }
  }, 350);
});
