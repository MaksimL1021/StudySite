/* eslint-disable @next/next/no-img-element -- decorative static SVG assets */
import { Reveal } from '@/components/common/Reveal';

import styles from './HowSection.module.css';

interface Step {
  num: string;
  label: string;
  desc: string;
}

const STEPS: Step[] = [
  {
    num: '00',
    label: 'Смотришь видеоуроки',
    desc: 'Каждая тема это видеоурок, где всё разбирается с нуля. Уроки и материалы открыты на платформе в любой момент.',
  },
  {
    num: '01',
    label: 'Закрепляешь на практике',
    desc: 'После теории сразу задачи формата ЕГЭ, прямо на платформе. Знание тут же превращается в навык, а не остаётся голой теорией.',
  },
  {
    num: '02',
    label: 'Сразу видишь результат',
    desc: 'Автопроверка показывает результат моментально, не нужно ждать и гадать, верно или нет.',
  },
  {
    num: '03',
    label: 'Добиваешь слабые места',
    desc: 'Где ошибся, туда и возвращаешься: берёшь ещё практики, пока тема не сядет. Разбираешься на месте, и к экзамену не тянется хвост непонятых тем.',
  },
  {
    num: '04',
    label: 'Приходишь на экзамен готовым',
    desc: 'К экзамену ты прошёл всю программу и набил руку на формате ЕГЭ. Заходишь без сюрпризов и решаешь на автомате.',
  },
];

export function HowSection() {
  return (
    <section className={styles.how}>
      <Reveal className="container">
        <h2 className={styles.title}>
          Как проходит <span className={styles.accent}>обучение</span>
        </h2>
        <div className={styles.grid}>
          <div className={styles.aside}>
            <div className={styles.figure}>
              <img src="/art/shad-pattern.svg" alt="" aria-hidden="true" />
            </div>
          </div>

          <div className={styles.morse}>
            <img src="/art/morse.svg" alt="" aria-hidden="true" />
          </div>

          <div className={styles.list}>
            {STEPS.map((step) => (
              <div key={step.num} className={styles.step}>
                <div className={styles.num}>{step.num}</div>
                <div>
                  <div className={styles.label}>{step.label}</div>
                  <div className={styles.desc}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
