import type {EnyoGridBottleneck} from '../types/enyo-data-bus-value.js';
import type {EnyoGridBottleneckChangeEvent, EnyoGridBottleneckFilter} from '../types/enyo-grid-bottleneck.js';

/**
 * Read access to the grid bottlenecks the grid operator reported for the
 * site's region — current ones and the forecast.
 *
 * enyo core is the only source: it sends each bottleneck to the sites of the
 * affected region as a
 * {@link EnyoDataBusGridOperatorGridBottleneckV1} data bus message, and the
 * host keeps the ones still in force. This API answers "which bottlenecks are
 * there now and ahead?" without the app having to listen from startup and
 * replay every announce, update and disable itself. Apps cannot announce
 * bottlenecks; there is nothing to write.
 *
 * A bottleneck is a **soft** signal. The energy manager honours it only while
 * the owner enabled `EnergyManagerSettingEnum.GridOptimizedBehavior` — check
 * that setting with `useEnergyManager().getEnergyManagerSettings()` before acting.
 *
 * Requires the `GridBottlenecks` permission.
 *
 * @example
 * ```typescript
 * const bottlenecks = energyApp.useGridBottlenecks();
 *
 * // Plan the next 24 hours around every announced consumption bottleneck
 * const ahead = await bottlenecks.getGridBottlenecks({
 *     untilIso: new Date(Date.now() + 86_400_000).toISOString(),
 *     direction: EnyoGridOperatorLimitTypeEnum.Consumption,
 * });
 *
 * // Re-plan whenever one is announced, moved or lifted
 * const unsubscribe = bottlenecks.onGridBottleneckChanged(async () => {
 *     await replan();
 * });
 * ```
 */
export interface EnergyAppGridBottleneck {
    /**
     * Lists the bottlenecks currently in force for the site: announced, not
     * disabled and not yet ended — current ones (already started) and upcoming
     * ones (forecast), ordered by start.
     *
     * An empty list is the normal answer when the grid is not congested.
     *
     * Requires the `GridBottlenecks` permission.
     *
     * @param filter - Optional time range and direction; see {@link EnyoGridBottleneckFilter}.
     * @returns Promise resolving to the matching bottlenecks, earliest start first.
     *
     * @example
     * ```typescript
     * const current = (await bottlenecks.getGridBottlenecks())
     *     .filter((b) => Date.parse(b.startIso) <= Date.now());
     * ```
     */
    getGridBottlenecks(filter?: EnyoGridBottleneckFilter): Promise<EnyoGridBottleneck[]>;

    /**
     * Registers a listener invoked whenever core announces, updates or disables
     * a bottleneck for the site. Not invoked when a bottleneck simply reaches
     * its end — plan with its `endIso` instead.
     *
     * Returns the unsubscribe function directly; calling it twice is a no-op.
     *
     * Requires the `GridBottlenecks` permission.
     *
     * @param listener - Callback invoked with the change.
     * @returns A function that removes this listener when called.
     */
    onGridBottleneckChanged(listener: (event: EnyoGridBottleneckChangeEvent) => void | Promise<void>): () => void;
}
