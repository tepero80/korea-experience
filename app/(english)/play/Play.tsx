'use client';
import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { track } from '@/lib/analytics';
import { ANALYTICS_READY_EVENT } from '@/lib/analytics-policy';
import { challenges, type Challenge } from '@/lib/play/catalog';
import { readMatch, readPlayId } from '@/lib/play/campaign';
import {
  comeback,
  dayKey,
  makeId,
  nextIds,
  outcome,
  pairIndex,
  readHistory,
  roundIds,
  tracks,
} from '@/lib/play/round';
import {
  language,
  languages,
  loaders,
  translate,
  words,
  type Deck,
  type Language,
} from '@/lib/play/words';
import Share from './Share';
import Night from './Night';
import css from './deck.module.css';

const cards = new Map(challenges.map((c) => [c.id, c]));
const palette = [
  '#163e9a',
  '#823565',
  '#0d6360',
  '#a33821',
  '#762e65',
  '#185d80',
  '#4a3e99',
  '#286139',
  '#76423a',
  '#173673',
];
const storage = 'ke-play-recent-v1';
const suits = ['✦', '✿', '●', '◆', '♥', '✈', '가', '☀', '✳', '★'];
type Game = { id: string; guest: number | null; invalid: boolean; locale: Language };
const keyFor = (g: Game) => [g.id, g.guest, g.locale, g.invalid].join('/');
function selection(): Game {
  const p = new URLSearchParams(location.search),
    parsed = readPlayId(location.search),
    id = parsed ?? comeback(dayKey(new Date()));
  const guest = parsed ? readMatch(location.hash, id) : null;
  const locale = language(p.get('edition') || p.get('lang'));
  return {
    id,
    guest,
    locale,
    invalid: (!parsed && p.has('id')) || (location.hash.startsWith('#match=') && guest === null),
  };
}
const find = (id: string) => cards.get(id)!;
function remember(id: string) {
  try {
    const items = readHistory(localStorage.getItem(storage));
    const next = [id, ...items.filter((x) => x !== id)].slice(0, 12);
    localStorage.setItem(storage, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}
function target(id: string, locale: Language, guest: number | null = null) {
  return (
    '/play?id=' +
    id +
    (locale === 'en' ? '' : '&edition=' + locale) +
    (guest === null ? '' : '#match=' + id + '.' + guest)
  );
}

function Round({
  game,
  deck,
  onFinish,
  canPlay,
}: {
  game: Game;
  deck?: Deck;
  onFinish: (items: string[]) => void;
  canPlay: boolean;
}) {
  const { id, locale, guest } = game;
  const dict = words[locale];
  const questions = roundIds(id).map((code) => translate(find(code), deck));
  const [picks, setPicks] = useState<number[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const started = useRef<number | null>(null);
  const h = useRef<HTMLHeadingElement>(null);
  const focus = useRef(false);
  const sent = useRef(false);
  const main = questions[0],
    index = tracks.indexOf(main.category),
    timed = main.category === 'games';
  const local = deck?.[id] ? locale : 'en';
  const question = questions[picks.length];
  const event = (name: string) => track(name, { content_id: id });
  useEffect(() => {
    if (guest === null) return;
    const ready = () => {
      if (!sent.current && track('play_invite_open', { content_id: id })) sent.current = true;
    };
    window.addEventListener(ANALYTICS_READY_EVENT, ready);
    ready();
    return () => window.removeEventListener(ANALYTICS_READY_EVENT, ready);
  }, [guest, id]);
  useEffect(() => {
    if (canPlay && timed && started.current === null) started.current = performance.now();
    if (focus.current) {
      focus.current = false;
      h.current?.focus({ preventScroll: true });
      h.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }, [picks, timed, canPlay]);
  function choose(pick: number) {
    if (!picks.length) event('play_start');
    const updated = [...picks, pick];
    focus.current = true;
    if (updated.length === 3) {
      if (timed && started.current !== null)
        setElapsed(Math.max(0, performance.now() - started.current) / 1000);
      event('play_complete');
      if (guest !== null) event('play_join');
      onFinish(remember(id));
    }
    setPicks(updated);
  }
  const theme = { '--ticket': palette[index] } as CSSProperties;
  const end = !question
    ? outcome(
        picks,
        questions.map((q) => q.correct),
      )
    : null;
  const joining = guest !== null;
  const front = end ? main.results[picks[0]] : '';
  const headline = end && joining ? dict.pair[pairIndex(guest, end.style)] : front;
  const subtitle = end
    ? joining
      ? dict.styles[guest] + ' ' + dict.versus + ' ' + dict.styles[end.style]
      : dict.styles[end.style]
    : '';
  return (
    <>
      <section className={css.ticket} style={theme} aria-label={id}>
        <div className={css.front}>
          <div className={css.meta}>
            <span>{dict.topics[index]}</span>
            <span>{id}</span>
          </div>
          <div className={css.art} aria-hidden="true">
            <i />
            <b>{suits[index]}</b>
            <span>✦</span>
          </div>
          <p lang={local}>{main.title}</p>
          <small>{dict.badge}</small>
        </div>
        <div className={css.inside}>
          {question ? (
            <div key={question.id}>
              <div className={css.row}>
                <b>
                  {dict.step} {picks.length + 1} / 3
                </b>
                <div className={css.dots} aria-hidden="true">
                  {questions.map((c, i) => (
                    <i key={c.id} data-active={i <= picks.length} />
                  ))}
                </div>
              </div>
              {game.invalid && <p role="status">{dict.bad}</p>}
              {joining && (
                <p className={css.banner}>
                  {dict.styles[guest]} · {dict.join}
                </p>
              )}
              <h2 ref={h} tabIndex={-1} lang={local}>
                {question.prompt}
              </h2>
              <div
                className={css.choices}
                role="group"
                aria-label={dict.step + ' ' + (picks.length + 1)}
              >
                {question.choices.map((c, i) => (
                  <button key={c} onClick={() => choose(i)} lang={local}>
                    <b aria-hidden="true">{'ABC'[i]}</b>
                    {c}
                    <span aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            end && (
              <>
                <div className={css.row}>
                  <b>{joining ? dict.duo : dict.your}</b>
                  <span>
                    {end.score !== null && dict.score + ' ' + end.score + '/3'}{' '}
                    {timed && elapsed.toFixed(1) + 's'}
                  </span>
                </div>
                <h2 className={css.result} ref={h} tabIndex={-1} lang={joining ? locale : local}>
                  {headline}
                </h2>
                <strong className={css.style}>{subtitle}</strong>
                {joining && <p lang={local}>{front}</p>}
                {end.score === null ? (
                  <p lang={local}>{main.note}</p>
                ) : (
                  <ol className={css.explain}>
                    {questions.map((q, i) => (
                      <li key={q.id}>
                        <b>
                          {q.correct === picks[i] ? '✓' : '×'} {dict.answer} {i + 1} ·{' '}
                        </b>
                        <span lang={local}>
                          {q.choices[q.correct!]} — {q.note}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
                <Night locale={locale} guest={guest} profile={end.style} />
                <Share
                  id={id}
                  profile={end.style}
                  locale={locale}
                  title={main.title}
                  color={palette[index]}
                  result={joining ? headline : dict.styles[end.style]}
                  label={joining ? dict.duo : dict.your}
                  style={joining ? subtitle : dict.topics[index]}
                />
                <button
                  type="button"
                  className={css.clear}
                  onClick={() => {
                    focus.current = true;
                    started.current = null;
                    setPicks([]);
                  }}
                >
                  {dict.retry} ↺
                </button>
              </>
            )
          )}
        </div>
      </section>
      {end && (
        <section className={css.more}>
          <h2>{dict.next}</h2>
          <div className={css.grid}>
            {nextIds(id).map((code) => (
              <Pick key={code} card={find(code)} locale={locale} deck={deck} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
const shelves = tracks.map((category) => challenges.filter((c) => c.category === category));
const Pick = memo(function Pick({
  card,
  locale,
  deck,
  done,
}: {
  card: Challenge;
  locale: Language;
  deck?: Deck;
  done?: boolean;
}) {
  const i = tracks.indexOf(card.category),
    dict = words[locale];
  return (
    <a
      className={css.pick}
      style={{ '--ticket': palette[i] } as CSSProperties}
      href={target(card.id, locale)}
    >
      <span>
        <i aria-hidden="true">{suits[i]}</i> {card.id}
        {done ? ' · ' + dict.finished : ''}
      </span>
      <b lang={deck?.[card.id] ? locale : 'en'}>{translate(card, deck).title}</b>
    </a>
  );
});
function Directory({
  locale,
  deck,
  recent,
  clear,
}: {
  locale: Language;
  deck?: Deck;
  recent: string[];
  clear: () => void;
}) {
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState(-1);
  const dict = words[locale],
    q = query.toLowerCase().trim();
  const visible = challenges.filter(
    (c) =>
      (filter < 0 || c.category === tracks[filter]) &&
      (!q || [c.id, c.title, translate(c, deck).title].some((s) => s.toLowerCase().includes(q))),
  );
  const show = (card: Challenge) => (
    <Pick key={card.id} card={card} locale={locale} deck={deck} done={recent.includes(card.id)} />
  );
  return (
    <section id="collection" className={css.directory}>
      <div className={css.row}>
        <h2 tabIndex={-1}>{dict.browse}</h2>
        <label>
          {dict.index}
          <input
            type="search"
            maxLength={80}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFilter(-1);
            }}
            placeholder={dict.code}
          />
        </label>
      </div>
      <div className={css.filters}>
        {[dict.all, ...dict.topics].map((label, i) => (
          <button
            key={i}
            aria-pressed={i - 1 === filter}
            onClick={() => {
              setQuery('');
              setFilter(i - 1);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {(q || filter >= 0) && (
        <div className={css.row}>
          <b>{visible.length} / 300</b>
          <button
            className={css.clear}
            onClick={() => {
              setFilter(-1);
              setQuery('');
            }}
          >
            {dict.reset}
          </button>
        </div>
      )}
      {!visible.length ? (
        <p role="status">{dict.empty}</p>
      ) : filter >= 0 || q ? (
        <div className={css.grid}>{visible.map(show)}</div>
      ) : (
        <>
          {deck && (
            <details>
              <summary>{dict.local}</summary>
              <div className={css.grid}>{challenges.filter((c) => deck[c.id]).map(show)}</div>
            </details>
          )}
          {tracks.map((category, i) => (
            <details key={category} className={css.shelf}>
              <summary>
                <span>{dict.topics[i]}</span> <small>30</small>
              </summary>
              <div className={css.grid}>{shelves[i].map(show)}</div>
            </details>
          ))}
        </>
      )}
      {recent.length > 0 && (
        <aside>
          <div className={css.row}>
            <h3>{dict.history}</h3>
            <button className={css.clear} onClick={clear}>
              {dict.clear}
            </button>
          </div>
          <div className={css.grid}>{recent.map(find).filter(Boolean).map(show)}</div>
        </aside>
      )}
      <p>{dict.personal}</p>
    </section>
  );
}
export default function Play() {
  const [game, setGame] = useState<Game>({
    id: makeId('stage', 1),
    guest: null,
    locale: 'en',
    invalid: false,
  });
  const [today, setToday] = useState('stage-01'),
    [ready, setReady] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [pack, setPack] = useState<{ locale: Language; cards: Deck }>();
  const [lost, setLost] = useState(false);
  useEffect(() => {
    function sync() {
      if (location.hash === '#collection' || location.hash === '#main-content') return;
      const g = selection();
      setGame((prev) => (keyFor(prev) === keyFor(g) ? prev : g));
    }
    const date = () => setToday(comeback(dayKey(new Date())));
    setGame(selection());
    date();
    setReady(true);
    function refreshHistory(event?: StorageEvent) {
      if (event?.key && event.key !== storage) return;
      try {
        setRecent(readHistory(localStorage.getItem(storage)));
      } catch {
        setRecent([]);
      }
    }
    function restore() {
      date();
      refreshHistory();
    }
    refreshHistory();
    window.addEventListener('storage', refreshHistory);
    window.addEventListener('pageshow', restore);
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    window.addEventListener('focus', date);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
      window.removeEventListener('focus', date);
      window.removeEventListener('storage', refreshHistory);
      window.removeEventListener('pageshow', restore);
    };
  }, []);
  useEffect(() => {
    const lang = game.locale;
    if (lang === 'en') return;
    let active = true;
    setLost(false);
    loaders[lang]()
      .then((mod) => {
        if (active) setPack({ locale: lang, cards: mod.cards });
      })
      .catch(() => {
        if (active) setLost(true);
      });
    return () => {
      active = false;
    };
  }, [game.locale]);
  const { locale } = game,
    dict = words[locale],
    deck = pack?.locale === locale ? pack.cards : undefined;
  const wait = Number(game.id.slice(-2)) <= 3 && locale !== 'en' && !deck && !lost;
  function clear() {
    try {
      localStorage.removeItem(storage);
    } catch {}
    setRecent([]);
  }
  return (
    <div lang={locale}>
      <div className={css.controls}>
        <a href={target(today, locale)}>{dict.daily} ↗</a>
        <button
          onClick={() => {
            const section = document.getElementById('collection');
            section?.querySelector('h2')?.focus({ preventScroll: true });
            section?.scrollIntoView({ block: 'start' });
          }}
        >
          {dict.browse} ↓
        </button>
        <select
          aria-label={dict.lang}
          value={locale}
          onChange={(e) => location.assign(target(game.id, language(e.target.value), game.guest))}
        >
          {Object.entries(languages).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className={css.notice}>
        {dict.prompt} {locale !== 'en' && (lost ? 'English' : dict.edition)}
      </div>
      <fieldset className={css.wrap} disabled={!ready || wait}>
        <Round
          canPlay={ready && !wait}
          key={keyFor(game)}
          game={game}
          deck={deck}
          onFinish={setRecent}
        />
      </fieldset>
      <Directory locale={locale} deck={deck} recent={recent} clear={clear} />
    </div>
  );
}
