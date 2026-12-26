# Pandai EQ · Indeks seni bina

**Fasa reka bentuk. Baseline research PARTIAL.** [Ringkasan](01_Architecture_Executive_Summary.md) · [Spesifikasi bersepadu dan ledger](29_Pandai_EQ_Complete_Technical_Specification.md) · [Penyelidikan asal](../research/README.md)

## Dokumen normatif dan keputusan

- [01 Architecture Executive Summary](01_Architecture_Executive_Summary.md)
- [02 Research Baseline and Evidence Audit](02_Research_Baseline_and_Evidence_Audit.md)
- [03 Scientific Architecture](03_Scientific_Architecture.md)
- [04 Mathematical Model](04_Mathematical_Model.md)
- [05 IEM Reference Registry](05_IEM_Reference_Registry.md)
- [06 Measurement Engine](06_Measurement_Engine.md)
- [07 Neutral Correction Engine](07_Neutral_Correction_Engine.md)
- [08 Personal Calibration Engine](08_Personal_Calibration_Engine.md)
- [09 Unified Perceptual Control Engine](09_Unified_Perceptual_Control_Engine.md)
- [10 Calibration Aware Interaction Engine](10_Calibration_Aware_Interaction_Engine.md)
- [11 Smart Listening Engine](11_Smart_Listening_Engine.md)
- [12 Unified PEQ Optimization Engine](12_Unified_PEQ_Optimization_Engine.md)
- [13 Canonical Filter Representation](13_Canonical_Filter_Representation.md)
- [14 Real Time Audio Engine](14_Real_Time_Audio_Engine.md)
- [15 Headroom and Safety Architecture](15_Headroom_and_Safety_Architecture.md)
- [16 Global Preference Engine](16_Global_Preference_Engine.md)
- [17 PEQ Export Architecture](17_PEQ_Export_Architecture.md)
- [18 Software Architecture](18_Software_Architecture.md)
- [19 Data and Persistence Architecture](19_Data_and_Persistence_Architecture.md)
- [20 Application Workflow](20_Application_Workflow.md)
- [21 UI UX Architecture](21_UI_UX_Architecture.md)
- [22 Performance Architecture](22_Performance_Architecture.md)
- [23 Testing and Validation Architecture](23_Testing_and_Validation_Architecture.md)
- [24 Risk and Failure Mode Analysis](24_Risk_and_Failure_Mode_Analysis.md)
- [25 Implementation Roadmap](25_Implementation_Roadmap.md)
- [26 Implementation Readiness Assessment](26_Implementation_Readiness_Assessment.md)
- [27 Requirements Traceability Matrix](27_Requirements_Traceability_Matrix.csv)
- [28 Architecture Decision Register](28_Architecture_Decision_Register.csv)
- [29 Pandai EQ Complete Technical Specification](29_Pandai_EQ_Complete_Technical_Specification.md)

## Bahan pembangunan

- [19 rajah Mermaid](diagrams/flows.md) · [34 ADR](adr/README.md) · [TypeScript wire models](schemas/domain.ts) · [Pseudocode](pseudocode/pipeline.md)
- [Kernel numerik](reference_implementations/target.mjs) · [Vektor TargetBundle](reference_implementations/bundle.mjs) · [Reproduksi](benchmarks/README.md) · [Keputusan dense](benchmarks/dense.csv)
- [Core](tests/core.mjs) · [Portable](tests/portable.mjs) · [Bundle](tests/bundle.mjs) · [Squiglink](tests/squig.mjs) · [Browser](tests/browser.py) · [Integriti](tests/check.py)

Nombor laporan dalam folder ini merujuk architecture kecuali ditandakan research. S/N dikekalkan, A merujuk audit tambahan, D kepada ADR, R kepada requirement, U kepada acceptance test, G kepada gate kajian dan F kepada failure mode. Baca 29 dahulu, kemudian 04, 13, 16, 17 dan 19 untuk implementasi target.
