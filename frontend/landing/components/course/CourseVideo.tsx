import { Reveal } from '@/components/common/Reveal';

import { SectionHead } from './SectionHead';
import styles from './CourseVideo.module.css';

/**
 * Intro video block — placeholder frame in макет (tinted frame + geom ▶); the
 * real embed (преподаватель о курсе) is wired later. Rendered only when the
 * course has a video (see CoursePage). No chapter/timecode list.
 */
export function CourseVideo({ title }: { title: string }) {
  return (
    <section className={styles.video}>
      <Reveal className="container">
        <SectionHead>{title}</SectionHead>
        <div className={styles.frame}>
          <button type="button" className={styles.play} aria-label="Воспроизвести видео о курсе">
            <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.playIcon}>
              <path d="M9 7.5v9l7-4.5-7-4.5Z" />
            </svg>
          </button>
        </div>
      </Reveal>
    </section>
  );
}
