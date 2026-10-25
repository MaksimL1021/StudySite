import { NUMBER_ART_SHAPES } from '@/lib/number-art-shapes';

/**
 * Тематический line-art под каждый номер ЕГЭ (viewBox 60×60, stroke=currentColor).
 * Рисуется в правом нижнем углу карточки сетки «Номера». Узор стабилен по номеру:
 * граф — №1, логический элемент — №2, черепаха-исполнитель — №6, лента Тьюринга — №12,
 * глобус-сеть — №10, ациклический граф-линза — №23, множество точек — №27 и т.д. Простой геометричный набор в стиле сайта
 * (тонкие линии, зелёный акцент, без заливок, кроме точек-акцентов). Ключ — id карточки
 * (буквальный, «19-21» это одна карточка).
 *
 * Сама разметка фигур лежит в `lib/number-art-shapes.ts`: она же используется обложками
 * работ и генератором PNG, который живёт вне React.
 */
export function NumberArt({ id, className }: { id: string; className?: string }) {
  const shape = NUMBER_ART_SHAPES[id];
  if (!shape) return null;
  return (
    <svg
      className={className}
      viewBox="0 0 60 60"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: shape }}
    />
  );
}
