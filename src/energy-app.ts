import {EnergyAppStateEnum, EnyoEnergyAppSdk} from "./enyo-energy-app-sdk.js";
import {EnergyAppInterval} from "./packages/energy-app-interval.js";
import {EnergyAppModbus} from "./packages/energy-app-modbus.js";
import {EnergyAppStorage} from "./packages/energy-app-storage.js";
import {EnergyAppAppliance} from "./packages/energy-app-appliance.js";
import {EnergyAppNetworkDevice} from "./packages/energy-app-network-device.js";
import {EnergyAppDataBus} from "./packages/energy-app-data-bus.js";
import {EnergyAppOcpp} from "./packages/energy-app-ocpp.js";
import {EnergyAppVehicle} from "./packages/energy-app-vehicle.js";
import {EnergyAppChargingCard} from "./packages/energy-app-charging-card.js";
import {EnergyAppCharge} from "./packages/energy-app-charge.js";
import {getSdkVersion} from "./version.js";
import {EnergyAppAuthentication} from "./packages/energy-app-authentication.js";
import {EnergyAppAuthenticationV2} from "./packages/energy-app-authentication-v2.js";
import {EnergyAppSettings} from "./packages/energy-app-settings.js";
import {EnergyAppEnergyPrices} from "./packages/energy-app-energy-prices.js";
import {EnergyAppNotification} from "./packages/energy-app-notification.js";
import {EnergyAppSecretManager} from "./packages/energy-app-secret-manager.js";
import {EnergyAppLocation} from "./packages/energy-app-location.js";
import {EnergyAppOnboarding} from "./packages/energy-app-onboarding.js";
import {EnergyAppOnboardingV2} from "./packages/energy-app-onboarding-v2.js";
import {EnergyAppTimeseries} from "./packages/energy-app-timeseries.js";
import {EnyoPackageChannel} from "./enyo-package-channel.js";
import {EnyoEnergyAppEnvironment} from "./enyo-energy-app-environment.js";
import {EnergyAppEnergyManager} from "./packages/energy-app-energy-manager.js";
import {EnergyAppElectricityTariff} from "./packages/energy-app-electricity-tariff.js";
import {EnergyAppWeatherForecasting} from "./packages/energy-app-weather-forecasting.js";
import {EnergyAppWeatherHistory} from "./packages/energy-app-weather-history.js";
import {EnergyAppPvForecasting} from "./packages/energy-app-pv-forecasting.js";
import {EnergyAppDynamicPriceForecast} from "./packages/energy-app-dynamic-price-forecast.js";
import {EnergyAppPvSystem} from "./packages/energy-app-pv-system.js";
import {EnergyAppSequenceGenerator} from "./packages/energy-app-sequence-generator.js";
import {EnergyAppModbusRtu} from "./packages/energy-app-modbus-rtu.js";
import {EnergyAppModbusServer} from "./packages/energy-app-modbus-server.js";
import {EnergyAppEebus} from "./packages/energy-app-eebus.js";
import {EnergyAppMqtt} from "./packages/energy-app-mqtt.js";
import {EnergyAppBluetooth} from "./packages/energy-app-bluetooth.js";
import {EnergyAppZigbee} from "./packages/energy-app-zigbee.js";
import {EnergyAppDiagnostics} from "./packages/energy-app-diagnostics.js";
import {EnergyAppLearningPhase} from "./packages/energy-app-learning-phase.js";
import {EnergyAppCalibration} from "./packages/energy-app-calibration.js";
import {EnergyAppWifi} from "./packages/energy-app-wifi.js";
import {EnergyAppUdp} from "./packages/energy-app-udp.js";
import {EnergyAppGridConnectionPoint} from "./packages/energy-app-grid-connection-point.js";
import {EnergyAppConfigurationManager} from "./packages/energy-app-configuration-manager.js";
import {EnergyAppApplianceEnergyManagerForecast} from "./packages/energy-app-appliance-energy-manager-forecast.js";
import {EnergyAppBattery} from "./packages/energy-app-battery.js";
import {EnergyAppFile} from "./packages/energy-app-file.js";
import {EnergyAppFirmwareRegistry} from "./packages/energy-app-firmware-registry.js";
import {EnergyAppAutomation} from "./packages/energy-app-automation.js";
import {EnergyAppSavings} from "./packages/energy-app-savings.js";
import {EnergyAppDeviceTest} from "./packages/energy-app-device-test.js";
import {EnergyAppEpexSpotPrice} from "./packages/energy-app-epex-spot-price.js";
import {EnergyAppGridFee} from "./packages/energy-app-grid-fee.js";
import {EnergyAppGridBottleneck} from "./packages/energy-app-grid-bottleneck.js";
import {EnergyAppCommandLog} from "./packages/energy-app-command-log.js";
import {EnergyAppCascade} from "./packages/energy-app-cascade.js";
import {EnergyAppWebhook} from "./packages/energy-app-webhook.js";
import {EnergyAppSubscriptions} from "./packages/energy-app-subscriptions.js";
import {EnergyAppConsent} from "./packages/energy-app-consent.js";
import {EnergyAppRoom} from "./packages/energy-app-room.js";
import {EnergyAppRoomTemperatures} from "./packages/energy-app-room-temperatures.js";
import {EnergyAppVacations} from "./packages/energy-app-vacations.js";
import {EnergyAppTimeseriesStore} from "./packages/energy-app-timeseries-store.js";
import {EnergyAppForecastAccuracy} from "./packages/energy-app-forecast-accuracy.js";
import {NoOpForecastAccuracy} from "./implementations/forecast-accuracy/no-op-forecast-accuracy.js";
import {EnergyAppIdentity} from "./packages/energy-app-identity.js";
import {UnsupportedAppIdentity} from "./implementations/app-identity/unsupported-app-identity.js";
import {EnyoAccuracyReportModeEnum} from "./types/enyo-forecast-accuracy.js";
import {UseFetchOptions} from "./types/enyo-fetch.js";

