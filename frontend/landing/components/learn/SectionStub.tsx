import styles from './SectionStub.module.css';

/**
 * Placeholder for course sections not yet designed (Python, Номера, Варианты,
 * Избранное, Объявления). Keeps the course nav non-404 while «План» is the first
 * built screen. Each will get its own spec + build (see Confluence).
 */
export function SectionStub({ title, note }: { title: string; note: string }) {
  return (
    <div className={styles.wrap}>
      <div className="container">
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.note}>{note}</p>
      </div>
    </div>
  );
}
