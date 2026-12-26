// Wire v1. UUID identifies immutable revision. Dates ISO UTC. SHA-256 lowercase hex.
// No NaN or Infinity. Tuple endpoints inclusive unless range rules say otherwise.
export type ID=string
type Hash=string
type Channel="linked"|"L"|"R"
type Span=[number,number]
type Six=[number,number,number,number,number,number] // delta dB/oct then five dB
type Quality="unknown"|"inconsistent"|"repeatable"|"heldOut"
interface RecordV1 {schema:1; id:ID; parent?:ID; at:string}
export interface EvidenceReference extends RecordV1 {claim:string; url:string; status:string; artifact?:string}
export interface Rig {family:string; fixture:string; calibration:string; compensation:"raw"|"compensated"; baselineHash?:Hash}
export interface FrequencyResponse extends RecordV1 {hz:number[]; db:number[]; channel:Channel; source:string; hash:Hash; rawBlob?:ID; rights:"private"|"allowed"|"unknown"}
export interface MeasurementTransform extends RecordV1 {inputHash:Hash; outputHash:Hash; op:"anchor"|"logInterp"|"smooth"|"compensate"|"tilt"|"shelf"; algorithm:string; params:Record<string,string|number>}
export interface MeasurementUncertainty extends RecordV1 {curve:ID; ranges:{hz:Span; sdDb?:number; madDb?:number; usable:boolean; reason:string}[]; reseats:ID[]}
interface Fit {unit:string; tips:string; depth:string; seal:"ok"|"leak"|"unknown"; firmware:string; mode:string; route:string}
export interface IEMProfile extends RecordV1 {model:string; fit:Fit; measurements:ID[]; activePreset?:ID; target?:ID}
export interface MeasurementProfile extends RecordV1 {iem:ID; fit:Fit; rig:Rig|null; curves:ID[]; transforms:ID[]; uncertainty:ID[]; validHz:Span[]; provenance:string}
export interface ReferenceProfile extends RecordV1 {name:string; revision:string; curve:ID; hash:Hash; source:string; rig:Rig|null; transforms:ID[]; tiltDbOct:number|null; bass:{fcHz:number; gainDb:number; S:number; convention:string}|"none"|null; coverageHz:Span; uncertainty:ID; rights:string; evidence:ID[]; status:"candidate"|"proxy"|"unknown"; compatibleRigHashes:Hash[]}
export interface CalibrationSession extends RecordV1 {measurement:ID; reference:ID; fit:Fit; baselineHash:Hash; channel:Channel; stimulus:string; bracketsHz:[number,number,number][]; trials:ID[]; state:"draft"|"cancelled"|"confirmed"|"rejected"}
export interface CalibrationMap extends RecordV1 {iem:ID; measurement:ID; reference:ID; fit:Fit; session:ID; baselineHash:Hash; entries:{key:ID; channel:Channel; LHz:number; THz:number; HHz:number; bandwidthHz:number; q:number; gainDb:number; repeatMadOct:number; confidence:Quality; musicValidated:boolean; enabled:boolean}[]}
type Shape={kind:"PK"; q:number}|{kind:"LS"|"HS"; S:number}
export interface TonalControlDefinition extends RecordV1 {name:"Tilt"|"Bass"|"Warmth"|"Vocals"|"Clarity"|"Air"; shape:Shape|{kind:"slope"}; fcHz:number; unit:"dB"|"dB/oct"; range:Span; step:number; initial:number; designHz:48000; convention:string}
export interface TonalControlState extends RecordV1 {reference:ID; basis:Hash; delta:Six; seedTarget?:ID}
export interface PreferenceObservation extends RecordV1 {iem:ID; deviceGroup:ID; session:ID; measurement:ID; reference:ID; controls:ID; delta:Six; basis:Hash; fit:Fit; quality:Quality; eligible:boolean; consent:boolean; reason:string}
export interface PreferenceProfile extends RecordV1 {revision:string; reference:ID; basis:Hash; observations:ID[]; method:"manual"|"median"|"mean"|"weighted"; theta:Six; mad:Six|null; quality:Quality; holdouts:ID[]; autoApply:false}
export interface PersonalTarget extends RecordV1 {profile:ID; reference:ID; rig:Rig; basis:Hash; designHz:48000; coverageHz:Span; anchor:"reference-1k"; offsetDb:number; preference:ID; total:ID; included:["reference","preference"]; confidence:Quality; supportingSessions:ID[]; provenance:string; version:string}
export interface TargetBundle {schema:1; target:PersonalTarget; profile:PreferenceProfile; reference:ReferenceProfile; transforms:MeasurementTransform[]; uncertainty:MeasurementUncertainty[]; definitions:TonalControlDefinition[]; curves:FrequencyResponse[]; evidence:EvidenceReference[]; curveTextHash:Hash; dependencies:Hash[]}
export interface ListeningSession extends RecordV1 {iem:ID; controls:ID; preset:ID; segment?:ID; mode:"training"|"blind"|"review"; orderSeed:string; events:{atMs:number; action:string; revision:number}[]; outcome:"cancelled"|"complete"|"invalid"; acceptanceHash?:Hash}
export interface MusicTrack extends RecordV1 {hash:Hash; sampleRateHz:number; channels:1|2; frames:number; decoder:string; mime:string}
export interface AudioFeatures extends RecordV1 {track:ID; pipeline:Hash; fft:4096; hop:1024; meanPower:number[]; startFrame:number; endExclusive:number; peak:number; crestDb:number}
export interface ListeningSegment extends RecordV1 {track:ID; startFrame:number; endExclusive:number; fadeFrames:number; responseHashes:[Hash,Hash]; scoreDb?:number; reasons:string[]; manual:boolean; locked:boolean}
interface Limits {min:number; max:number; step:number; origin:number}
export interface ExportProfile extends RecordV1 {app:string; build:string; mode:string; sampleRateHz:number; kinds:("PK"|"LS"|"HS")[]; slots:number; channels:Channel[]; fcHz:Limits; gainDb:Limits; q?:Limits; slope?:Limits; fixedS?:number; preampDb?:Limits; convention:string; verified:boolean; evidence:ID[]}
export type PEQFilter=RecordV1 & Shape & {fcHz:number; gainDb:number; sampleRateHz:number; channel:Channel; enabled:boolean; convention:"RBJ-1"; quantizer:ID}
export interface EQPreset extends RecordV1 {iem:ID; measurement:ID; target:ID; calibration?:ID; filters:PEQFilter[]; destination:ID; preampDb:number; fsHz:number; hash:Hash; validation:ID[]}
export interface OptimizationRequest extends RecordV1 {revision:number; key:Hash; measurement:ID; reference:ID; target:ID; calibration?:ID; controls:ID; destination:ID; fsHz:number; budget:number; policy:Hash; previous?:ID}
export interface OptimizationResult extends RecordV1 {request:ID; revision:number; key:Hash; ideal:ID; continuous:PEQFilter[]; quantized:PEQFilter[]; evaluations:number; runtimeMs:number; termination:"tolerance"|"budget"|"cancelled"|"fault"; feasible:boolean; validation:ID[]}
export interface ValidationResult extends RecordV1 {subjectHash:Hash; test:string; result:"pass"|"fail"|"unknown"; wrmsDb?:number; rmsDb?:number; maxDb?:number; maxHz?:number; regions?:{hz:Span; maxDb:number}[]; upperDb?:number; boundaryDb?:number; calErrorDb?:number; peakGainDb?:number; poleRadius?:number; truePeakDbTP?:number; reason:string}
export type WorkerMessage={request:ID; revision:number; key:Hash} & ({kind:"start"; job:"parse"|"fit"|"rank"|"validate"|"features"; payload:ID; buffers:ArrayBuffer[]}|{kind:"cancel"}|{kind:"preview"|"final"; result:ID; buffers:ArrayBuffer[]}|{kind:"failed"; code:string})
