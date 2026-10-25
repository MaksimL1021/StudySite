import { Reveal } from '@/components/common/Reveal';

import { BitsArt, GraphArt, PracticeArt, ReachArt, SignalArt } from './FactArts';
import styles from './WhySection.module.css';

interface Fact {
  title: string;
  text: string;
  span: 'span3' | 'span2';
  art?: 'graph' | 'signal' | 'bits' | 'practice' | 'reach';
  last?: boolean;
}

const FACTS: Fact[] = [
  {
    title: 'Система, которая ведёт к результату',
    text: 'Идём по всей программе от простого к сложному, ничего не пропуская. Регулярно возвращаемся к пройденному и закрепляем.',
    span: 'span3',
  },
  {
    title: 'Актуальные материалы',
    text: 'Учишь самое актуальное, что с наибольшей вероятностью встретится на экзамене. Всё под текущий формат ЕГЭ, без устаревших заданий из старых методичек.',
    span: 'span3',
    art: 'graph',
  },
  {
    title: 'Очень много практики',
    text: 'Решаешь с первого занятия. Теории ровно столько, чтобы понять тему, а дальше сразу практика. Реальных заданий формата ЕГЭ здесь больше, чем где-либо.',
    span: 'span2',
  },
  {
    title: 'Платформа, на которой удобно',
    text: 'Вся подготовка в одном месте: уроки, задачи, проверка, прогресс. Открываешь и сразу занимаешься.',
    span: 'span2',
    art: 'signal',
  },
  {
    title: 'Пригодится не только на ЕГЭ',
    text: 'Информатику разбираем так, что она остаётся с тобой и работает дальше, в вузе и в программировании. Понял один раз, пользуешься всегда.',
    span: 'span2',
    art: 'bits',
    last: true,
  },
];

function FactArt({ kind }: { kind: NonNullable<Fact['art']> }) {
  if (kind === 'graph') return <GraphArt />;
  if (kind === 'signal') return <SignalArt />;
  if (kind === 'practice') return <PracticeArt />;
  if (kind === 'reach') return <ReachArt />;
  return <BitsArt />;
}

export function WhySection() {
  return (
    <section id="why" className={styles.why}>
      <div className="container">
        <Reveal>
          <h2 className={styles.title}>
            Коротко о <span className={styles.accent}>главном</span>
          </h2>
          <div className={styles.grid}>
            {FACTS.map((fact) => (
              <div
                key={fact.title}
                className={[styles.fact, styles[fact.span], fact.last ? styles.last : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <h3>{fact.title}</h3>
                <p>{fact.text}</p>
                {fact.art && (
                  <div className={styles.art}>
                    <FactArt kind={fact.art} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
