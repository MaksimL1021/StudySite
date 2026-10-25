'use client';

/**
 * Декоративный «звезда улетает в Избранное»: клонирует иконку от места клика и
 * анимирует её к пункту меню «Избранное» (CourseHeader, `[data-nav-favorites]`),
 * с уменьшением и исчезновением. Ничего не хранит и не влияет на данные — только
 * подсказывает глазом, куда делась отмеченная задача. Если цель не найдена в DOM
 * (например на очень узком экране, где шапка курса свёрнута), просто не анимируется.
 */
export function flyToFavorites(origin: HTMLElement) {
  const target = document.querySelector<HTMLElement>('[data-nav-favorites]');
  if (!target) return;

  const from = origin.getBoundingClientRect();
  const to = target.getBoundingClientRect();

  const clone = document.createElement('div');
  clone.setAttribute('aria-hidden', 'true');
  clone.innerHTML =
    '<svg viewBox="0 0 24 24" width="22" height="22">' +
    '<path d="M12 3.4l2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 17.02l-5.3 2.79 1.01-5.9L3.42 9.63l5.93-.86z" fill="var(--green)"/>' +
    '</svg>';
  Object.assign(clone.style, {
    position: 'fixed',
    left: `${from.left + from.width / 2 - 11}px`,
    top: `${from.top + from.height / 2 - 11}px`,
    width: '22px',
    height: '22px',
    zIndex: '9999',
    pointerEvents: 'none',
    transition: 'transform 0.55s cubic-bezier(.2,.8,.3,1), opacity 0.5s ease-in 0.05s',
    willChange: 'transform, opacity',
  });
  document.body.appendChild(clone);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);

  requestAnimationFrame(() => {
    clone.style.transform = `translate(${dx}px, ${dy}px) scale(0.2) rotate(60deg)`;
    clone.style.opacity = '0';
  });

  const cleanup = () => clone.remove();
  clone.addEventListener('transitionend', cleanup, { once: true });
  setTimeout(cleanup, 700); // страховка, если transitionend не пришёл
}
