/**
 * Types for reading the grid bottlenecks enyo core announced for the site —
 * see `EnergyAppGridBottleneck` (`useGridBottlenecks()`).
 *
 * The bottleneck itself ({@link EnyoGridBottleneck}) is defined next to the
 * data bus message that carries it, {@link EnyoDataBusGridOperatorGridBottleneckV1}.
 */

import type {
    EnyoDataBusGridOperatorGridBottleneckV1,
    EnyoGridBottleneck,
    EnyoGridOperatorLimitTypeEnum,
} from './enyo-data-bus-value.js';

/**
 * Narrows the bottlenecks `getGridBottlenecks()` returns. Every field is
 * optional; without a filter, every current and upcoming bottleneck is returned.
 */
export interface EnyoGridBottleneckFilter {
    /**
     * Only bottlenecks that have not ended by this time, ISO 8601. Defaults to
     * now — ended bottlenecks are never returned.
     */
    fromIso?: string;
    /** Only bottlenecks that start before this time, ISO 8601 — e.g. the end of the planning horizon. */
    untilIso?: string;
    /** Only consumption or only production bottlenecks. */
    direction?: EnyoGridOperatorLimitTypeEnum;
}

/** How a grid bottleneck changed, in an {@link EnyoGridBottleneckChangeEvent}. */
export enum EnyoGridBottleneckChangeTypeEnum {
    /** A bottleneck with a new ID was announced. */
    Announced = 'announced',
    /** A known bottleneck's window, severity, target or note changed. */
    Updated = 'updated',
    /** The grid operator lifted the bottleneck (`active: false`). */
    Disabled = 'disabled',
}

/** Passed to the listener of `onGridBottleneckChanged()`. */
export interface EnyoGridBottleneckChangeEvent {
    /** What happened to the bottleneck. */
    type: EnyoGridBottleneckChangeTypeEnum;
    /** The bottleneck as it now stands; for {@link EnyoGridBottleneckChangeTypeEnum.Disabled}, as it stood when lifted. */
    bottleneck: EnyoGridBottleneck;
    /** The data bus message the change came with, for correlation. */
    message: EnyoDataBusGridOperatorGridBottleneckV1;
}
