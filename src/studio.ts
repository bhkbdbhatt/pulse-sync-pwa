declare global {
  interface Window {
    initPatternCanvas(): void;
    initRadarCanvas(): void;
  }
}

export function paintRange(input: HTMLInputElement) {
  const fraction = (input.valueAsNumber - +input.min) / (+input.max - +input.min);
  input.style.setProperty('--progress', `${fraction * 100}%`);
}

export function initStudio() {
  const dock = document.querySelector<HTMLElement>('.nav-dock')!;
  const tabs = [...dock.querySelectorAll<HTMLButtonElement>('[role=tab]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')!)!);
  const headings = ['Your session', 'Pattern canvas', 'Sound studio', 'Sensory space', 'Games', 'Settings'];
  const desktop = matchMedia('(min-width: 960px)');
  const orientation = () => dock.setAttribute('aria-orientation', desktop.matches ? 'vertical' : 'horizontal');
  orientation();
  desktop.addEventListener('change', orientation);

  function select(index: number) {
    tabs.forEach((tab, i) => {
      tab.tabIndex = i === index ? 0 : -1;
      tab.setAttribute('aria-selected', String(i === index));
      panels[i].classList.toggle('active', i === index);
    });
    document.getElementById('page-title')!.textContent = headings[index];
    window.scrollTo(0, 0);
    if (panels[index].id === 'tab-pattern') window.initPatternCanvas();
    if (panels[index].id === 'tab-sensory') window.initRadarCanvas();
  }

  tabs.forEach((tab, i) => {
    tab.id = `nav-${panels[i].id}`;
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    tab.onclick = () => select(i);
    tab.onkeydown = event => {
      const [prev, next] = desktop.matches ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
      const indexes: Record<string, number> = {
        Home: 0, End: tabs.length - 1,
        [prev]: (i + tabs.length - 1) % tabs.length, [next]: (i + 1) % tabs.length
      };
      if (!Object.hasOwn(indexes, event.key)) return;
      event.preventDefault();
      const index = indexes[event.key];
      select(index);
      tabs[index].focus();
    };
  });
  select(0);
  document.querySelectorAll<SVGElement>('svg:not([viewBox])').forEach(svg => svg.setAttribute('viewBox', '0 0 24 24'));
  document.querySelectorAll<HTMLInputElement>('input[type=range]').forEach(input => {
    paintRange(input);
    input.addEventListener('input', () => paintRange(input));
  });
  return ribbon(document.querySelector<HTMLCanvasElement>('#live-wave-canvas')!);
}

// Decorative strands share a resting shape; intensity changes their spread and speed.
function ribbon(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let value = 0, phase = 0, frame = 0, previous = 0;

  function draw(now: number) {
    frame = 0;
    if (!canvas.clientWidth || document.hidden) return;
    const w = canvas.width, h = canvas.height;
    const moving = value > 0 && !reduced.matches;
    if (moving) phase += Math.min(60, now - previous) * (.0006 + value * .002);
    previous = now;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.scale(w, h);
    ctx.globalCompositeOperation = 'lighter';
    const gradient = ctx.createLinearGradient(0, 0, 1, 0);
    gradient.addColorStop(0, '#86497c');
    gradient.addColorStop(.32, '#d44e87');
    gradient.addColorStop(.53, '#ff665e');
    gradient.addColorStop(.68, '#f45289');
    gradient.addColorStop(.9, '#a261e6');
    gradient.addColorStop(1, '#844bab');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 0.85 / w;
    const lift = Math.sin(phase) * .06 + value * .08;
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      ctx.globalAlpha = .2 + .45 * (1 - t) ** 5;
      ctx.beginPath();
      ctx.moveTo(0, .6);
      ctx.bezierCurveTo(.16, .6, .2, .25 + t * .66, .36, .56 + t * .08);
      ctx.bezierCurveTo(.53, .89 - t * .68, .54 + t * .09, -.29 + t * .93 - lift, .73, .47 + t * .16);
      ctx.bezierCurveTo(.85, .96 - t * .3, .93, .83 - t * .66, 1.1, .34);
      ctx.stroke();
    }
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      ctx.globalAlpha = .11 + .26 * t ** 4;
      ctx.beginPath();
      ctx.moveTo(0, .57);
      ctx.bezierCurveTo(.36, .48 - t * .25, .43, .88 + t * .25, .64, .63 + lift);
      ctx.bezierCurveTo(.8, .52 - t * .23, .81, .06 + t * .29, 1.02, .5);
      ctx.stroke();
    }
    ctx.restore();
    if (moving) frame = requestAnimationFrame(draw);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  new ResizeObserver(() => {
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * scale;
    canvas.height = canvas.clientHeight * scale;
    schedule();
  }).observe(canvas);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', schedule);
  return (next: number) => {
    value = next;
    schedule();
  };
}
