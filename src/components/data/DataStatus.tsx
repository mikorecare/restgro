"use client";
export function DataStatus({status,retry,label}:{status:"loading"|"error"|"empty";retry:()=>void;label:string}) {
  return <p role="status" className="rg-intro" style={{padding:"1rem"}}>{status==="loading" ? `Loading ${label}…` : status==="empty" ? `No published ${label} yet.` : <>Unable to load {label}. <button type="button" className="rg-btn blue" onClick={retry}>Try again</button></>}</p>;
}