/**
 * Concrete implementation of {@link EnyoEnergyAppSdk} that delegates every call
 * to the runtime-provided `energyAppSdkInstance` global.
 *
 * This class is the canonical entry point for an energy app: an integrator
 * instantiates one `EnergyApp`, then either consumes its `use*()` accessors
 * directly or extends one of the specialized abstract integration classes
 * (e.g. `HeatpumpIntegrationEnergyApp`) which build on top of this class.
 *
 * @example
 * ```ts
 * const app = new EnergyApp();
 * app.register((packageName, version, channel, deviceId, environment) => {
 *   // perform initialization
 * });
 * ```
 */
export class EnergyApp implements EnyoEnergyAppSdk {
    private readonly energyAppSdk: EnyoEnergyAppSdk;
    private udpInstance: EnergyAppUdp | undefined;
    private forecastAccuracyFallback: EnergyAppForecastAccuracy | undefined;

    constructor() {
        // in our runtime, there is an instance of energyAppSdk available which needs to be used here
        // if the energyAppSdk is not available, instantiate a mocked version for local development
        // @ts-ignore
        if (energyAppSdkInstance === undefined || energyAppSdkInstance === null) {
            throw new Error('Missing energyAppSdk instance');
        } else {
            // @ts-ignore
            this.energyAppSdk = energyAppSdkInstance;
        }
    }

    public healthcheck() {
        return new Date()
    }

    public isSystemOnline(): boolean {
        return this.energyAppSdk.isSystemOnline();
    }

    /**
     * Registers a listener that gets called when the network status changes.
     * @param listener - Callback invoked with `true` when the system goes online, `false` when it goes offline
     * @returns A unique listener ID that can be used to remove the listener
     */
    public onNetworkStatusChanged(listener: (online: boolean) => void | Promise<void>): string {
        return this.energyAppSdk.onNetworkStatusChanged(listener);
    }

    public updateEnergyAppState(state: EnergyAppStateEnum) {
        this.energyAppSdk.updateEnergyAppState(state)
    }

    /**
     * Registers the package with the enyo system.
     * @param callback - Invoked once the package is initialized with the package name,
     *   the installed package version, the {@link EnyoPackageChannel} it was installed from,
     *   the id of the device it runs on and the {@link EnyoEnergyAppEnvironment} it is executed in
     */
    public register(callback: (packageName: string, version: number, channel: EnyoPackageChannel, deviceId: string, environment: EnyoEnergyAppEnvironment) => void | Promise<void>) {
        // This registers the package with the enyo system
        this.energyAppSdk.register(callback);
    }

    /**
     * Registers cleanup logic that runs when the energy app shuts down.
     * The runtime owns the shutdown lifecycle and decides when the callback runs.
     * @param callback - Sync or async cleanup logic, e.g. closing connections or flushing buffers
     */
    public onShutdown(callback: () => void | Promise<void>) {
        this.energyAppSdk.onShutdown(callback);
    }

    /**
     * Returns a `fetch` implementation provided by the runtime.
     * @param options - Optional configuration (e.g. {@link TlsClientOptions} for mutual TLS).
     *   When `options.tls` is set the runtime binds a TLS-configured dispatcher to the fetch.
     * @returns A `fetch` function that still passes through the runtime allow-list.
     */
    public useFetch(options?: UseFetchOptions): typeof fetch {
        return this.energyAppSdk.useFetch(options);
    }

    public useInterval(): EnergyAppInterval {
        return this.energyAppSdk.useInterval();
    }

    public useModbus(): EnergyAppModbus {
        return this.energyAppSdk.useModbus();
    }

