import type {Rig} from '../../../src/domain/fr.ts'
import type {Six} from '../../../src/domain/target.ts'
export type Environment=Readonly<Rig & {
 schema:1; id:string; version:number; standard:string; simulator:string; pinna:string;
 database:string; procedure:string; operator:string; smoothing:string; level:string
}>
export type Session={environmentHash:string;fileHash:string;unit:string|null;revision:string|null;
 date:string|null;channel:'L'|'R'|'linked';tip:string|null;depthMm:number|null;seal:'ok'|'unknown'|'leak'}
export type Band={lo:number;hi:number;authority:'none'|'review';sdDb:number|null;source:string}
export type Anchor={environmentHash:string;referenceId:string;referenceHash:string;bands:readonly Band[]}
export type Sidecar={schema:1;revision:string;parent:string|null;source:Anchor;destination:Anchor;
 method:'six-v1';basis:'pilot-v1';controls:Six;alignment:'logHz-1000';coverageHz:[number,number];
 targetHash:string;format:'tsv'|'csv';autoApply:false;calibration:null}
