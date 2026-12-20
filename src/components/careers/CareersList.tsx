'use client';
import { useState } from 'react';
type Job = { title: string; category: string; type: string; href: string; image: string };
export function CareersList({jobs}: {jobs: Job[]}) {
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('');
  const [type,setType] = useState('');
  const filtered = jobs.filter(job => `${job.title} ${job.category} ${job.type}`.toLowerCase().includes(query.trim().toLowerCase()) && (!category || job.category === category) && (!type || job.type === type));
  return <section className="rg-careers-list" aria-label="Job openings">
    <div className="rg-careers-filters">
      <label className="rg-careers-search"><input type="search" aria-label="Search jobs" placeholder="Search" value={query} onChange={e=>setQuery(e.target.value)}/><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg></label>
      <select aria-label="Job category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All Job Category</option>{Array.from(new Set(jobs.map(j=>j.category))).map(c=><option key={c}>{c}</option>)}</select>
      <select aria-label="Job type" value={type} onChange={e=>setType(e.target.value)}><option value="">All Job Type</option>{Array.from(new Set(jobs.map(j=>j.type))).map(t=><option key={t}>{t}</option>)}</select>
    </div>
    <div aria-live="polite">{filtered.length ? filtered.map(job=><article className="rg-careers-job" key={job.href}><a className="rg-careers-job-title" href={job.href}><img src={job.image} alt="" width={40} height={40}/><strong>{job.title}</strong></a><div className="rg-careers-job-meta"><span>{job.category}</span><a href={job.href}>More Details →</a></div></article>) : <p>No matching job openings.</p>}</div>
  </section>;
}
