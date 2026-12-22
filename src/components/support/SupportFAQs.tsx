"use client";

import { useState } from "react";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { loadFAQs, type FAQ } from "@/lib/supabase/editorial";
import { AnswerList } from "@/components/data/AnswerList";
import { DataStatus } from "@/components/data/DataStatus";
import { groupSupportFAQs, type SupportTopic } from "./groups";
import styles from "./support.module.css";

export function SupportFAQs() {
  const { state, retry } = usePublicData(loadFAQs);
  if (state.status !== "ready")
    return <section className={styles.status}><DataStatus status={state.status} retry={retry} label="FAQs" /></section>;
  return <Topics rows={state.data} retry={retry} />;
}

function Topics({ rows, retry }: { rows: FAQ[]; retry: () => void }) {
  const groups = groupSupportFAQs(rows);
  const [selected, select] = useState<SupportTopic>("common");
  const active = groups.find(group => group.key === selected) ?? groups[0];

  if (!active) return <section className={styles.status}><DataStatus status="empty" retry={retry} label="FAQs" /></section>;

  return (
    <section className={styles.content} aria-label="Frequently asked questions">
      <aside className={styles.topics}>
        <p className={styles.topicHeading}>FAQ topics</p>
        <div className={styles.topicButtons} role="group" aria-label="FAQ topics">
          {groups.map(group => (
            <button key={group.key} type="button"
              className={group.key === active.key ? styles.activeTopic : ""}
              aria-pressed={group.key === active.key}
              aria-controls="support-faq-answers"
              onClick={() => select(group.key)}>
              <span>{group.label}</span>
            </button>
          ))}
        </div>
        <label className={styles.mobileTopic}>
          FAQ topic
          <select value={active.key} onChange={e => select(e.target.value as SupportTopic)}>
            {groups.map(group => <option key={group.key} value={group.key}>{group.label}</option>)}
          </select>
        </label>
      </aside>
      <div id="support-faq-answers" className={styles.answers} key={active.key}>
        <h2>{active.label}</h2>
        {active.rows.map((row, i) => (
          <details key={row.id} className={styles.question} name="support-questions" open={i === 0}>
            <summary>{row.question}<span aria-hidden="true" /></summary>
            <div className={styles.answer}>
              <p>{row.answer}</p>
              {(row.extra_paragraphs ?? []).map((paragraph,index) => <p key={index}>{paragraph}</p>)}
              <AnswerList list={row.answer_list} />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
