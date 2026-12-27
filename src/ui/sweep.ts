import {estimateShape,pairMarkers} from "../domain/calibration.ts";
import type {SweepMarker} from "../domain/calibration.ts";

export function formatSweepSource(
 neutral:boolean,
 realized:{bank:readonly unknown[];fs:number;feasible:boolean}|null,
 playerFs:number
){
 if(neutral)return "Sumber: Neutral (tanpa EQ Tune)";
 if(!realized||!realized.feasible)return "Sumber: Tiada fit EQ aktif — kira draf EQ atau pilih Neutral";
 if(realized.fs!==playerFs)return `Sumber: Fit ${realized.fs} Hz ≠ audio ${playerFs} Hz — fit semula diperlukan`;
 return `Sumber: EQ Tune aktif · ${realized.bank.length} filter · ${realized.fs} Hz`;
}

export function formatLiveBracket(markers:readonly SweepMarker[],selectedId:string|null,fs:number){
 const center=markers.find(m=>m.id===selectedId&&(m.kind==="Peak"||m.kind==="Dip"||m.kind==="Peak center"))
  ??markers.filter(m=>m.kind==="Peak"||m.kind==="Dip"||m.kind==="Peak center").at(-1);
 if(!center)return "Tandakan Start · Center · End untuk anggaran Q langsung.";
 const {lo,hi}=pairMarkers(markers,center);
 if(!lo||!hi)return `${center.kind} @ ${center.f} Hz · tandakan ${!lo?"Start (< "+center.f+" Hz)":""}${!lo&&!hi?" & ":""}${!hi?"End (> "+center.f+" Hz)":""}`;
 try{
  const kind=center.kind==="Dip"?"Dip":"Peak";
  const est=estimateShape([{lo:lo.f,center:center.f,hi:hi.f,cut:kind==="Dip"?0:-.5,reseated:false}],kind,fs);
  return kind==="Dip"
   ? `Dip ${lo.f}–${center.f}–${hi.f} Hz · tiada boost automatik`
   : `Peak ${lo.f}–${center.f}–${hi.f} Hz · Q ≈ ${est.shape?.kind==="PK"?est.shape.q.toFixed(2):"—"}`;
 }catch{
  return `${center.kind} @ ${center.f} Hz · semak urutan Start < Center < End`;
 }
}

// Double-EQ guard: a marker is only a correction on top of the fit that was audible when it was marked.
export function markerBlock(m:{path:"tuned"|"neutral";fit:string|null},currentFit:string|null):string|null{
 if(m.path==="neutral")return"Marker dari laluan Neutral ialah ciri asal IEM yang fit sudah cuba betulkan; menggunakannya akan jadi EQ berganda. Ulang sweep dengan EQ Tune.";
 if(!m.fit||m.fit!==currentFit)return"Marker dibuat pada fit lain (Tune sudah berubah). Ulang sweep dengan EQ Tune semasa.";
 return null;
}
