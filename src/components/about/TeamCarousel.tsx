"use client";

import Image from "next/image";
import { useState } from "react";
import team from "@/content/data/team.json";

export function TeamCarousel() {
  const [first, setFirst] = useState(0);
  if (!team.length) return null;
  const move = (n: number) => setFirst(i => (i + n + team.length) % team.length);
  const visible = Array.from({ length: Math.min(4, team.length) }, (_, i) => team[(first + i) % team.length]);
  return (
    <div className="rg-team-carousel rg-wide" role="region" aria-roledescription="carousel" aria-label="RestGro team members"
      onKeyDown={e => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowRight" ? 1 : -1);
        }
      }}>
      <div className="rg-team-grid">
        {visible.map(member => (
          <article className="rg-team-card" key={member.name}>
            <Image src={member.photo} width={400} height={400} alt={member.name} />
            <h3>{member.name}</h3>
            <strong>{member.role}</strong>
            <p>{member.bio}</p>
          </article>
        ))}
      </div>
      <div className="rg-team-controls">
        <button className="rg-team-arrow" type="button" aria-label="Previous team member" onClick={() => move(-1)}>‹</button>
        {team.map((member, index) => <button key={member.name} className="rg-team-dot" type="button" aria-label={`Show ${member.name}`} aria-pressed={first === index} onClick={() => setFirst(index)} />)}
        <button className="rg-team-arrow" type="button" aria-label="Next team member" onClick={() => move(1)}>›</button>
      </div>
      <span className="sr-only" aria-live="polite">Showing team members starting with {team[first].name}.</span>
    </div>
  );
}