    public useNetworkDevices(): EnergyAppNetworkDevice {
        return this.energyAppSdk.useNetworkDevices();
    }

    public useStorage(): EnergyAppStorage {
        return this.energyAppSdk.useStorage();
    }

    public useAppliances(): EnergyAppAppliance {
        return this.energyAppSdk.useAppliances();
    }

    public useDataBus(): EnergyAppDataBus {
        return this.energyAppSdk.useDataBus();
    }

    public useOcpp(): EnergyAppOcpp {
        return this.energyAppSdk.useOcpp();
    }

    public useVehicle(): EnergyAppVehicle {
        return this.energyAppSdk.useVehicle();
    }

    public useChargingCard(): EnergyAppChargingCard {
        return this.energyAppSdk.useChargingCard();
    }

    public useCharge(): EnergyAppCharge {
        return this.energyAppSdk.useCharge();
    }

    /**
     * Gets the Authentication API (v1), which knows a single package-wide sign-in state.
     *
     * @deprecated Use {@link useAuthenticationV2}. Sign-ins created through v1 are visible there under the key `legacy`
     * (or `legacy:appliance:<applianceId>`).
     * @returns The Authentication API (v1) instance
     */
    public useAuthentication(): EnergyAppAuthentication {
        return this.energyAppSdk.useAuthentication();
    }

    /**
     * Gets the Authentication API (v2): sign-ins for the whole package or for any number of appliances and
     * vehicles, each with its own state (authenticated, unauthenticated, re-authentication required, failed) and
     * translated name, description and state explanation.
     *
     * Not permission-gated.
     * @returns The Authentication API (v2) instance
     */
    public useAuthenticationV2(): EnergyAppAuthenticationV2 {
        return this.energyAppSdk.useAuthenticationV2();
    }

    public useSettings(): EnergyAppSettings {
        return this.energyAppSdk.useSettings();
    }

    public useElectricityPrices(): EnergyAppEnergyPrices {
        return this.energyAppSdk.useElectricityPrices();
    }

    public useNotification(): EnergyAppNotification {
        return this.energyAppSdk.useNotification();
    }

    public useOnboarding(): EnergyAppOnboarding {
        return this.energyAppSdk.useOnboarding();
    }

    /**
     * Gets the Onboarding v2 API for serving this app's onboarding guides.
     *
     * Guides are pulled rather than published: the app registers one handler and
     * the host calls it with "give me your v2 onboarding guides", receiving the
     * complete current set or nothing. There is no save, update or delete —
     * every answer replaces the host's picture of what this app offers.
     *
     * Available to every app — this API is not permission-gated.
     * @returns The Onboarding v2 API instance
     */
    public useOnboardingV2(): EnergyAppOnboardingV2 {
        return this.energyAppSdk.useOnboardingV2();
    }

    /**
     * Gets the Secret Manager API for retrieving secrets from the developer organization.
     * Provides methods to fetch secrets that have been configured in the developer org's secret store.
     * @returns The Secret Manager API instance
     */
    public useSecretManager(): EnergyAppSecretManager {
        return this.energyAppSdk.useSecretManager();
    }

    /**
     * Gets the Location API for retrieving device location information.
     * Provides methods to fetch location with varying levels of detail based on permissions.
     * @returns The Location API instance
     */
    public useLocation(): EnergyAppLocation {
        return this.energyAppSdk.useLocation();
    }

    /**
     * Gets the Timeseries API for querying historical energy data.
     * Provides methods to retrieve aggregated timeseries data with 15-minute bucket granularity
     * for various energy metrics including PV production, battery state, meter values, and grid power.
     * @returns The Timeseries API instance
     */
    public useTimeseries(): EnergyAppTimeseries {
        return this.energyAppSdk.useTimeseries();
    }

    /**
     * Gets the Energy Manager API for retrieving information about the active energy manager.
     * Provides methods to check the current energy manager and its supported features.
     * @returns The Energy Manager API instance
     */
    public useEnergyManager(): EnergyAppEnergyManager {
        return this.energyAppSdk.useEnergyManager();
    }

    /**
     * Gets the Electricity Tariff API for managing electricity tariffs.
     * Provides methods to register, retrieve, and remove electricity tariffs
     * used for energy pricing and consumption calculations.
     * @returns The Electricity Tariff API instance
     */
    public useElectricityTariff(): EnergyAppElectricityTariff {
        return this.energyAppSdk.useElectricityTariff();
    }

    /**
     * Gets the Weather Forecasting API for managing weather forecast providers and retrieving weather forecasts.
     * Provides methods to register/deregister weather forecast providers, list available providers,
     * and fetch weather forecasts by zip code or coordinates.
     * @returns The Weather Forecasting API instance
     */
    public useWeatherForecasting(): EnergyAppWeatherForecasting {
        return this.energyAppSdk.useWeatherForecasting();
    }

