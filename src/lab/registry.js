import { lazy } from 'react';
import { StridePreview } from '../components/diagrams/StrideExperiment';
import { PipelinePreview } from '../components/diagrams/PipelineDiagram';
import { ArenaPreview } from '../components/diagrams/BackwardStepper';
import { SchedulerPreview } from '../components/diagrams/SchedulerSim';
import { ScanPreview } from '../components/diagrams/ScanStepper';
import { BlurPreview } from '../components/diagrams/SeparableBlur';
import { ScribePreview } from '../components/diagrams/ScribeExtraction';

// One entry per slug in src/content/lab.js: the page body, and a small static
// preview for the Lab index and the homepage.
export const labPages = {
    scheduler: lazy(() => import('./Scheduler')),
    stride: lazy(() => import('./Stride')),
    scan: lazy(() => import('./Scan')),
    'attention-backward': lazy(() => import('./AttentionBackward')),
    'two-queues': lazy(() => import('./TwoQueues')),
    separable: lazy(() => import('./Separable')),
    extraction: lazy(() => import('./Extraction')),
};

export const labPreviews = {
    scheduler: SchedulerPreview,
    stride: StridePreview,
    scan: ScanPreview,
    'attention-backward': ArenaPreview,
    'two-queues': PipelinePreview,
    separable: BlurPreview,
    extraction: ScribePreview,
};
