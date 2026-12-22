"use client";

import Image from "next/image";
import { useState } from "react";
import { loadTeam } from "@/lib/supabase/sections";
import { usePublicData } from "@/lib/supabase/use-public-data";
import { isCatalogMediaUrl } from "@/lib/catalog-media";
import { DataStatus } from "../data/DataStatus";

export function TeamCarousel() {
  const { state, retry } = usePublicData(loadTeam);
  if (state.status !== "ready")
    return <DataStatus status={state.status} retry={retry} label="team members" />;
  if (!state.data.length)
    return <DataStatus status="empty" retry={retry} label="team members" />;
  return <Carousel team={state.data.map(row => ({
    id: row.id,
    name: row.name,
    role: row.position,
    photo: row.photo_src && isCatalogMediaUrl(row.photo_src) ? row.photo_src : "",
    bio: row.bio ?? "",
  }))} />;
}
function Carousel({team}:{team:{id:string;name:string;role:string;photo:string;bio:string}[]}) {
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
          <article className="rg-team-card" key={member.id}>
            {member.photo&&<Image src={member.photo} width={400} height={400} alt={member.name} />}
            <h3>{member.name}</h3>
            <strong>{member.role}</strong>
            <p>{member.bio}</p>
          </article>
        ))}
      </div>
      <div className="rg-team-controls">
        <button className="rg-team-arrow" type="button" aria-label="Previous team member" onClick={() => move(-1)}>‹</button>
        {team.map((member, index) => <button key={member.id} className="rg-team-dot" type="button" aria-label={`Show ${member.name}`} aria-pressed={first === index} onClick={() => setFirst(index)} />)}
        <button className="rg-team-arrow" type="button" aria-label="Next team member" onClick={() => move(1)}>›</button>
      </div>
      <span className="sr-only" aria-live="polite">Showing team members starting with {team[first].name}.</span>
    </div>
  );
}