    /**
     * Gets the Weather History API for managing weather history providers and retrieving observed weather data.
     * Provides methods to register/deregister weather history providers, list available providers,
     * and fetch the outdoor temperature for a past time interval by zip code or coordinates.
     * @returns The Weather History API instance
     */
    public useWeatherHistory(): EnergyAppWeatherHistory {
        return this.energyAppSdk.useWeatherHistory();
    }

    /**
     * Gets the PV Forecasting API for managing PV forecast providers and retrieving PV forecasts.
     * Provides methods to register/deregister PV forecast providers and fetch power production forecasts.
     * @returns The PV Forecasting API instance
     */
    public usePvForecasting(): EnergyAppPvForecasting {
        return this.energyAppSdk.usePvForecasting();
    }

    /**
     * Gets the Dynamic Price Forecast API for publishing and consuming
     * forward-looking electricity price forecasts (e.g. day-ahead spot
     * prices). The data is forecast only — see
     * {@link EnergyAppDynamicPriceForecast} for the full contract.
     * @returns The Dynamic Price Forecast API instance
     */
    public useDynamicPriceForecast(): EnergyAppDynamicPriceForecast {
        return this.energyAppSdk.useDynamicPriceForecast();
    }

    /**
     * Gets the PV System API for managing PV system registrations and configurations.
     * Provides methods to register, retrieve, update, and remove PV systems
     * including DC string orientations, peak power, associated appliances, and feature flags.
     * @returns The PV System API instance
     */
    public usePvSystem(): EnergyAppPvSystem {
        return this.energyAppSdk.usePvSystem();
    }

    /**
     * Gets the Sequence Generator API for generating unique sequential numbers per named sequence.
     * Each sequence is identified by a string name and maintains its own independent counter.
     * @returns The Sequence Generator API instance
     */
    public useSequenceGenerator(): EnergyAppSequenceGenerator {
        return this.energyAppSdk.useSequenceGenerator();
    }

    /**
     * Gets the Modbus RTU serial communication API.
     * Provides methods to connect to Modbus RTU devices over serial ports
     * and read/write registers using slave IDs.
     * @returns The Modbus RTU API instance
     */
    public useModbusRtu(): EnergyAppModbusRtu {
        return this.energyAppSdk.useModbusRtu();
    }

    /**
     * Gets the Modbus server API for serving your app's data to Modbus clients.
     *
     * The inverse of {@link EnergyApp.useModbus}: the hub itself answers Modbus
     * requests, and this app supplies the values behind individual registers by
     * registering them with read/write handlers. The listener is host-owned and
     * shared with every other installed app, so address ranges are
     * first-come-first-served across apps.
     *
     * Requires the `ModbusServer` permission.
     *
     * @returns The Modbus server API instance
     */
    public useModbusServer(): EnergyAppModbusServer {
        return this.energyAppSdk.useModbusServer();
    }

    /**
     * Gets the EEbus API for SHIP/SPINE device communication.
     *
     * The returned facade splits responsibilities across four sub-interfaces:
     * - `devices` — SHIP-level device lifecycle (pairing, discovery, connection)
     * - `identity` — EEBUS Node Identification (NID): observable identity, diagnosis, use-case discovery
     * - `useCases` — typed use-case clients: LPC, LPP, MGCP, MPC, OHPCF
     * - `spine` — low-level SPINE escape hatch for features not yet wrapped
     *
     * Use-case clients carry both Energy Management System and Controllable
     * System methods; consumers act in whichever role(s) they need.
     * @returns The EEbus API instance
     */
    public useEebus(): EnergyAppEebus {
        return this.energyAppSdk.useEebus();
    }

    /**
     * Gets the MQTT communication API.
     * Provides methods to connect to the SDK-provided internal MQTT broker
     * or external custom brokers for publishing and subscribing to topics.
     * @returns The MQTT API instance
     */
    public useMqtt(): EnergyAppMqtt {
        return this.energyAppSdk.useMqtt();
    }

    /**
     * Gets the Bluetooth Low Energy API for scanning peripherals and
     * performing GATT operations against them.
     * @returns The Bluetooth API instance
     */
    public useBluetooth(): EnergyAppBluetooth {
        return this.energyAppSdk.useBluetooth();
    }

    /**
     * Gets the Zigbee API for pairing Zigbee devices into the host's network,
     * managing the devices this app owns, and exchanging ZCL data with them
     * (attribute reads/writes, reports, cluster commands).
     *
     * Check {@link isZigbeeSupported} first — not every box has a Zigbee radio.
     * @returns The Zigbee API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `Zigbee` permission
     *         is not granted.
     */
    public useZigbee(): EnergyAppZigbee {
        return this.energyAppSdk.useZigbee();
    }

