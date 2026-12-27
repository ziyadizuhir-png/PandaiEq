# Interaction diagrams
~~~mermaid
flowchart TD
 T[Tune] --> I[My IEMs]
 T --> S[My Sound]
 I --> P[Import and rig review]
 P -->|Matching attested| T
 P -->|Unknown or mismatch| E[Block and review]
 T --> F[Joint offline draft]
 T --> L[Listening simulation]
 T --> C[Calibration prep]
 C --> X[Sweep cursor]
 X --> M[Marker review]
 M --> R[Refinement]
 R --> Q[Repeat and reseat]
 Q --> V[Music validation blocked]
 V --> Z[Unconfirmed C zero]
 Z --> T
 S --> J[Manual target revisions]
 J --> O[TXT CSV JSON]
 J --> I
~~~
~~~mermaid
stateDiagram-v2
 [*] --> Paused
 Paused --> Guided : explicit cursor start
 Guided --> Paused : STOP mark or page change
 Paused --> Manual : choose manual
 Manual --> Paused : STOP
 Paused --> Review : marker
 Review --> Refine : peak or dip
 Refine --> Repeat : ordered bracket
 Repeat --> Music : simulation only
 Music --> Unconfirmed : no audio
 Unconfirmed --> [*] : discard
~~~
