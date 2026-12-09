(function () {
  const PRESETS = {
    mobile: { width: 390, height: 844 },
    tablet: { width: 768, height: 1024 }
  };
  const MIN_W = 280;
  const MAX_W = 1600;
  const MIN_H = 360;
  const MAX_H = 1600;

  let current = null;

  function clamp(value, min, max) {
    const n = Math.round(Number(value));
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function init() {
    const frame = document.querySelector('[data-dp-frame]');
    if (!frame) return;

    const controls = document.querySelector('[data-dp-controls]');
    const stage = document.querySelector('[data-dp-stage]');
    const handle = document.querySelector('[data-dp-resize]');
    const badge = controls && controls.querySelector('[data-dp-badge]');
    const widthInput = controls && controls.querySelector('[data-dp-width]');
    const heightInput = controls && controls.querySelector('[data-dp-height]');
    const rotateBtn = controls && controls.querySelector('[data-dp-rotate]');
    const buttons = Array.from(document.querySelectorAll('[data-dp-preset]'));
    const syncUrl = Boolean(controls && controls.hasAttribute('data-dp-sync-url'));
    const forceMobile =
      syncUrl &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 680px)').matches;

    const state = {
      mode: 'mobile',
      physical: 'mobile',
      width: PRESETS.mobile.width,
      height: PRESETS.mobile.height
    };

    function applyClasses() {
      frame.classList.remove('device-mobile', 'device-tablet', 'device-desktop', 'device-custom');
      if (state.mode === 'desktop') {
        frame.classList.add('device-desktop');
      } else if (state.mode === 'custom') {
        frame.classList.add('device-custom', 'device-' + state.physical);
      } else {
        frame.classList.add('device-' + state.mode);
      }
    }

    function render() {
      applyClasses();
      if (state.mode === 'desktop') {
        frame.style.width = '100%';
        frame.style.height = '100%';
      } else {
        frame.style.width = state.width + 'px';
        frame.style.height = state.height + 'px';
      }

      buttons.forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-dp-preset') === state.mode);
      });

      if (badge) {
        badge.textContent = state.mode === 'desktop' ? 'FULL' : state.width + ' × ' + state.height;
      }
      if (widthInput) {
        widthInput.value = String(state.width);
        widthInput.disabled = state.mode === 'desktop';
      }
      if (heightInput) {
        heightInput.value = String(state.height);
        heightInput.disabled = state.mode === 'desktop';
      }
      if (rotateBtn) rotateBtn.disabled = state.mode === 'desktop';

      if (syncUrl && !forceMobile) {
        const url = new URL(window.location.href);
        if (state.mode === 'desktop') {
          url.searchParams.set('device', 'desktop');
          url.searchParams.delete('w');
          url.searchParams.delete('h');
        } else {
          url.searchParams.set('device', state.mode);
          url.searchParams.set('w', String(state.width));
          url.searchParams.set('h', String(state.height));
        }
        window.history.replaceState(null, '', url.toString());
      }
    }

    function setDevice(mode) {
      const preset = PRESETS[mode];
      if (preset) {
        state.mode = mode;
        state.physical = mode;
        state.width = preset.width;
        state.height = preset.height;
      } else if (mode === 'desktop') {
        state.mode = 'desktop';
      } else {
        return;
      }
      render();
    }

    function setSize(width, height) {
      state.mode = 'custom';
      state.width = clamp(width, MIN_W, MAX_W);
      state.height = clamp(height, MIN_H, MAX_H);
      render();
    }

    function rotate() {
      if (state.mode === 'desktop') return;
      setSize(state.height, state.width);
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => setDevice(btn.getAttribute('data-dp-preset')));
    });

    if (rotateBtn) rotateBtn.addEventListener('click', rotate);

    if (widthInput) {
      widthInput.addEventListener('change', () => setSize(widthInput.value, state.height));
    }
    if (heightInput) {
      heightInput.addEventListener('change', () => setSize(state.width, heightInput.value));
    }

    if (handle) {
      handle.addEventListener('pointerdown', (e) => {
        if (state.mode === 'desktop') return;
        e.preventDefault();
        e.stopPropagation();
        try {
          handle.setPointerCapture(e.pointerId);
        } catch (err) {}
        const startX = e.clientX;
        const startY = e.clientY;
        const startW = state.width;
        const startH = state.height;

        const onMove = (ev) => {
          setSize(startW + (ev.clientX - startX), startH + (ev.clientY - startY));
        };
        const onEnd = (ev) => {
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onEnd);
          handle.removeEventListener('pointercancel', onEnd);
          try {
            handle.releasePointerCapture(ev.pointerId);
          } catch (err) {}
        };

        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onEnd);
        handle.addEventListener('pointercancel', onEnd);
      });
    }

    const params = new URLSearchParams(window.location.search);
    const requestedDevice = params.get('device');
    const requestedW = params.get('w');
    const requestedH = params.get('h');
    if (forceMobile) {
      setDevice('mobile');
    } else if (requestedW && requestedH) {
      setSize(requestedW, requestedH);
    } else if (requestedDevice) {
      setDevice(requestedDevice);
    } else {
      render();
    }

    const api = {
      setDevice,
      setSize,
      rotate,
      getState: () => Object.assign({}, state),
      stage,
      frame
    };
    current = api;
    return api;
  }

  window.UndangantaDevicePreview = {
    init,
    setDevice: (mode) => current && current.setDevice(mode),
    setSize: (w, h) => current && current.setSize(w, h),
    rotate: () => current && current.rotate(),
    getState: () => current && current.getState()
  };

  const frameEl = document.querySelector('[data-dp-frame]');
  if (frameEl) {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