    /**
     * Whether this box has a usable Zigbee radio (coordinator), so
     * {@link useZigbee} and Zigbee onboarding blocks can work.
     *
     * Not permission-gated, so an app can decide which guides and features to
     * offer before it uses any Zigbee API.
     * @returns `true` when Zigbee is available on this box
     */
    public isZigbeeSupported(): Promise<boolean> {
        return this.energyAppSdk.isZigbeeSupported();
    }

    /**
     * Whether this box supports Matter, i.e. a Matter controller is available.
     *
     * Not permission-gated, so an app can decide which guides and features to
     * offer up front.
     * @returns `true` when Matter is available on this box
     */
    public isMatterSupported(): Promise<boolean> {
        return this.energyAppSdk.isMatterSupported();
    }

    /**
     * Gets the Diagnostics API: the energy manager's cycle diagnostics and
     * category flexibility, and every app's forecast accuracy and heating-curve
     * optimisation accuracy. The platform forwards all of it to the cloud for
     * fleet monitoring.
     *
     * Safe on older platforms whose diagnostics package does not have the
     * accuracy methods yet: daily summaries are then forwarded to the
     * platform's forecast-accuracy package, or dropped (a warning is logged
     * once) when the platform has neither. Live reports are dropped there,
     * because the older package cannot tell them from final ones.
     * @returns The Diagnostics API instance
     */
    public useDiagnostics(): EnergyAppDiagnostics {
        // Older platforms return a diagnostics object without the forecast-accuracy
        // methods, even though the type says otherwise.
        const platform = this.energyAppSdk.useDiagnostics() as Partial<EnergyAppDiagnostics>;
        if (typeof platform.publishForecastAccuracy === 'function'
            && typeof platform.publishHeatCurveOptimizationAccuracy === 'function') {
            return platform as EnergyAppDiagnostics;
        }
        return {
            publishCycleDiagnostics: (cycle) => platform.publishCycleDiagnostics!(cycle),
            publishCategoryFlexibility: (flexibility) => platform.publishCategoryFlexibility!(flexibility),
            publishForecastAccuracy: (report) => {
                if (report.mode === EnyoAccuracyReportModeEnum.DailySummary) {
                    this.forecastAccuracyPackage().publishDayScores(report.scores);
                }
            },
            publishHeatCurveOptimizationAccuracy: (report) => {
                if (report.mode === EnyoAccuracyReportModeEnum.DailySummary) {
                    this.forecastAccuracyPackage().publishHeatingCurveDays(report.days);
                }
            },
        };
    }

    /**
     * Gets the Learning Phase API for registering and tracking learning phases.
     * Provides methods to register new learning phases, check their status,
     * and retrieve learning phase history for the package or specific appliances.
     * @returns The Learning Phase API instance
     */
    public useLearningPhase(): EnergyAppLearningPhase {
        return this.energyAppSdk.useLearningPhase();
    }

    /**
     * Gets the Calibration API for reporting what an appliance was proven to do.
     * Provides methods to open, advance and close calibration runs for
     * batteries, wallboxes, inverters, heat pumps and heating rods, to declare
     * their prerequisites, and to answer host requests to calibrate.
     * @returns The Calibration API instance
     */
    public useCalibration(): EnergyAppCalibration {
        return this.energyAppSdk.useCalibration();
    }

    /**
     * Gets the WiFi API for scanning and listing known WiFi networks (SSIDs).
     * Provides methods to discover saved/known SSIDs that are currently
     * in range of the device's WiFi adapter.
     * @returns The WiFi API instance
     */
    public useWifi(): EnergyAppWifi {
        return this.energyAppSdk.useWifi();
    }

    /**
     * Gets the UDP communication API for binding sockets and exchanging
     * datagrams. Requires the `Udp` permission to be granted.
     *
     * Lazily instantiates a single {@link EnergyAppUdpServer} on first call
     * and returns the same instance on subsequent calls. The runtime SDK's
     * permission gate is invoked on every call so that revoked permissions
     * are surfaced consistently with the other `use*` accessors.
     *
     * @returns The UDP API instance.
     * @throws {EnergyAppPermissionNotGrantedError} If the `Udp` permission
     *         is not granted.
     */
    public useUdp(): EnergyAppUdp {
        return this.energyAppSdk.useUdp();
    }

    /**
     * Gets the Grid Connection Point API for retrieving details about the
     * site's grid connection (main fuse rating in amperes, number of phases,
     * and maximum allowed grid power in watts).
     * @returns The Grid Connection Point API instance
     */
    public useGridConnectionPoint(): EnergyAppGridConnectionPoint {
        return this.energyAppSdk.useGridConnectionPoint();
    }

