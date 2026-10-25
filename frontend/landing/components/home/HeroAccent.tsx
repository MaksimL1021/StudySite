import styles from './HeroAccent.module.css';

/** Abstract geometric hero accent: static rings + orbiting dots on the disc. */
export function HeroAccent() {
  return (
    <div className={styles.accent} aria-hidden="true">
      <span className={`${styles.ring} ${styles.ring1}`} />
      <span className={`${styles.ring} ${styles.ring2}`} />
      <span className={styles.axis} />
      <span className={styles.orbit} />
      <span className={styles.disc} />
      <span className={styles.dot} />
      <span className={styles.orbitDot} />
      <span className={`${styles.orbitWhite} ${styles.isDisc}`}>
        <span />
      </span>
      <span className={`${styles.orbitWhite} ${styles.isDot}`}>
        <span />
      </span>
    </div>
  );
}
