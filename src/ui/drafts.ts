import type {Basis,Seven} from "../domain/target.ts";

const DRAFT_PREFIX="pandai-autosave:";
const LAST_IEM_KEY="pandai-last-iem";

export function saveDraftTuning(id:string|null,controls:Seven,b:Basis,storage:Storage=localStorage){
 if(!id)return;
 try{storage.setItem(DRAFT_PREFIX+id,JSON.stringify({basis:b.version,controls:[...controls]}))}catch{}
}

export function loadDraftTuning(id:string,b:Basis,storage:Storage=localStorage):Seven|null{
 try{
  const raw=storage.getItem(DRAFT_PREFIX+id);if(!raw)return null;
  const parsed=JSON.parse(raw);
  if(parsed?.basis!==b.version||!Array.isArray(parsed.controls)||parsed.controls.length!==7)return null;
  if(!parsed.controls.every((x:unknown)=>typeof x==="number"&&Number.isFinite(x)))return null;
  return parsed.controls as Seven;
 }catch{return null}
}

export function clearDraftTuning(id:string|null,storage:Storage=localStorage){
 if(!id)return;
 try{storage.removeItem(DRAFT_PREFIX+id)}catch{}
}

export function saveLastIem(id:string|null,storage:Storage=localStorage){
 try{if(id)storage.setItem(LAST_IEM_KEY,id);else storage.removeItem(LAST_IEM_KEY)}catch{}
}

export function loadLastIem(storage:Storage=localStorage):string|null{
 try{return storage.getItem(LAST_IEM_KEY)}catch{return null}
}