    /**
     * Gets the Configuration Manager API for registering internal (non user-facing)
     * package configurations. Configurations are typed as either `number` or
     * `select`, addressed by a unique key, and emit change events when their
     * persisted value is updated.
     * @returns The Configuration Manager API instance
     */
    public useConfigurationManager(): EnergyAppConfigurationManager {
        return this.energyAppSdk.useConfigurationManager();
    }

    /**
     * Gets the Appliance Energy-Manager Forecast API for publishing
     * forecasted command plans per appliance (charger, battery,
     * heatpump). The publisher must hold the `EnergyManager` permission.
     * @returns The Appliance Energy-Manager Forecast API instance
     */
    public useApplianceEnergyManagerForecast(): EnergyAppApplianceEnergyManagerForecast {
        return this.energyAppSdk.useApplianceEnergyManagerForecast();
    }

    /**
     * Gets the Battery API for retrieving the current runtime state of each
     * battery storage (state of charge, stored kWh, average price per kWh,
     * optional solar share). Read-only; query by appliance ID or list all
     * storages.
     * @returns The Battery API instance
     */
    public useBatteries(): EnergyAppBattery {
        return this.energyAppSdk.useBatteries();
    }

    /**
     * Gets the File API for providing user-facing files.
     * Files are registered with a translated display name and optional
     * translated explanation; their content (base64 + MIME type + concrete
     * file name) is produced on demand by the registered handler when the user
     * chooses to store the file.
     * @returns The File API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `ProvidedFiles`
     *         permission is not granted.
     */
    public useFiles(): EnergyAppFile {
        return this.energyAppSdk.useFiles();
    }

    /**
     * Gets the Firmware Registry API for the firmware images published with this
     * package.
     *
     * Firmware versions are opaque vendor strings, so the update order is
     * declared explicitly in the package definition as an upgrade graph. Call
     * `getNextFirmware(currentVersion)` to resolve the single next step for a
     * device — it returns `undefined` when the device is already up to date —
     * then `requestDownloadUrl()` for a signed, time-limited URL the device can
     * fetch itself.
     * @returns The Firmware Registry API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `FirmwareRegistry`
     *         permission is not granted.
     */
    public useFirmwareRegistry(): EnergyAppFirmwareRegistry {
        return this.energyAppSdk.useFirmwareRegistry();
    }

    /**
     * Gets the Automation API for reading user-configured automations and
     * listening for their creation, update and removal. Apps holding the
     * `EnergyManager` permission can additionally register trigger types,
     * report live trigger state, and publish automation forecasts.
     * @returns The Automation API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the required permission
     *         (`Automation` for reads, `EnergyManager` for provider methods) is
     *         not granted.
     */
    public useAutomations(): EnergyAppAutomation {
        return this.energyAppSdk.useAutomations();
    }

    /**
     * Gets the Savings API for publishing day-scoped savings reports and reading
     * them back. An energy manager app settles a finished day by replaying its
     * measured environment against an uncontrolled simulation and publishes both
     * worlds here; the platform stores the days and owns every aggregation above
     * them (month, year, lifetime).
     * @returns The Savings API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `Savings` permission is
     *         not granted.
     */
    public useSavings(): EnergyAppSavings {
        return this.energyAppSdk.useSavings();
    }

    /**
     * Gets the Device Test API for answering the host's requests to test
     * detected network devices. The app registers one handler; the host calls it
     * from an onboarding v2 `device-test` action, from background auto-detection,
     * or from a user-triggered re-test, and branches on whether appliances were
     * found or created.
     *
     * Available to every app — this API is not permission-gated, though reaching
     * a device (`NetworkDeviceAccess`) and creating an appliance (`Appliance`)
     * still are.
     * @returns The Device Test API instance
     */
    public useDeviceTest(): EnergyAppDeviceTest {
        return this.energyAppSdk.useDeviceTest();
    }

    /**
     * Gets the EPEX SPOT Price API for reading the cleared day-ahead
     * wholesale electricity prices that apply to this device.
     *
     * These are raw market prices — excluding grid fees, levies, taxes and
     * supplier margin, and negative when supply outruns demand — intended for
     * energy-manager decisions such as when to charge, when to run a flexible
     * load, and when to curtail PV feed-in. For customer-billed pricing use
     * {@link useElectricityPrices} instead.
     * @returns The EPEX SPOT Price API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `EpexSpotPrices`
     *         permission is not granted.
     */
    public useEpexSpotPrices(): EnergyAppEpexSpotPrice {
        return this.energyAppSdk.useEpexSpotPrices();
    }

