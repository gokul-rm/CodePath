import React, { useState } from 'react'
import { CodeXml, CheckCircle2 } from 'lucide-react'
import { analyse } from '../utils/complexity.js'

export const localTime = (at, zone) =>
  new Date(at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: zone || undefined,
  })

function Estimate({ value }) {
  return (
    <div className="estimate">
      <div className="estimates">
        <span>
          Time <b>{value.time}</b>
        </span>
        <span>
          Extra space <b>{value.space}</b>
        </span>
      </div>
      <small>{value.reason}</small>
    </div>
  )
}

export function SubmissionReview({ coach: c, openSpace }) {
  const [source, setSource] = useState('')
  const [estimate, setEstimate] = useState(null)
  const verified = Object.entries(c.verified).sort((a, b) => b[1].at - a[1].at)
  return (
    <section className="panel solutionReview">
      <div className="between wraprow">
        <h2>
          <CodeXml size={18} /> Solution review
        </h2>
        {c.extension && (
          <label className="autoToggle">
            <input
              type="checkbox"
              disabled={c.syncing}
              checked={c.privateCheck}
              onChange={(e) => c.autoReview(e.target.checked)}
            />{' '}
            Auto-review
          </label>
        )}
      </div>
      <p>
        {c.extension
          ? 'Enable Auto-review to read your own accepted solutions for questions opened here. Sign in to LeetCode in this browser. Code stays in memory. Only the results are saved.'
          : 'For automatic code analysis, open the CodePath extension and enable Auto-review. You can also check a solution here.'}
      </p>
      {c.privateCheck && c.reviewMessage && (
        <p role="status" className="reviewHint">
          {c.reviewMessage}
        </p>
      )}
      {verified.map(([slug, done]) => {
        const hit = c.ev.events.find(
          (e) => e.slug === slug && e.ok && e.at >= done.at && e.at <= c.now,
        )
        const review = hit?.review
        return (
          <article key={slug} className="reviewRecord">
            <div className="between wraprow">
              <strong>{c.ev.known.get(slug)?.title || slug}</strong>
              <small className="acMark">
                <CheckCircle2 size={14} /> Accepted {localTime(done.at, c.feed?.zone)}
              </small>
            </div>
            {hit?.at > done.at && (
              <small>Latest acceptance {localTime(hit.at, c.feed?.zone)}</small>
            )}
            {hit?.id && (
              <a
                target="_blank"
                rel="noreferrer"
                href={'https://leetcode.com/problems/' + slug + '/submissions/' + hit.id + '/'}
              >
                View submission
              </a>
            )}
            {review && (
              <>
                <p>
                  {[
                    review.language,
                    review.runtime && 'Runtime ' + review.runtime,
                    review.memory && 'Memory ' + review.memory,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <Estimate value={review} />
              </>
            )}
            {!review && c.privateCheck && (
              <small>Waiting for access to the latest accepted code.</small>
            )}
          </article>
        )
      })}
      <details
        onToggle={(e) => {
          if (!e.currentTarget.open) {
            setSource('')
            setEstimate(null)
          }
        }}
      >
        <summary>Check code locally</summary>
        <p>
          Paste a single function. Closing this section clears it. This check cannot mark a problem
          solved.
        </p>
        <textarea
          aria-label="Solution code"
          spellCheck={false}
          maxLength={60000}
          rows={7}
          value={source}
          placeholder="Paste Java, Python, C++, C#, C or JavaScript here"
          onChange={(e) => {
            setSource(e.target.value)
            setEstimate(null)
          }}
        />
        <button
          className="soft"
          disabled={!source.trim()}
          onClick={() => setEstimate(analyse(source))}
        >
          Estimate complexity
        </button>
        <button className="soft" disabled={!source.trim()} onClick={() => openSpace(source)}>Open in Code Space</button>
        {estimate && <Estimate value={estimate} />}
      </details>
      <small>
        Big-O estimates use common code patterns. Check loop bounds, helper calls and library costs.
      </small>
    </section>
  )
}
