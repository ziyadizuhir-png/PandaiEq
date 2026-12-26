import type {Profile} from "../domain/target.ts";
import type {Measurement} from "../domain/fr.ts";
import type {FitResult} from "../dsp/optimizer.ts";
export type ListeningSession={id:string;at:string;iem:string;profileId:string;measurementHash:string;fit:string;notes:string;conditionOrder:readonly string[];reseat?:string;outcome:"notes-only"|"cancelled";qualified:false};
export type LocalRecord={schema:1;profile:Profile;measurement?:Measurement;result?:FitResult;notes:string;sessions:ListeningSession[]};
export class RevisionGuard<T>{
 private revision=0;private last:T|null=null;
 begin(){return ++this.revision}
 current(){return this.revision}
 commit(revision:number,value:T){if(revision!==this.revision)return false;this.last=structuredClone(value);return true}
 rollback(){this.revision++;return this.last===null?null:structuredClone(this.last)}
}
const openDB=()=>new Promise<IDBDatabase>((ok,fail)=>{
 const r=indexedDB.open("pandai-eq-personal",1);
 r.onupgradeneeded=()=>r.result.createObjectStore("snapshots");
 r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);r.onblocked=()=>fail(new Error("Close other tabs"));
});
export async function save(record:LocalRecord){
 const db=await openDB();try{await new Promise<void>((ok,fail)=>{
  const tx=db.transaction("snapshots","readwrite"),s=tx.objectStore("snapshots");
  // New immutable revision, plus active pointer in one transaction.
  s.add(record,record.profile.id);s.put(record.profile.id,"active");
  tx.oncomplete=()=>ok();tx.onerror=()=>fail(tx.error);tx.onabort=()=>fail(tx.error);
 })}finally{db.close()}
}
export async function readActive():Promise<unknown>{
 const db=await openDB();try{return await new Promise((ok,fail)=>{
  const tx=db.transaction("snapshots","readonly"),s=tx.objectStore("snapshots"),p=s.get("active");
  let value:unknown=null;p.onsuccess=()=>{if(p.result){const r=s.get(p.result);r.onsuccess=()=>value=r.result}};
  tx.oncomplete=()=>ok(value);tx.onerror=()=>fail(tx.error);tx.onabort=()=>fail(tx.error);
 })}finally{db.close()}
}
