import { EditionLink } from '@/components/localized/Edition';
import ToolMeasurement from '@/components/site/ToolMeasurement';
import { toolMetadata } from '@/lib/seo';
import { toolPreviewFor } from '@/lib/tool-preview';
import LeaveBy from './LeaveBy';
import styles from './leave-by.module.css';

export const metadata = toolMetadata(toolPreviewFor('leave-by')!);

export default function LeaveByPage() {
  return (
    <div className={styles.page} id="last-ride">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <EditionLink href="/tools">Travel tools</EditionLink>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Leave time</span>
      </nav>
      <header className={styles.heading}>
        <h1>When should I leave?</h1>
        <p>Work back from a flight or the last ride home. All times are in Korea (KST).</p>
      </header>
      <ToolMeasurement tool="leave-by">
        <LeaveBy />
      </ToolMeasurement>
      <section className={styles.guides} aria-label="Check your route">
        <div>
          <h2>Going to Incheon?</h2>
          <p>
            Compare the{' '}
            <EditionLink href="/blog/airport-limousine-bus-vs-arex-express-train">
              airport bus and AREX train
            </EditionLink>{' '}
            for your route. If you have hours to spare, weigh{' '}
            <EditionLink href="/blog/seoul-late-checkout-or-incheon-airport-day-room">
              late checkout against an airport day room
            </EditionLink>
            .
          </p>
        </div>
        <div>
          <h2>Heading home after midnight?</h2>
          <p>
            Stops can change on event nights. For a dated example from December 31, 2026, see{' '}
            <EditionLink href="/blog/seoul-new-years-eve-bosingak-or-ddp">
              Bosingak and DDP
            </EditionLink>{' '}
            and the{' '}
            <EditionLink href="/blog/bosingak-night-bus-stops">
              night bus stops near the bell
            </EditionLink>
            . Check your own date before leaving.
          </p>
        </div>
      </section>
    </div>
  );
}
