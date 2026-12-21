"use client";
import { useEffect, useState } from "react";

type State<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };
const pending = new Map<() => Promise<unknown>, Promise<unknown>>();
// Coalesce concurrent reads only. On route revisit, fetch current database content again.
function request<T>(loader: () => Promise<T>): Promise<T> {
  const existing = pending.get(loader);
  if (existing) return existing as Promise<T>;
  const p = loader().finally(()=>pending.delete(loader));
  pending.set(loader,p);
  return p;
}
export function usePublicData<T>(loader: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({status:"loading"});
  const [attempt, setAttempt] = useState(0);
  useEffect(()=>{
    let current = true;
    request(loader).then(data=>{if(current)setState({status:"ready",data});},()=>{if(current)setState({status:"error"});});
    return ()=>{current=false;};
  },[loader,attempt]);
  return {state,retry:()=>{setState({status:"loading"});setAttempt(n=>n+1);}};
}
