import { HeroAccent } from './HeroAccent';
import { ScrollHint } from './ScrollHint';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero}>
      <div className={`container ${styles.grid}`}>
        <div>
          <h1 className={styles.slogan}>
            Для тех, кому
            <br />
            реально надо
          </h1>
          <div className={styles.sub}>
            <p>
              Авторские курсы для подготовки к ЕГЭ по информатике. Выверенный баланс теории и
              практики. Упор на понимание материала и нацеленность на результат.
            </p>
          </div>
        </div>
        <div className={styles.accentCol}>
          <HeroAccent />
        </div>
      </div>
      <ScrollHint />
    </section>
  );
}
