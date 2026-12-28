import { EditionLink } from '@/components/localized/Edition';
import { cultureTools } from '@/lib/culture-tools';
import Icon from './Icon';

export default function PlayKorea({ directory = false }: { directory?: boolean }) {
  const [debut, ...more] = cultureTools;
  return (
    <section className="ke-play-play" lang="en" aria-label="Play Korea">
      <EditionLink href={debut.href} className="ke-play-pass">
        <span className="ke-play-disc" aria-hidden="true" />
        <div>
          <p className="ke-play-label">Play Korea · English</p>
          <h2>Your K-pop debut</h2>
          <p>Find your stage name in five taps. Who’s in your group?</p>
        </div>
        <span className="ke-play-start">
          Take the quiz <Icon name="next" />
        </span>
      </EditionLink>
      <EditionLink href="/play" className="ke-play-collection">
        <strong>Play Korea · 300 challenges</strong>
        <span>
          Three quick picks. Compare with friends. <Icon name="next" />
        </span>
      </EditionLink>
      {directory && (
        <ul>
          {more.map((tool) => (
            <li key={tool.slug}>
              <EditionLink href={tool.href}>
                {tool.title} <Icon name="arrow" />
              </EditionLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
