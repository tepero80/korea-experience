import { ReadingNav, ReadingText } from '@/components/localized/Reading';
export default function Contents({ headings }: { headings: { text: string; id: string }[] }) {
  if (headings.length < 2) return null;
  const links = (
    <ol lang="en">
      {headings.map((h) => (
        <li key={h.id}>
          <a href={'#' + h.id}>{h.text}</a>
        </li>
      ))}
    </ol>
  );
  return (
    <>
      <ReadingNav className="contents-box contents-desktop" label="onPage">
        <p className="contents-title">
          <ReadingText name="contents" />
        </p>
        {links}
      </ReadingNav>
      <details className="contents-box contents-mobile">
        <summary>
          <ReadingText name="jump" />
        </summary>
        <ReadingNav label="onPage">{links}</ReadingNav>
      </details>
    </>
  );
}
