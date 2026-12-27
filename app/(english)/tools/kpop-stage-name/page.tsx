import { EditionLink } from '@/components/localized/Edition';
import { ControlText } from '@/components/localized/Reading';
import Debut from './Debut';
import styles from './debut.module.css';

export default function DebutPage() {
  return (
    <div className={styles.page}>
      <EditionLink href="/tools" className={styles.back}>
        <span aria-hidden="true">←</span> <ControlText name="backTools" />
      </EditionLink>
      <div className={styles.ticket}>
        <header className={styles.cover}>
          <p className={styles.serial}>
            Seoul <span>✦</span> Stage pass
          </p>
          <h1>
            Your K-pop <em>debut</em>
          </h1>
          <div className={styles.record} aria-hidden="true">
            <div className={styles.disc} />
            <svg viewBox="0 0 360 260" fill="none">
              <path
                d="M73 144C-51 237 80 228 218 165S411 20 292 62"
                stroke="#fffcef"
                strokeWidth="3"
              />
              <path d="M122 216C253 187 395 53 325 57" stroke="#ff826f" strokeWidth="5" />
              <path d="M77 15Q83 64 125 69Q84 74 77 123Q71 74 29 69Q71 64 77 15Z" fill="#ff826f" />
              <path
                d="M279 156Q283 193 317 198Q283 201 279 240Q274 201 242 198Q274 193 279 156ZM39 15Q40 30 54 32Q40 34 39 49Q37 34 24 32Q37 30 39 15Z"
                fill="#fffcef"
              />
            </svg>
          </div>
          <p className={styles.pitch}>
            Find your stage name in five taps. Invite friends to fill the lineup.
          </p>
        </header>
        <div className={styles.panel}>
          <Debut />
        </div>
      </div>
      <p className={styles.note}>
        No signup or real names. Your picks stay on this device. Shared links and cards show the
        fictional lineup.
      </p>
    </div>
  );
}
