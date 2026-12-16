'use client';
import { useEffect, useState, useRef } from 'react';
import { useEdition } from '@/components/localized/Edition';
import { LANGUAGES, signInPath } from '@/lib/i18n';
import config from '@/data/community-config.json';
import { guideDraftRevision, readGuideDraft, writeGuideDraft } from '@/lib/guide-drafts';
type Comment = { id: string; body: string; name: string | null; created_at: string };
declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: Record<string, unknown>) => string;
      remove: (id: string) => void;
      reset: (id: string) => void;
    };
  }
}
type GuideRef = { id: string; slug: string };

export default function GuideCommunity(props: GuideRef) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const sync = () => setOpen(location.hash === '#discussion');
    sync();
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);
  return config.enabled && open ? <Discussion {...props} /> : null;
}

function Discussion({ id, slug }: GuideRef) {
  const { locale } = useEdition();
  const [items, setItems] = useState<Comment[]>([]),
    [signed, setSigned] = useState<boolean | null>(null),
    [count, setCount] = useState(0),
    [liked, setLiked] = useState(false),
    [voting, setVoting] = useState(false),
    [body, setBody] = useState(''),
    [status, setStatus] = useState(''),
    [token, setToken] = useState(''),
    [key, setKey] = useState('');
  const [draftLoaded, setDraftLoaded] = useState(false),
    [draftError, setDraftError] = useState(''),
    [submitting, setSubmitting] = useState(false),
    [retry, setRetry] = useState(0),
    [dataRetry, setDataRetry] = useState(0);
  const [apiState, setApiState] = useState<'idle' | 'loading' | 'ready' | 'error' | 'unlisted'>(
      'idle',
    ),
    [spamError, setSpamError] = useState(false),
    [spamStatus, setSpamStatus] = useState('');
  const edits = useRef(0);
  const box = useRef<HTMLDivElement>(null),
    widget = useRef<string | undefined>(undefined);
  useEffect(() => {
    document.getElementById('discussion')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    try {
      setBody(readGuideDraft(localStorage, id));
    } catch {
      setDraftError('Local drafts are unavailable. Copy your text before leaving this page.');
    } finally {
      setDraftLoaded(true);
    }
  }, [id]);
  useEffect(() => {
    setApiState('loading');
    let live = true;
    const session = fetch('/api/me').then((r) =>
      r.ok ? true : r.status === 401 ? false : Promise.reject(),
    );
    const discussion = fetch('/api/community?guide=' + encodeURIComponent(id)).then(async (r) => {
      if (r.status === 400) return null;
      if (!r.ok) throw Error('Discussion unavailable.');
      const data = await r.json();
      if (!Array.isArray(data?.items)) throw Error('Missing discussion items.');
      return data.items as Comment[];
    });
    void Promise.allSettled([
      discussion,
      fetch('/api/reactions/' + encodeURIComponent(id)).then((r) =>
        r.ok ? r.json() : Promise.reject(),
      ),
      session,
      Promise.all([session, discussion]).then(async ([signedIn, comments]) => {
        if (!signedIn || !comments || !live) return '';
        const response = await fetch('/api/config');
        if (!response.ok) throw Error('Community configuration unavailable.');
        return (await response.json()).turnstileSiteKey;
      }),
    ]).then(([comments, reactions, me, settings]) => {
      if (!live) return;
      if (comments.status === 'fulfilled') {
        if (comments.value === null) {
          setApiState('unlisted');
          setSigned(null);
          setKey('');
          setStatus('');
          return;
        }
        setItems(comments.value);
      }
      if (reactions.status === 'fulfilled') {
        setCount(reactions.value.count);
        setLiked(reactions.value.mine === true);
      }
      setSigned(me.status === 'fulfilled' ? me.value : null);
      setKey(settings.status === 'fulfilled' ? settings.value : '');
      const ok = [comments, reactions, me, settings].every((r) => r.status === 'fulfilled');
      setApiState(ok ? 'ready' : 'error');
      if (!ok)
        setStatus(
          'Some community features are temporarily unavailable. Retry below; your draft stays in this browser.',
        );
      else if (dataRetry > 0) setStatus('Community reconnected. Your text is still here.');
    });
    return () => {
      live = false;
    };
  }, [id, dataRetry]);
  useEffect(() => {
    if (!signed || !key || !box.current) return;
    let tries = 0,
      removed = false;
    function render() {
      if (removed || !box.current) return;
      if (window.turnstile) {
        try {
          widget.current = window.turnstile.render(box.current, {
            sitekey: key,
            size: 'compact',
            callback: (value: string) => {
              setToken(value);
              setSpamError(false);
              setSpamStatus('Anti-spam check completed.');
            },
            'expired-callback': () => setToken(''),
            'error-callback': () => {
              setToken('');
              setSpamError(true);
              setSpamStatus(
                'The anti-spam check could not load. Retry the check, or return later. Your draft stays in this browser.',
              );
            },
          });
        } catch {
          setSpamError(true);
          setSpamStatus('The anti-spam check could not start. Retry the check or return later.');
        }
        return;
      }
      if (++tries < 40) setTimeout(render, 250);
      else {
        setSpamError(true);
        setSpamStatus('The anti-spam check could not load. Retry the check, or return later.');
      }
    }
    if (!document.getElementById('ke-turnstile')) {
      const script = document.createElement('script');
      script.id = 'ke-turnstile';
      script.async = true;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      document.head.append(script);
    }
    render();
    return () => {
      removed = true;
      try {
        if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      } catch {}
      widget.current = undefined;
    };
  }, [signed, key, retry]);
  async function helpful() {
    if (voting) return;
    setVoting(true);
    try {
      const r = await fetch('/api/reactions/' + encodeURIComponent(id), {
        method: liked ? 'DELETE' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!r.ok)
        throw Error(
          r.status === 401
            ? 'Sign in to mark a guide helpful.'
            : 'The reaction could not be saved.',
        );
      setLiked(!liked);
      setCount((n) => Math.max(0, n + (liked ? -1 : 1)));
      setStatus(liked ? 'Helpful mark removed.' : 'Marked helpful.');
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setVoting(false);
    }
  }
  return (
    <section className="guide-discussion no-print" id="discussion">
      <p className="eyebrow">Questions & useful updates</p>
      <h2>What would help your trip?</h2>
      {apiState === 'error' || apiState === 'unlisted' ? (
        <button type="button" className="action-button" onClick={() => setDataRetry((n) => n + 1)}>
          Retry community
        </button>
      ) : null}
      <button
        className="action-button"
        onClick={helpful}
        aria-pressed={liked}
        disabled={apiState !== 'ready' || voting}
      >
        {liked ? 'Marked helpful' : 'This helped me'}
        {apiState === 'ready' ? ` · ${count}` : ''}
      </button>
      {apiState === 'unlisted' && (
        <div>
          <p role="status">
            Questions and votes are not open on this guide yet. Copy your draft before leaving.
          </p>
          <a href="/community" className="button button-light">
            Ask the travel community
          </a>
        </div>
      )}
      {items.length > 0 && (
        <ol className="discussion-list">
          {items.map((c) => (
            <li key={c.id}>
              <p className="preserve-lines">{c.body}</p>
              <small>
                {c.name || 'Former traveler'} · {c.created_at.slice(0, 10)}
              </small>
              <a href={`/community/posts/${c.id}`}>Reply or report ↗</a>
            </li>
          ))}
        </ol>
      )}
      {!items.length && apiState !== 'unlisted' && (
        <p>
          {apiState === 'ready'
            ? 'No reviewed questions yet. Share a specific question or a dated correction.'
            : apiState === 'loading'
              ? 'Loading reviewed questions…'
              : 'Questions and updates appear here after review.'}
        </p>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!signed || !token || submitting) return;
          setSubmitting(true);
          const revision = edits.current;
          let savedAt: number | undefined;
          try {
            const draft = guideDraftRevision(localStorage, id);
            if (draft?.body === body) savedAt = draft.updatedAt;
          } catch {}
          try {
            const r = await fetch('/api/contributions', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ kind: 'comment', guideId: id, body, turnstileToken: token }),
            });
            const result = await r.json();
            if (!r.ok)
              throw Error(
                typeof result.error === 'string'
                  ? result.error
                  : result.error?.message || 'The comment could not be submitted.',
              );
            if (revision === edits.current) setBody('');
            // Another editor may have reopened this thread while the request was in flight.
            try {
              const draft = guideDraftRevision(localStorage, id);
              if (draft?.body === body && draft.updatedAt === savedAt)
                writeGuideDraft(localStorage, id, '');
            } catch {}
            setStatus('Received for review. Your comment will appear after moderation.');
          } catch (e) {
            setStatus((e as Error).message);
          } finally {
            setToken('');
            setSubmitting(false);
            if (widget.current) window.turnstile?.reset(widget.current);
          }
        }}
      >
        <div className="field">
          <label htmlFor="guide-comment">Your question or update</label>
          <textarea
            id="guide-comment"
            rows={5}
            required
            minLength={10}
            maxLength={5000}
            value={body}
            onChange={(e) => {
              edits.current++;
              setBody(e.target.value);
              try {
                writeGuideDraft(localStorage, id, e.target.value);
              } catch {
                setDraftError('Draft could not be saved here. Copy your text before signing in.');
              }
            }}
            disabled={!draftLoaded}
          />
        </div>
        {draftError ? <p role="alert">{draftError}</p> : null}
        <p className="map-notice">
          Include travel dates and the useful detail. Avoid personal documents, contact details or
          booking codes. Comments and edits require review.
        </p>
        <p className="map-notice">
          Up to 20 drafts stay on this browser for 7 days. An email link opened on another device
          cannot restore this draft.
        </p>
        {signed ? (
          <>
            <div ref={box} />
            <button className="button" type="submit" disabled={!token || submitting}>
              {submitting ? 'Sending…' : 'Send for review'}
            </button>
            {spamError ? (
              <button
                type="button"
                className="action-button"
                onClick={() => {
                  setToken('');
                  setSpamError(false);
                  setRetry((n) => n + 1);
                  setSpamStatus('Retrying the anti-spam check…');
                }}
              >
                Retry anti-spam check
              </button>
            ) : null}
            <p role="status">{spamStatus}</p>
          </>
        ) : signed === false ? (
          <a
            className="button button-light"
            href={signInPath(locale, { guideSlug: slug })}
            hrefLang={LANGUAGES[locale].tag}
            onClick={(e) => {
              try {
                writeGuideDraft(localStorage, id, body);
              } catch {
                e.preventDefault();
                setDraftError(
                  'Copy your text before leaving. This browser could not save the draft.',
                );
              }
            }}
          >
            Save draft & sign in with Google or email
          </a>
        ) : null}
        {signed === null && apiState !== 'unlisted' && (
          <p role="status">
            {apiState === 'idle'
              ? 'Start writing to see sign-in options.'
              : apiState === 'loading'
                ? 'Checking sign-in…'
                : 'Sign-in status is unavailable. Retry community before signing in or sending your draft.'}
          </p>
        )}
        {body ? (
          <button
            type="button"
            className="action-button"
            onClick={() => {
              if (!confirm('Discard this local draft?')) return;
              try {
                writeGuideDraft(localStorage, id, '');
                edits.current++;
                setBody('');
                setStatus('Draft discarded.');
              } catch {
                setStatus('Draft could not be removed from browser storage.');
              }
            }}
          >
            Discard draft
          </button>
        ) : null}
      </form>
      <p role="status">{status}</p>
    </section>
  );
}