    /**
     * Gets the Grid Fee API for publishing grid fees (network charges), asking
     * which one applies, and resolving it to a 15-minute series.
     *
     * This is the single source for grid fees. A network charge belongs to the
     * site's grid connection rather than to a supplier contract, so a tariff
     * carries no fee of its own and declares nothing about how one is
     * determined — constant and time-dependent fees are both registered and read
     * here.
     *
     * Nothing published here is folded into a price automatically — provider
     * APIs differ in whether their prices already contain the network charge.
     * The app that owns the tariff declares that one fact via the tariff's
     * the price series' `includes` and composes the effective price itself
     * with `composeElectricityPrices()`.
     * @returns The Grid Fee API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `GridFeeRegister` or
     *         `GridFeeUse` permission required by the called method is not granted.
     */
    public useGridFee(): EnergyAppGridFee {
        return this.energyAppSdk.useGridFee();
    }

    /**
     * Gets the Grid Bottleneck API for reading the grid bottlenecks the grid
     * operator reported for the site's region — current ones and the forecast.
     *
     * enyo core announces, updates and disables them with the
     * `GridOperatorGridBottleneckV1` data bus message; this API returns the
     * ones still in force, so an energy manager can plan ahead (e.g. charge the
     * battery before a bottleneck) without replaying every message. A soft
     * signal: act on it only while `GridOptimizedBehavior` is enabled.
     * @returns The Grid Bottleneck API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `GridBottlenecks`
     *         permission is not granted.
     */
    public useGridBottlenecks(): EnergyAppGridBottleneck {
        return this.energyAppSdk.useGridBottlenecks();
    }

    /**
     * Gets the Command Log API for recording the writes this app issued to an
     * appliance — which Modbus register, which OCPP configuration key or
     * message, with what it was before and whether the device took it.
     *
     * An appliance's state shows what it is doing; the command log shows what
     * was done to it and why, which is what an incident investigation actually
     * needs. Entries are append-only, and reads span every app so that two
     * packages fighting over the same register are visible.
     * @returns The Command Log API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `CommandLog`
     *         permission is not granted.
     */
    public useCommandLog(): EnergyAppCommandLog {
        return this.energyAppSdk.useCommandLog();
    }

    /**
     * Gets the Cascade API for the site's meter cascade: a second meter behind
     * the primary meter (e.g. for a heatpump on a dedicated tariff) with its
     * own electricity tariff, prices and grid fee.
     *
     * Use it to find out whether a cascade is active and which appliances are
     * behind it, and to read or supply the cascade's tariff, prices and grid
     * fee — appliances behind an active cascade are billed on those instead of
     * on {@link useElectricityTariff} and {@link useGridFee}.
     * @returns The Cascade API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `ElectricityTariff`,
     *         `GridFeeRegister` or `GridFeeUse` permission required by the
     *         called method is not granted.
     */
    public useCascade(): EnergyAppCascade {
        return this.energyAppSdk.useCascade();
    }

    /**
     * Gets the Webhook API for receiving webhooks from third-party services.
     *
     * Every app has exactly one webhook endpoint on the enyo API. Read its URL
     * with `getWebhookUrl()`, hand it to the vendor, and every JSON body posted
     * to it is forwarded as a parsed object to the listeners registered with
     * `listenForWebhook()`.
     * @returns The Webhook API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `Webhook`
     *         permission is not granted.
     */
    public useWebhook(): EnergyAppWebhook {
        return this.energyAppSdk.useWebhook();
    }

    /**
     * Gets the Subscriptions API for reading the subscriptions a customer
     * bought for this app on this device.
     *
     * The plans and their prices are declared in the package definition;
     * enyo handles checkout, billing, renewal and cancellation. The app reads
     * the result with `getSubscriptions()` and reacts to purchases, renewals,
     * cancellations and expiry with `listenForSubscriptionChanges()`.
     * @returns The Subscriptions API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `Subscriptions`
     *         permission is not granted.
     */
    public useSubscriptions(): EnergyAppSubscriptions {
        return this.energyAppSdk.useSubscriptions();
    }

    /**
     * Gets the Consent API for reading the consents this package declares in
     * its package definition: whether each one is in force, which version was
     * agreed to, and whether the installer or the customer gave it. Read the
     * state with `getConsents()` and react to consents being given or
     * withdrawn with `listenForConsentChanges()`.
     *
     * Not permission-gated: an app only ever sees its own package's consents.
     * @returns The Consent API instance
     */
    public useConsent(): EnergyAppConsent {
        return this.energyAppSdk.useConsent();
    }

    /**
     * Gets the Room API for reading the rooms of the home: their name, the
     * appliances in them, the temperature the customer wants there and, for
     * the heating curve optimisation, their warmth and thermostat. Read the
     * rooms with `getRooms()` or `getRoomsById()` and react to changes with
     * `listenForRoomsChanged()`.
     * @returns The Room API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `Room` permission is
     *         not granted.
     */
    public useRoom(): EnergyAppRoom {
        return this.energyAppSdk.useRoom();
    }

    /**
     * Gets the Room Temperatures API for reading the temperatures measured in
     * the rooms of the home, per sensor: the current values with
     * `getCurrentRoomTemperatures()` and the past ones with
     * `getRoomTemperatureHistory()`. Follow changes via the
     * `TemperatureSensorValuesUpdateV1` messages on the data bus.
     * @returns The Room Temperatures API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `RoomTemperatures`
     *         permission is not granted.
     */
    public useRoomTemperatures(): EnergyAppRoomTemperatures {
        return this.energyAppSdk.useRoomTemperatures();
    }

    /**
     * Gets the Vacations API for reading the customer's absences (vacation
     * mode): departure and return, what the heatpump heats to meanwhile,
     * whether hot water pauses, whether to pre-heat for the return and how the
     * battery is used. Read them with `getVacations()` and react to changes
     * with `listenForVacationsChanged()`.
     * @returns The Vacations API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `EnergyManager`
     *         permission is not granted.
     */
    public useVacations(): EnergyAppVacations {
        return this.energyAppSdk.useVacations();
    }

    /**
     * Gets the Timeseries Store API for storing the app's own timeseries —
     * numbers and text — and querying them back raw or aggregated by the host.
     *
     * Define each series once with `defineSeries()`, write points in batches
     * with `write()` (or through a `TimeseriesStoreWriteBuffer`), and read them
     * with `queryPoints()`, `queryAggregated()` or `getLatest()`. Every series
     * belongs to this package; the host drops points after the series' retention.
     * @returns The Timeseries Store API instance
     * @throws {EnergyAppPermissionNotGrantedError} If the `TimeseriesStore`
     *         permission is not granted.
     */
    public useTimeseriesStore(): EnergyAppTimeseriesStore {
        return this.energyAppSdk.useTimeseriesStore();
    }

    /**
     * Gets the Forecast Accuracy API for publishing how well the app's
     * forecasts matched what was measured — one score per series, local day
     * and lead time, built with `ForecastDayScorer` — and the daily report of
     * the heating-curve optimisation. The platform forwards both to the cloud
     * for fleet monitoring.
     *
     * Safe on every platform: when the platform the app runs on is older than
     * this package, a {@link NoOpForecastAccuracy} is returned whose publish
     * methods do nothing (a warning is logged once), so apps need no version
     * check.
     * @returns The Forecast Accuracy API instance
     * @deprecated Use {@link useDiagnostics}: `publishForecastAccuracy()` and
     *   `publishHeatCurveOptimizationAccuracy()` with
     *   `EnyoAccuracyReportModeEnum.DailySummary` do the same.
     */
    public useForecastAccuracy(): EnergyAppForecastAccuracy {
        return this.forecastAccuracyPackage();
    }

    /**
     * The platform's forecast-accuracy package, or a {@link NoOpForecastAccuracy}
     * (with a warning logged once) on a platform that does not provide it. Backs
     * both {@link useForecastAccuracy} and the forecast-accuracy methods of
     * {@link useDiagnostics} on older platforms.
     * @returns The forecast-accuracy package to publish to
     */
    private forecastAccuracyPackage(): EnergyAppForecastAccuracy {
        // Older platforms do not provide this hook at all: the runtime object
        // lacks the method even though the type says otherwise.
        const runtime = this.energyAppSdk as Partial<EnyoEnergyAppSdk>;
        if (typeof runtime.useForecastAccuracy === 'function') {
            return runtime.useForecastAccuracy();
        }
        if (this.forecastAccuracyFallback === undefined) {
            console.warn('EnergyApp: this platform does not support useForecastAccuracy() yet; forecast scores are dropped.');
            this.forecastAccuracyFallback = new NoOpForecastAccuracy();
        }
        return this.forecastAccuracyFallback;
    }

    /**
     * Gets the app's signed identity, to prove to any REST API — a vendor's or
     * enyo's — that a call comes from this enyo Box and this app (package name
     * and version).
     *
     * Call `getToken()` per request and send the token as
     * `Authorization: Bearer <token>`. Needs no permission.
     *
     * Safe on every enyo Box: on a Box older than this feature an
     * {@link UnsupportedAppIdentity} is returned whose `getToken()` rejects,
     * just like on a Box without a valid token.
     * @returns The App Identity API instance
     */
    public useAppIdentity(): EnergyAppIdentity {
        // Older Boxes do not provide this hook at all: the runtime object
        // lacks the method even though the type says otherwise.
        const runtime = this.energyAppSdk as Partial<EnyoEnergyAppSdk>;
        if (typeof runtime.useAppIdentity === 'function') {
            return runtime.useAppIdentity();
        }
        return new UnsupportedAppIdentity();
    }

    /**
     * Gets the current SDK version.
     * @returns The semantic version string of the SDK
     */
    public getSdkVersion(): string {
        return getSdkVersion();
    }
}
