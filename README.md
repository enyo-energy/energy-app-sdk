# enyo Energy App SDK

The official TypeScript SDK for building Energy Apps on the enyo platform. Create powerful energy management applications that integrate with inverters, batteries, charging stations, and smart home devices.

[![npm version](https://badge.fury.io/js/@enyo-energy%2Fenergy-app-sdk.svg)](https://badge.fury.io/js/@enyo-energy%2Fenergy-app-sdk)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0%2B-blue.svg)](https://www.typescriptlang.org/)

## Table of Contents

- [Installation](#installation)
- [Quick Start](#quick-start)
- [Choosing the Right API](#choosing-the-right-api)
- [Core Concepts](#core-concepts)
  - [Energy App Lifecycle](#energy-app-lifecycle)
  - [Package Definition](#package-definition)
  - [Permissions System](#permissions-system)
- [API Reference](#api-reference)
  - [Lifecycle Management](#lifecycle-management)
  - [System APIs](#system-apis)
  - [Device Communication](#device-communication)
  - [Data Management](#data-management)
  - [Energy Resources](#energy-resources)
  - [User Features](#user-features)
  - [App Intelligence](#app-intelligence)
  - [Networking & Protocols](#networking--protocols)
  - [Location & Site](#location--site)
  - [Energy Domain APIs](#energy-domain-apis)
  - [Operational Utilities](#operational-utilities)
- [Advanced Modbus Integration](#advanced-modbus-integration)
- [Appliance Management](#appliance-management)
- [Network Devices & Access Recovery](#network-devices--access-recovery)
  - [NetworkAccessGuard](#networkaccessguard)
  - [NetworkDeviceManager](#networkdevicemanager)
  - [Startup pattern](#startup-pattern)
- [Package Files](#package-files)
- [Printable Manual Setup Guide](#printable-manual-setup-guide)
- [Installer Mail](#installer-mail)
- [Compatibility Declaration](#compatibility-declaration)
- [Firmware Update Registry](#firmware-update-registry)
  - [Declaring firmware](#declaring-firmware)
  - [Firmware modes](#firmware-modes)
  - [Resolving the next version](#resolving-the-next-version)
  - [Downloading a file](#downloading-a-file)
  - [Validating the graph](#validating-the-graph)
- [Retry Framework](#retry-framework)
- [Device Integrations](#device-integrations)
  - [IntegrationEnergyApp (Base Class)](#integrationenergyapp-base-class)
  - [HeatpumpIntegrationEnergyApp](#heatpumpintegrationenergyapp)
  - [WallboxIntegrationEnergyApp](#wallboxintegrationenergyapp)
  - [StorageIntegrationEnergyApp](#storageintegrationenergyapp)
  - [InverterIntegrationEnergyApp](#inverterintegrationenergyapp)
  - [AirConditioningIntegrationEnergyApp](#airconditioningintegrationenergyapp)
  - [EnergyManagerEnergyApp](#energymanagerenergyapp)
- [Forecasting](#forecasting)
  - [ForecastConfig](#forecastconfig)
  - [PvProductionForecast](#pvproductionforecast)
  - [BatteryForecast](#batteryforecast)
  - [HomeConsumptionForecast](#homeconsumptionforecast)
  - [EvChargingForecast](#evchargingforecast)
  - [HeatpumpConsumptionForecast](#heatpumpconsumptionforecast)
  - [HeatpumpDhwTemperatureForecast](#heatpumpdhwtemperatureforecast)
  - [AirConditioningConsumptionForecast](#airconditioningconsumptionforecast)
  - [AirConditioningRoomTemperatureForecast](#airconditioningroomtemperatureforecast)
- [Appliance Energy-Manager Forecast](#appliance-energy-manager-forecast)
  - [`useApplianceEnergyManagerForecast()`](#useapplianceenergymanagerforecast-energyappapplianceenergymanagerforecast)
  - [ChargerForecast](#chargerforecast)
  - [BatteryCommandForecast](#batterycommandforecast)
  - [HeatpumpForecast](#heatpumpforecast)
  - [HeatingRodForecast](#heatingrodforecast)
  - [SmartPlugForecast](#smartplugforecast)
  - [AirConditioningForecast](#airconditioningforecast)
  - [Validators](#validators)
- [Energy Distribution Snapshot](#energy-distribution-snapshot)
  - [What the snapshot states](#what-the-snapshot-states)
  - [Stating the goal on an announcement](#stating-the-goal-on-an-announcement)
  - [What a row states for the waterfall view](#what-a-row-states-for-the-waterfall-view)
  - [Publishing a snapshot](#publishing-a-snapshot)
  - [Consuming a snapshot](#consuming-a-snapshot)
  - [Helpers and validation](#helpers-and-validation)
- [Dynamic Grid Fees & Tariff Bonuses](#dynamic-grid-fees--tariff-bonuses)
  - [The rule that shapes this API](#the-rule-that-shapes-this-api)
  - [Publishing a dynamic grid fee](#publishing-a-dynamic-grid-fee)
  - [Declaring it on a tariff](#declaring-it-on-a-tariff)
  - [Multiple bonuses, and how they stack](#multiple-bonuses-and-how-they-stack)
  - [Reading the result](#reading-the-result)
  - [Staying current](#staying-current)
  - [Helpers](#helpers)
- [Automations](#automations)
  - [The model](#-the-model)
  - [Guide: Energy Manager apps](#-guide-energy-manager-apps)
  - [Guide: regular energy apps (smart plugs like Shelly)](#-guide-regular-energy-apps-smart-plugs-like-shelly)
  - [End-to-end: pool pump on solar](#-end-to-end-pool-pump-on-solar)
  - [Mandatory vs Flexible (current limitation)](#-mandatory-vs-flexible-current-limitation)
  - [Permissions](#-permissions)
  - [Validators](#-validators)
- [Examples](#examples)
  - [Basic Energy App](#basic-energy-app)
  - [Device Integration](#device-integration)
  - [Data Bus Messaging](#data-bus-messaging)
    - [Announcing Appliance Flexibility](#announcing-appliance-flexibility)
    - [Explaining Why a Command Was Issued](#explaining-why-a-command-was-issued)
  - [Settings Management](#settings-management)
- [Troubleshooting](#troubleshooting)
- [External Libraries](#external-libraries)
- [CLI Tool](#cli-tool)
- [Releasing Your App](#releasing-your-app)

## Installation

Install the SDK using npm:

```bash
npm install @enyo-energy/energy-app-sdk
```

## Quick Start

Create a basic Energy App that responds to system events:

```typescript
import { EnergyApp, defineEnergyAppPackage, EnergyAppPackageCategory, EnergyAppStateEnum } from '@enyo-energy/energy-app-sdk';

// Initialize the Energy App
const energyApp = new EnergyApp();

energyApp.register((packageName: string, version: number) => {
    console.log(`Energy App ${packageName} v${version} is starting...`);
    console.log(`System is ${energyApp.isSystemOnline() ? 'online' : 'offline'}`);

    // Set app state to running
    energyApp.updateEnergyAppState(EnergyAppStateEnum.Running);

    // Your app logic starts here
    startApp();
});

async function startApp() {
    // Use SDK APIs
    const storage = energyApp.useStorage();
    const dataBus = energyApp.useDataBus();

    // Store app configuration
    await storage.save('config', { initialized: true, timestamp: Date.now() });

    // Listen for data bus messages
    dataBus.listenForMessages(['InverterValuesUpdateV1'], (message) => {
        console.log('Received inverter data:', message);
    });
}
```

## Choosing the Right API

The SDK exposes several layered building blocks. Pick the one that matches the kind of app you are building before diving into the API reference:

- **Core SDK (`EnergyApp`)** — the always-present facade for system lifecycle, storage, data bus, settings, notifications, and HTTP. Every Energy App uses it.
- **Modbus helpers (`EnergyAppModbusInverter` / `Battery` / `Meter`)** — vendor-agnostic, configuration-driven Modbus access for raw register polling.
- **Device Integrations (`*IntegrationEnergyApp`)** — *inbound* abstractions for apps that **drive a real device** (heatpump, wallbox, inverter, storage, air conditioning). They subscribe to the right data-bus commands, dispatch them to your handlers, auto-acknowledge, and expose typed `publish*` helpers for status updates.
- **Forecasting (`*Forecast`, `EnergyManagerEnergyApp`)** — *outbound* abstractions for apps that **predict** future PV production, consumption, battery state, EV charging load, heatpump load, or DHW tank temperature using historical timeseries plus live data-bus updates.

### Decision Matrix

| If you want to… | Use |
|---|---|
| React to system lifecycle, store data, send notifications | [`EnergyApp`](#api-reference) |
| Talk to a Modbus device through configuration only | [`EnergyAppModbusInverter` / `Battery` / `Meter`](#advanced-modbus-integration) |
| Build a **device integration** for a heatpump | [`HeatpumpIntegrationEnergyApp`](#heatpumpintegrationenergyapp) |
| Build a **device integration** for an EV wallbox | [`WallboxIntegrationEnergyApp`](#wallboxintegrationenergyapp) |
| Build a **device integration** for a battery / storage system | [`StorageIntegrationEnergyApp`](#storageintegrationenergyapp) |
| Build a **device integration** for a PV inverter | [`InverterIntegrationEnergyApp`](#inverterintegrationenergyapp) |
| Build a **device integration** for an air-conditioning unit | [`AirConditioningIntegrationEnergyApp`](#airconditioningintegrationenergyapp) |
| Build an **energy manager** that orchestrates many forecasters | [`EnergyManagerEnergyApp`](#energymanagerenergyapp) |
| Forecast PV production for a single inverter | [`PvProductionForecast`](#pvproductionforecast) |
| Forecast battery state-of-charge | [`BatteryForecast`](#batteryforecast) |
| Forecast total household consumption | [`HomeConsumptionForecast`](#homeconsumptionforecast) |
| Forecast EV charging demand | [`EvChargingForecast`](#evchargingforecast) |
| Forecast heatpump electrical consumption | [`HeatpumpConsumptionForecast`](#heatpumpconsumptionforecast) |
| Forecast heatpump DHW tank temperature | [`HeatpumpDhwTemperatureForecast`](#heatpumpdhwtemperatureforecast) |
| Forecast air conditioning electrical consumption | [`AirConditioningConsumptionForecast`](#airconditioningconsumptionforecast) |
| Forecast air conditioning room temperature | [`AirConditioningRoomTemperatureForecast`](#airconditioningroomtemperatureforecast) |
| Announce a charger / battery / heatpump / heating-rod / smart-plug / air-conditioning command plan you **intend to apply** | [`useApplianceEnergyManagerForecast()`](#useapplianceenergymanagerforecast-energyappapplianceenergymanagerforecast) |
| Talk to an EEBUS / SHIP / SPINE device | [`useEebus()`](#useeebus-energyappeebus) |
| Speak MQTT (SDK broker or external) | [`useMqtt()`](#usemqtt-energyappmqtt) |
| Scan or talk to Bluetooth LE peripherals | [`useBluetooth()`](#usebluetooth-energyappbluetooth) |
| Pair Zigbee devices and exchange ZCL data with them | [`useZigbee()`](#usezigbee-energyappzigbee) |
| Check whether the box supports Zigbee / Matter | [`isZigbeeSupported()` / `isMatterSupported()`](#iszigbeesupported-promiseboolean--ismattersupported-promiseboolean) |
| Send/receive UDP datagrams | [`useUdp()`](#useudp-energyappudp) |
| Read serial Modbus RTU | [`useModbusRtu()`](#usemodbusrtu-energyappmodbusrtu) |
| List known WiFi SSIDs in range | [`useWifi()`](#usewifi-energyappwifi) |
| Query historical timeseries (PV, battery, meter, …) | [`useTimeseries()`](#usetimeseries-energyapptimeseries) |
| Read site location (country, zip or coordinates) | [`useLocation()`](#uselocation-energyapplocation) |
| Read grid connection point (fuse, phases, max power, charger limit) | [`useGridConnectionPoint()`](#usegridconnectionpoint-energyappgridconnectionpoint) |
| Receive webhooks from third-party services (one URL per app, parsed JSON body) | [`useWebhook()`](#usewebhook-energyappwebhook) |
| Prove to a vendor's or enyo's REST API which enyo Box and which app a call comes from | [`useAppIdentity()`](#useappidentity-energyappidentity) |
| Sell one-time, monthly or yearly plans and check which ones the device has | [`useSubscriptions()`](#usesubscriptions-energyappsubscriptions) / [Subscription Plans](#subscription-plans) |
| Ask for consents (installer or customer) and read who agreed to which version | [`useConsent()`](#useconsent-energyappconsent) |
| Retrieve secrets from the developer org secret store | [`useSecretManager()`](#usesecretmanager-energyappsecretmanager) |
| Submit diagnostics: energy-manager cycles and flexibility | [`useDiagnostics()`](#usediagnostics-energyappdiagnostics) |
| Report how well your forecasts matched reality (fleet monitoring) | [`useDiagnostics()`](#forecast-accuracy) / `ForecastDayScorer` |
| Register a weather / PV / dynamic-price forecast provider | [`useWeatherForecasting()`](#useweatherforecasting-energyappweatherforecasting) / [`usePvForecasting()`](#usepvforecasting-energyapppvforecasting) / [`useDynamicPriceForecast()`](#usedynamicpriceforecast-energyappdynamicpriceforecast) |
| Read EPEX SPOT wholesale prices (incl. negative-price windows) | [`useEpexSpotPrices()`](#useepexspotprices-energyappepexspotprice) |
| Manage electricity tariffs (default tariff, price per kWh) | [`useElectricityTariff()`](#useelectricitytariff-energyappelectricitytariff) |
| Publish or resolve time-variable grid fees (§14a HT/NT) | [`useGridFee()`](#usegridfee-energyappgridfee) |
| Price appliances behind a cascade meter (own tariff, prices and grid fee) | [`useCascade()`](#usecascade-energyappcascade) |
| Register a PV system (kWp, DC strings, orientation) | [`usePvSystem()`](#usepvsystem-energyapppvsystem) |
| Discover capabilities of the active energy manager | [`useEnergyManager()`](#useenergymanager-energyappenergymanager) |
| Serve your v2 onboarding guides when the host asks for them | [`useOnboardingV2()`](#useonboardingv2-energyapponboardingv2) |
| Drive a multi-step onboarding flow (v1, deprecated) | [`useOnboarding()`](#useonboarding-energyapponboarding) |
| Allocate process-local sequential IDs | [`useSequenceGenerator()`](#usesequencegenerator-energyappsequencegenerator) |
| Manage retries with circuit-breaker semantics | [`RetryManager`](#retry-framework) |
| Keep an `applianceId` cache in sync with the SDK | [`ApplianceManager`](#appliance-management) |

> **Rule of thumb:** if your app *receives* commands and drives hardware, you want an **Integration**. If your app *produces* predictions, you want a **Forecast** (and likely an `EnergyManagerEnergyApp` to wire several together).

## Core Concepts

### Energy App Lifecycle

Energy Apps follow a specific lifecycle managed by the enyo system:

1. **Initialization**: Your app registers with the system
2. **Running**: App performs its main functionality
3. **State Management**: App reports its current state
4. **Shutdown**: Graceful cleanup when system stops

```typescript
const energyApp = new EnergyApp();

// Register startup callback
energyApp.register((packageName, version, channel, deviceId, environment) => {
    console.log(`${packageName} v${version} started on ${deviceId} (${channel}, ${environment})`);

    // e.g. skip hardware access when running in the developer portal simulation
    if (environment === EnyoEnergyAppEnvironment.DeveloperPortalSimulation) {
        console.log('Running in simulation - using mocked devices');
    }

    energyApp.updateEnergyAppState(EnergyAppStateEnum.Running);
});

// Register shutdown callback
energyApp.onShutdown(async () => {
    console.log('Cleaning up resources...');
    // Perform cleanup tasks
});
```

#### App States

- `launching`: Initial state when app is starting up
- `running`: App is functioning normally
- `configuration-required`: App needs user configuration
- `internet-connection-required`: App needs internet connectivity
- `subscription-required`: App needs a subscription plan; the host shows the plans declared in the package definition.
  Only for packages with `subscriptionMode: 'required'` — see [Subscription mode](#subscription-mode)

### Package Definition

Every Energy App must be defined using `defineEnergyAppPackage()`:

```typescript
import {
    defineEnergyAppPackage,
    EnergyAppPackageCategory,
    EnergyAppPackageOptionsDeviceDetectionModbusModeEnum,
    EnergyAppPermissionTypeEnum
} from '@enyo-energy/energy-app-sdk';

const packageDef = defineEnergyAppPackage({
    version: '1',
    packageName: 'solar-optimizer',
    // Optional: Internal documentation for developers (not shown to users)
    internalDescription: 'This app optimizes solar energy production using weather forecasts and AI predictions.',
    logo: './assets/logo.png',
    categories: [
        EnergyAppPackageCategory.Inverter,
        EnergyAppPackageCategory.EnergyManagement
    ],
    storeEntry: [
        {
            language: 'en',
            title: 'Solar Optimizer',
            shortDescription: 'Optimize your solar energy production',
            description: 'Advanced solar energy optimization with AI-driven predictions and real-time adjustments.'
        },
        {
            language: 'de',
            title: 'Solar Optimierer',
            shortDescription: 'Optimieren Sie Ihre Solarenergieproduktion',
            description: 'Erweiterte Solarenergie-Optimierung mit KI-gesteuerten Vorhersagen und Echtzeitanpassungen.'
        }
    ],
    // Permissions can be objects with internal comments (recommended for documentation)
    permissions: [
        { permission: EnergyAppPermissionTypeEnum.Modbus, internalComment: 'Required to read inverter registers via Modbus TCP' },
        { permission: EnergyAppPermissionTypeEnum.SendDataBusValues, internalComment: 'Used to publish inverter power values to the data bus' },
        { permission: EnergyAppPermissionTypeEnum.SubscribeDataBus, internalComment: 'Listens for battery state updates' },
        { permission: EnergyAppPermissionTypeEnum.Storage, internalComment: 'Stores configuration and historical optimization data' }
    ],
    // Note: Simple permission types are also supported for backwards compatibility:
    // permissions: [EnergyAppPermissionTypeEnum.Modbus, EnergyAppPermissionTypeEnum.Storage]
    options: {
        restrictedInternetAccess: {
            origins: ['api.weather.com', 'solar-forecasting.com']
        },
        deviceDetection: {
            modbus: [{
                // Optional, only on the first entry: how the entries and their matching
                // values combine. Default: RegistersOr_MatchingValuesOr.
                mode: EnergyAppPackageOptionsDeviceDetectionModbusModeEnum.RegistersAnd_MatchingValuesOr,
                unitIds: [1],
                registerAddress: 40001,
                registerSize: 2,
                type: 'string',
                matchingValues: ['SolarMax', 'SMA']
            }, {
                unitIds: [1],
                // `registerType` defaults to 'holding'; use 'input' for function code 4.
                registerType: 'input',
                registerAddress: 30053,
                registerSize: 2,
                type: 'UInt32BE',
                matchingValues: ['9401', '9402']
            }],
            mdns: [{
                // The Envoy advertises under a vendor-specific service type; without
                // `serviceType` the host never browses it and this rule can't fire.
                serviceType: '_enphase-envoy._tcp.local',
                key: 'serialnum',
                operation: 'startsWith',
                matchingValues: ['1224']
            }]
        }
    }
});
```

#### Package Categories

- `Inverter`: Solar inverter management
- `Wallbox`: EV charging station integration
- `Meter`: Energy metering applications
- `EnergyManagement`: Overall energy optimization
- `HeatPump`: Heat pump control systems
- `AirConditioning`: Air-conditioning units
- `BatteryStorage`: Battery management
- `ClimateControl`: HVAC and climate systems
- `DynamicElectricityTariff`: Dynamic / spot-price tariff providers
- `StaticElectricityTariff`: Fixed-price tariff providers
- `TemperatureSensor`: Standalone temperature sensors
- `SmartPlug`: Smart-plug appliances
- `Other`: Anything not covered above

### Permissions System

Energy Apps use a granular permissions system to control access to system resources:

#### Core Permissions

- **`Storage`**: Access persistent key-value storage
- **`NetworkDeviceDiscovery`**: Discover devices on the local network
- **`NetworkDeviceSearch`**: Search for specific network devices
- **`NetworkDeviceAccess`**: Access discovered network devices
- **`Modbus`**: Communicate via Modbus protocol

#### Data Bus Permissions

- **`SendDataBusValues`**: Send sensor data and measurements
- **`SubscribeDataBus`**: Listen to data from other devices
- **`SendDataBusCommands`**: Send control commands

#### Device Permissions

- **`Appliance`**: Manage appliances created by your package
- **`AllAppliances`**: Access all appliances in the system
- **`OcppServer`**: Run OCPP server for EV charging
- **`ChargingCard`**: Manage EV charging cards
- **`Vehicle`**: Access vehicle information
- **`Charge`**: Manage charging sessions

#### Command Permissions

- **`InverterControlCommands`**: Send inverter control commands (e.g. feed-in limit)
- **`BatteryControlCommands`**: Send battery / storage control commands
- **`ChargerControlCommands`**: Send wallbox / charger control commands

#### Networking & Protocol Permissions

- **`ModbusRtu`**: Communicate over Modbus RTU (serial)
- **`EebusDeviceManagement`**: Pair / discover / connect EEBUS devices
- **`EebusDataAccess`**: Read EEBUS use-case data
- **`EebusControl`**: Send EEBUS control commands (write features)
- **`Mqtt`**: Connect to the internal SDK MQTT broker or external brokers
- **`Bluetooth`**: Scan and talk to BLE peripherals
- **`Wifi`**: List known WiFi SSIDs
- **`Udp`**: Bind UDP sockets and exchange datagrams
- **`ChildProcess`**: Spawn child processes from the runtime
- **`Webhook`**: Receive webhooks posted to the app's endpoint on the enyo API

#### Data & Domain Permissions

- **`Timeseries`**: Query historical timeseries data
- **`EnergyPrices`**: Read current and forecast electricity prices
- **`ElectricityTariff`**: Manage electricity tariffs
- **`EnergyManager`**: Run as the active energy manager
- **`EnergyManagerInfo`**: Read information about the active energy manager
- **`WeatherForecastRegister`** / **`WeatherForecastUse`**: Publish / consume weather forecasts
- **`WeatherHistoryRegister`** / **`WeatherHistoryUse`**: Publish / consume observed (past) weather data
- **`PvForecastRegister`** / **`PvForecastUse`**: Publish / consume PV forecasts
- **`DynamicPriceForecastRegister`** / **`DynamicPriceForecastUse`**: Publish / consume dynamic-price forecasts
- **`PvSystemRegister`** / **`PvSystemUse`**: Register / read PV system configuration
- **`Savings`**: Publish and read back day-scoped savings reports
- **`EpexSpotPrices`**: Read EPEX SPOT day-ahead wholesale market prices
- **`GridFeeRegister`** / **`GridFeeUse`**: Publish / resolve dynamic grid fees (time-variable network charges)
- **`GridBottlenecks`**: Read the current and upcoming grid bottlenecks enyo core announced for the site's region
- **`CommandLog`**: Record and read back the commands apps issued to appliances
- **`Subscriptions`**: Read the subscriptions bought for the app on this device
- **`Room`**: Read the rooms of the home the customer set up in the enyo app
- **`RoomTemperatures`**: Read the current and past temperatures measured in those rooms
- **`TimeseriesStore`**: Store the app's own number and text timeseries and query them raw or aggregated

#### Site & Identity Permissions

- **`LocationZipCode`**: Read the site's zip-code-level location
- **`LocationCoordinates`**: Read the site's full coordinates
- **`SecretManager`**: Read developer-org secrets

The app's own signed identity ([`useAppIdentity()`](#useappidentity-energyappidentity)) needs no permission.

#### Internet Access

- **`RestrictedInternetAccess`**: Access specific internet domains only

## API Reference

### Lifecycle Management

#### `register(callback: (packageName: string, version: number, channel: EnyoPackageChannel, deviceId: string) => void | Promise<void>)`

Register a callback that executes when your Energy App starts. The callback receives the package name, version, release channel (`stable` / `beta` / …), and the device ID the package is running on. It may be `async`.

```typescript
energyApp.register(async (packageName, version, channel, deviceId) => {
    console.log(`${packageName} v${version} on ${channel} (device ${deviceId}) is now running`);
    // Initialize your app here
});
```

#### `onNetworkStatusChanged(listener: (online: boolean) => void | Promise<void>): string`

Subscribe to system-online transitions. Returns a listener ID. Pairs well with [`isSystemOnline()`](#issystemonline-boolean) for first-state, then deltas:

```typescript
const listenerId = energyApp.onNetworkStatusChanged((online) => {
    console.log(online ? 'System back online' : 'System went offline');
});
```

#### `onShutdown(callback: () => void | Promise<void>)`

Register cleanup logic for graceful shutdown. The callback may be sync or async. The runtime owns the shutdown lifecycle and invokes the callback when the app is stopped (since 1.59.0; earlier SDK versions hooked Node's `beforeExit` and `exit` directly).

```typescript
energyApp.onShutdown(async () => {
    // Close connections
    await modbusClient.disconnect();
    // Save final state
    await storage.save('lastShutdown', Date.now());
});
```

#### `updateEnergyAppState(state: EnergyAppStateEnum)`

Update your app's current state:

```typescript
import { EnergyAppStateEnum } from '@enyo-energy/energy-app-sdk';

// App needs configuration
energyApp.updateEnergyAppState(EnergyAppStateEnum.ConfigurationRequired);

// App is ready and running
energyApp.updateEnergyAppState(EnergyAppStateEnum.Running);
```

### System APIs

#### `isSystemOnline(): boolean`

Check system connectivity:

```typescript
if (energyApp.isSystemOnline()) {
    // Fetch remote data
    syncWithCloud();
} else {
    // Use cached data
    loadOfflineData();
}
```

#### `useFetch(): typeof fetch`

Get HTTP client with system configuration:

```typescript
const fetch = energyApp.useFetch();

const response = await fetch('https://api.weather.com/forecast', {
    method: 'GET',
    headers: { 'Authorization': 'Bearer token' }
});
```

#### `isZigbeeSupported(): Promise<boolean>` / `isMatterSupported(): Promise<boolean>`

Whether this box has a usable Zigbee radio, or a Matter controller. Not permission-gated, so an app can decide up front which guides and features to offer:

```typescript
if (await energyApp.isZigbeeSupported()) {
    // offer the Zigbee pairing guide, start useZigbee() listeners, …
}
```

#### `getSdkVersion(): string`

Get the SDK version:

```typescript
console.log(`Using SDK version: ${energyApp.getSdkVersion()}`);
```

### Device Communication

#### `useNetworkDevices(): EnergyAppNetworkDevice`

Discover and access network devices:

```typescript
const networkDevices = energyApp.useNetworkDevices();

// Discover devices
const devices = await networkDevices.discover();

// Search for specific device types
const inverters = await networkDevices.search({
    deviceType: 'inverter',
    manufacturer: 'SMA'
});

// Get device details
const deviceInfo = await networkDevices.getDeviceInfo(device.id);
```

#### `useDeviceTest(): EnergyAppDeviceTest`

Answer the host's "is this device yours, and did it yield appliances?" question.

Every other device API points outward — you scan, or you get notified, and you decide what to do next. This one is inverted: the host has detected a device it cannot identify on its own and calls **into** your app. Register one handler; it is used by the onboarding v2 `device-test` action, by background auto-detection, and by user-triggered re-tests (see `request.origin`).

```typescript
await energyApp.useDeviceTest().registerDeviceTestHandler(async (request) => {
    const devices: EnyoDeviceTestDeviceResult[] = [];
    const appliances: EnyoDeviceTestApplianceResult[] = [];

    for (const device of request.devices) {
        const identity = await readVendorRegisters(device);       // your protocol
        if (!identity) {
            devices.push({networkDeviceId: device.id, outcome: EnyoDeviceTestOutcomeEnum.NotSupported});
            continue;
        }

        const existing = await findApplianceForSerial(identity.serialNumber);
        const applianceId = await energyApp.useAppliances().save(buildAppliance(device, identity), existing?.id);

        appliances.push({
            applianceId,
            applianceType: EnyoApplianceTypeEnum.Inverter,
            disposition: existing
                ? EnyoDeviceTestApplianceDispositionEnum.Updated
                : EnyoDeviceTestApplianceDispositionEnum.Created,
            networkDeviceId: device.id
        });
        devices.push({
            networkDeviceId: device.id,
            outcome: existing
                ? EnyoDeviceTestOutcomeEnum.AppliancesAlreadyExisted
                : EnyoDeviceTestOutcomeEnum.AppliancesCreated,
            vendor: identity.vendor,
            model: identity.model,
            serialNumber: identity.serialNumber
        });
    }

    return {
        requestId: request.requestId,
        outcome: aggregateDeviceTestOutcome(devices),
        devices,
        appliances
    };
});
```

Rules worth respecting:

- **The host owns the clock.** `request.timeoutMs` is your budget; the host stops waiting when it expires and treats the run as `failed`. Your handler is *not* told, so bound socket timeouts and retries to fit and never leave connections open past the point where an answer could matter.
- **One handler per package.** Registering again replaces the previous one. Register during startup — a request arriving before registration is answered `failed`, which in a guided run means the installer sees the failure branch.
- **Answer for every device.** A twelve-device scan needs twelve verdicts; "three are mine, one needs a password, eight are the neighbour's printer" is the normal case.
- **`created` vs `already-existed` are different answers.** Both are successes, but the guide branches differently — one is "set up", the other "already set up".
- **Derive the aggregate with `aggregateDeviceTestOutcome()`.** Success dominates a sibling device's failure, and actionable outcomes outrank unactionable ones; hand-rolling that precedence is where the bugs are.
- **No permission is needed to register**, but the work inside needs `NetworkDeviceAccess` to reach a device and `Appliance` to create one. Without them, answer `access-not-granted` rather than throwing.

Validate a result during development with `validateDeviceTestResult(result, request)` — it catches contradictions like `appliances-created` with no created appliance, which would otherwise route an installer to a success screen for appliances that do not exist.

#### `useModbus(): EnergyAppModbus`

Access Modbus communication:

```typescript
const modbus = energyApp.useModbus();

// Connect to device
const client = await modbus.connect({
    host: '192.168.1.100',
    port: 502,
    unitId: 1
});

// Read holding registers
const registers = await client.readHoldingRegisters(1001, 10);

// Write single register
await client.writeSingleRegister(2001, 500);
```

##### Exceptions are data, not just failures

When a device *answers* but refuses an operation, the call rejects with a `ModbusExceptionError`
carrying the device's raw exception code. That is different from a timeout or a dropped socket, and
the distinction is the whole point: a permission probe is a write you expect to be refused.

```typescript
import {ModbusExceptionError} from '@enyo-energy/energy-app-sdk';

// May this connection write at all? Write a register back its own value and see.
const current = (await client.readHoldingRegisters(43006, 1)).readUInt16BE(0);
try {
    await client.writeSingleRegister(43006, current);
    controlAllowed = true;                       // the write landed
} catch (error) {
    if (error instanceof ModbusExceptionError) {
        controlAllowed = false;                  // refused by the device, e.g. code 0x80
    } else {
        throw error;                             // the link is broken — a different problem
    }
}
```

Vendor-specific codes are passed through unvalidated (Huawei answers `0x80` for "permission
authentication failure or permission expiration", which is outside the standard `0x01`…`0x0B`
range). An exception response never recycles the socket.

##### Vendor function codes: `sendRawPdu()`

Some devices reserve a function code of their own for things the standard eight codes cannot
express — most commonly an installer login that must succeed before any control write is accepted.
`sendRawPdu()` puts one PDU on the wire verbatim and hands back the raw answer, on the connection
the SDK already owns:

```typescript
const response = await client.sendRawPdu(0x41, Buffer.from([0x24, ...challengeBytes]));

if (response.exceptionCode !== undefined) {
    // The device refused. Expected often enough that it is a result, not a throw.
    console.warn(`Vendor command refused with 0x${response.exceptionCode.toString(16)}`);
} else {
    parseVendorReply(response.payload);
}
```

- The SDK knows nothing about the vendor. Sub-commands, digests and keepalives stay in your app.
- The call queues on the same per-connection chain as every other request, so `noParallelRequests`
  and `waitBetweenMessagesMs` hold — a login can never interleave with a block read that is already
  in flight.
- Request payloads are **never logged**; only the function code and the payload length are. Vendor
  handshakes carry credential digests.
- Payloads are capped at `MODBUS_MAX_PDU_PAYLOAD_BYTES` (252), keeping the frame inside the 253-byte
  Modbus PDU limit. Function codes must be 1…127.
- It needs the same `Modbus` permission as the rest of the Modbus surface — an app that can already
  call `writeMultipleRegisters` can write any holding register, so this grants reach, not privilege.

##### Knowing when the socket was replaced

Anything the device tracks per *connection* rather than per device — a vendor login above all — dies
silently when the socket is recycled. The next write simply comes back refused. `onReconnect()` is
the signal that lets you re-establish it beforehand:

```typescript
const stopListening = client.onReconnect(() => {
    // Permission was granted to the old socket and is gone with it.
    authenticated = false;
    void loginAgain();
});

// Or check after the fact, without keeping a listener alive:
const before = client.connectionGeneration();
await doSomething();
if (client.connectionGeneration() !== before) {
    // The socket was replaced in the meantime; connection-scoped state is void.
}
```

Listeners are dropped automatically on `disconnect()`, and `onReconnect()` returns a function that
removes just yours.

#### `useOcpp(): EnergyAppOcpp`

Handle OCPP charging station communication:

```typescript
const ocpp = energyApp.useOcpp();

// Start OCPP server
const server = ocpp.createServer({
    port: 8080,
    onChargePointConnect: (chargePointId) => {
        console.log(`Charge point ${chargePointId} connected`);
    }
});

// Send remote commands
await server.sendRemoteStartTransaction(chargePointId, {
    connectorId: 1,
    idTag: 'user123'
});
```

### Data Management

#### `useStorage(): EnergyAppStorage`

Persistent key-value storage:

```typescript
const storage = energyApp.useStorage();

// Save configuration
await storage.save('config', {
    inverterHost: '192.168.1.100',
    pollInterval: 30000
});

// Load configuration
const config = await storage.load<ConfigType>('config');

// List all keys
const keys = await storage.listKeys();

// Remove data
await storage.remove('oldData');
```

#### `useDataBus(): EnergyAppDataBus`

Send and receive system-wide data:

```typescript
const dataBus = energyApp.useDataBus();

// Send inverter data
dataBus.sendMessage([{
    messageType: 'InverterValuesUpdateV1',
    applianceId: 'inverter-1',
    timestamp: Date.now(),
    values: {
        powerW: 3500,
        energyWh: 25000,
        voltageV: 230
    }
}]);

// Listen for battery updates
const listenerId = dataBus.listenForMessages(
    ['BatteryValuesUpdateV1'],
    (message) => {
        console.log('Battery SoC:', message.values.stateOfCharge);
    }
);

// Stop listening
dataBus.unsubscribe(listenerId);
```

#### `useInterval(): EnergyAppInterval`

Manage recurring tasks:

```typescript
const interval = energyApp.useInterval();

// Create recurring data collection
const intervalId = interval.createInterval('30s', (clockId) => {
    collectSensorData();
});

// Stop interval
interval.stopInterval(intervalId);
```

**Available intervals**: `'1s'`, `'5s'`, `'10s'`, `'30s'`, `'1m'`, `'5m'`, `'1hr'` (defined by the `IntervalDuration` type — any other string is rejected).

### Energy Resources

#### `useAppliances(): EnergyAppAppliance`

Manage energy appliances:

```typescript
const appliances = energyApp.useAppliances();

// Register new appliance
const applianceId = await appliances.save({
    name: [{ language: 'en', name: 'Solar Inverter' }],
    type: 'inverter',
    manufacturer: 'SMA',
    model: 'SB5000',
    networkDevice: deviceInfo
}, undefined);

// List your appliances
const myAppliances = await appliances.list();

// Get appliance details
const appliance = await appliances.getById(applianceId);

// Remove appliance
await appliances.removeById(applianceId);
```

#### `useVehicle(): EnergyAppVehicle`

Access electric vehicles and the charging behaviour configured on them:

```typescript
const vehicles = energyApp.useVehicle();

// Get all vehicles
const vehicleList = await vehicles.list();

// Get vehicle details
const vehicle = await vehicles.getById(vehicleId);

// How this car wants to be charged — the behaviour travels with the car,
// not with the wallbox it happens to be plugged into
vehicle?.defaultChargeMode;          // EnyoChargeModeEnum
vehicle?.defaultChargeLimitPercent;  // target SoC for every session
vehicle?.priceLimitMode;             // how the ceiling is expressed, or none
vehicle?.priceLimitCtPerKwh;         // ct/kWh ceiling, under 'ct-per-kwh'
vehicle?.priceLimitSharePercent;     // cheapest n % of the day, under 'cheapest-share'
vehicle?.immediateReserveKwh;        // full-power reserve before any mode
vehicle?.minChargingCurrentAmpere;   // lowest current per phase the car accepts
vehicle?.cannotBePaused;             // true: never pause a started session
vehicle?.phaseSwitchDisabled;        // true: never switch phases while charging
vehicle?.departureTimeHHmm;          // daily deadline, wall-clock "07:30"
vehicle?.departureTimezone;          // IANA zone the time is read in

// State of charge is a reading with an age, not a property of the car
const soc = await vehicles.getSoc(vehicleId);
if (soc && Date.now() - Date.parse(soc.measuredAtIso) < 60 * 60 * 1000) {
    console.log(`${soc.socPercent} % as of ${soc.measuredAtIso}`);
}
```

`EnergyAppVehicle` is read-only — there is no `update()`. An app that can read
the car (ISO 15118, a manufacturer integration, OCPP meter values carrying SoC)
**writes a state of charge by publishing `VehicleSocUpdateV1` on the data bus**,
and the host makes it readable through `getSoc()`:

```typescript
energyApp.useDataBus().sendMessage([{
    type: 'message',
    message: 'VehicleSocUpdateV1',
    data: {
        vehicleId,
        socPercent: 62,
        // optional: remaining range in km, when the source reports it (e.g. Smartcar)
        rangeKm: 280,
        // omit only when the reading came straight off the wire
        measuredAtIso: new Date().toISOString(),
    },
}]);
```

That message is the only write path for a state of charge; it needs the
`SendDataBusValues` permission. `getSoc()` resolves to `undefined` when nothing
is known — an ordinary answer for a car with no SoC source, not an error.

The vehicle's battery size is written the same way: publish
`VehicleBatterySizeUpdateV1` with the usable capacity in watt-hours, and the
host stores it on the vehicle (replacing the previous value, including one the
user entered). It is read back as `batterySizeKwh`.

```typescript
energyApp.useDataBus().sendMessage([{
    type: 'message',
    message: 'VehicleBatterySizeUpdateV1',
    data: {vehicleId, batterySizeWh: 75_000},
}]);
```

##### Car integrations: pairing a vehicle

A package in the `vehicle` category talks to a manufacturer's cloud and links
one of its cars to a vehicle the user already created. It does not invent
vehicles and it does not go looking for them — the flow starts with the user:

1. The user signs into the vendor account (`useAuthenticationV2()`, OAuth or
   credentials). When pairing fails with `not-authenticated`, return the
   `authenticationKey` so the enyo app opens the right sign-in.
2. The user picks one of their vehicles in the enyo app and chooses this
   package to link it to. Which packages are offered comes from the brand
   declared in `compatibility` — see below.
3. The host calls the handler registered with `onPairVehicle()`.
4. The handler finds the matching car in the account and answers.

```typescript
const vehicles = energyApp.useVehicle();

vehicles.onPairVehicle(async (vehicle, selection, context) => {
    // The brand the user selected in the enyo app, from the package's `compatibility`
    // vendors — lets an aggregator package pick the right vendor API.
    const cars = await vendorApi.listVehicles(context?.vendorName);

    // Several cars in the account and nothing to tell them apart —
    // hand the choice back to the user instead of guessing
    if (cars.length > 1 && !selection) {
        return {
            paired: false,
            failureReason: EnyoVehiclePairFailureReasonEnum.SelectionRequired,
            candidates: cars.map(c => ({
                externalId: c.id,
                displayName: c.name,
                vin: c.vin,
            })),
        };
    }

    const car = selection
        ? cars.find(c => c.id === selection.externalId)
        : cars[0];

    if (!car) {
        return {
            paired: false,
            failureReason: EnyoVehiclePairFailureReasonEnum.NoMatchingVehicle,
        };
    }

    startPolling(car.id, vehicle.id);
    return {
        paired: true,
        externalId: car.id,
        vin: car.vin,
        displayName: car.name,
        // only what you actually read — an invented figure is planned against
        batterySizeKwh: car.batteryKwh,
        maxChargingPowerKw: car.maxChargeKw,
    };
});
```

The handler is called a second time with `selection` after the user picks from
`candidates`. A package serving single-car accounts can ignore the parameter.
`context.vendorName` is the vendor the user selected and is passed on both calls; it is
also kept on the link (`EnyoLinkedVehicle.vendorName`) so the package can read it back
after a restart.

Once paired, the package has the `vehicleId` it was always missing and publishes
readings the normal way — `VehicleSocUpdateV1`, keyed by that id. Nothing about
the write path changes.

**Unlinking works from both sides.** The user can unlink one car or sign out of
the vendor account; the package can drop a link it can no longer serve:

```typescript
// The user unlinked a car, deleted the vehicle, or signed out.
// The link is already gone — this is a notification, not a veto.
vehicles.onUnpairVehicle(async (link, reason) => {
    stopPolling(link.externalId);
    if (reason !== EnyoVehicleUnpairReasonEnum.SignOut) {
        await vendorApi.revokeVehicleAccess(link.externalId);
    }
});

// The car vanished from the vendor account, or the vendor revoked access.
// Does NOT call onUnpairVehicle — the package already knows.
// The reason decides how a billed car is billed — see "What a removal means for billing".
await vehicles.unpairVehicle(vehicleId, EnyoVehiclePackageUnpairReasonEnum.VehicleNotFound);
await vehicles.unpairVehicle(otherVehicleId, EnyoVehiclePackageUnpairReasonEnum.AccessRevoked);

// Handlers only fire on change, so pick the links back up after a restart
for (const link of await vehicles.listLinkedVehicles()) {
    startPolling(link.externalId, link.vehicleId);
}
```

`listLinkedVehicles()` is not a convenience: without it a package that restarted
has no idea which cars it is responsible for, and sits idle on a vehicle the
user believes is connected.

**`signOut()` cascades.** Signing out drops every link the package holds, with
one `onUnpairVehicle` call per link carrying
`EnyoVehicleUnpairReasonEnum.SignOut`. The vendor session is already gone at
that point, so stop polling rather than call the vendor's API.

Pairing needs the `VehicleIntegration` permission; reading vehicles needs only
`Vehicle`.

##### Declaring supported brands

Declare every brand the package serves. Where you know the model line-up, list the models
with their **model years** — a model name alone is ambiguous, because the same name is sold
across generations that talk to different APIs. Give each generation its own entry; the same
`modelName` may appear more than once as long as the `modelYears` ranges do not overlap.
Leave out `to` while a model is still built.

```typescript
categories: [EnergyAppPackageCategory.Vehicle],
compatibility: [{
    vendorName: 'Volkswagen',
    defaultEnergyApp: true,
    models: [
        {modelName: 'ID.3', modelYears: {from: 2020, to: 2023}, features: [EnergyAppModelFeatureEnum.VehicleSocReadout]},
        {modelName: 'ID.3', modelYears: {from: 2024}, features: [EnergyAppModelFeatureEnum.VehicleSocReadout]},
    ],
}, {
    // Brand-wide support: an empty `models` array reads as "every car of this brand".
    vendorName: 'Tesla',
    defaultEnergyApp: true,
    models: [],
}],
```

When the user picked a model and year in the enyo app, the pair handler receives them as
`context.modelName` and `context.modelYear` next to `context.vendorName`.

Set `features` honestly — a brand whose API only reports SoC
(`VehicleSocReadout`) should not look like one that can also start a charge
(`VehicleChargeStartStop`). See `EnergyAppModelFeatureEnum`'s vehicle group, and validate
the list with `validatePackageCompatibility()` (see [Compatibility Declaration](#compatibility-declaration)).

##### Charge modes

Three modes, one meaning each, identical with and without a dynamic tariff — a
tariff changes only what happens *inside* a mode:

| UI (German) | `EnyoChargeModeEnum` | Behaviour |
|---|---|---|
| **Sofort laden** | `Immediate` | Full power, no optimisation, no deadline. |
| **Nur Sonne** | `PriceLimit` | Strictly PV surplus. Never imports, has no deadline, never has to finish "in time". A price ceiling is meaningless here and is ignored. |
| **Sonne zuerst** | `CostOptimized` | PV first; whatever is missing by the deadline comes from the grid — in the cheapest hours with a dynamic tariff, as late as possible without one. Takes an **optional** ceiling. |

- **The ceiling belongs to `CostOptimized`**, the only mode that imports at all,
  and it is optional there: "Preisgrenze: Aus" is a normal answer, not a missing
  value — spelled as `priceLimitMode` being absent.
- **A ceiling has two spellings**, picked by `priceLimitMode`
  (`EnyoPriceLimitModeEnum`) and mutually exclusive:
  `ct-per-kwh` reads `priceLimitCtPerKwh` ("never above 25 ct/kWh"), while
  `cheapest-share` reads `priceLimitSharePercent` ("only the cheapest 25 % of
  the day"). An absolute ceiling says exactly what the user pays but may select
  no hours at all on a uniformly expensive day; a relative one always selects
  some hours but says nothing about what they cost. A relative ceiling ranks the
  intervals *known* for the day, so its effective threshold moves as later
  prices publish — re-evaluate it instead of resolving it once at session start.
- **`PriceLimit` without a ceiling is strict PV-only** — an instruction, not an
  under-specified state. It exists as its own mode rather than as "`CostOptimized`
  at 0 ct" because the 0 ct spelling breaks the moment wholesale prices go
  negative, which is exactly when the customer would be glad to import.
- **An immediate reserve runs ahead of every mode.** With
  `immediateReserveKwh > 0` on the vehicle, the session charges at full power
  until that much energy has gone in — counted from the SoC at plug-in — and
  only then hands over to the selected mode. That includes "Nur Sonne": the
  driver may have to leave unexpectedly and the sun is not a guarantee.

The values reach an app already resolved, per session, on `StartChargeV1`
(`startSocPercent`, `targetSocPercent`, `priceLimitMode` + the ceiling it names)
and on `ChangeChargeModeV1` (the ceiling only — the plug-in SoC is fixed for the
duration of a session and a mode change must never move it). The host merges
session, vehicle and wallbox first, so an app never reproduces the precedence
rules.

Charge preferences are **not** energy manager settings. The vehicle and the
wallbox carry the same set, `EnyoChargePreferences`, which both `EnyoVehicle`
and `EnyoChargerApplianceMetadata` extend:

| Field | Meaning |
|---|---|
| `defaultChargeMode` | `EnyoChargeModeEnum` applied when a session starts without one |
| `defaultChargeLimitPercent` | target SoC for every session, 0–100 |
| `priceLimitMode` | `ct-per-kwh` \| `cheapest-share`, absent = no ceiling |
| `priceLimitCtPerKwh` | ceiling in **ct/kWh**, read under `ct-per-kwh` |
| `priceLimitSharePercent` | cheapest n % of the day (1–100), read under `cheapest-share` |
| `immediateReserveKwh` | energy charged at full power after plug-in, before any mode |
| `departureTimeHHmm` + `departureTimezone` | daily deadline, wall-clock `"07:30"` + IANA zone |

Each preference resolves **session → vehicle → wallbox**: the wallbox values are
the fallback for a car that is not recognised or has none of its own. The
wallbox metadata is their only home there — there is no separate
default-charge-mode API.

One validator checks both:

```typescript
validateChargePreferences(vehicle);             // {ok, errors, warnings}
validateChargePreferences(charger.metadata);    // the same checks for a wallbox
assertValidChargePreferences(vehicle);          // throws ChargePreferencesValidationError
```

It rejects malformed values (non-enum modes, a charge limit outside 0–100, a
non-finite ct/kWh price, a share outside 1–100, a negative reserve, a time that
is not `HH:mm`, an unknown IANA timezone) and warns about likely mistakes: a
ceiling the `priceLimitMode` does not read or a mode without its value, a
ct/kWh price outside −100…200 (a EUR/kWh mix-up), a reserve above 200 kWh (a
Wh mix-up), a charge limit of 0, or a time without a timezone.

#### `useCharge(): EnergyAppCharge`

Manage charging sessions:

```typescript
const charging = energyApp.useCharge();

// Open a session when the charger reports a StartTransaction
const charge = await charging.startCharge({
    applianceId: 'appliance-42',
    transactionId: 'tx-1',
    meterStartValueWh: 1_204_000,
    connectorId: 1,
});

// Close it when the charger reports a StopTransaction
const finished = await charging.stopCharge(charge.id, {
    meterEndValueWh: 1_215_500,
    energyDeliveredWh: 11_500,
});
console.log(`${finished.totalEnergyKwh} kWh for ${finished.paidPriceEuroCent} ct`);

// The session a charger is running right now, if any
const active = await charging.findActiveCharge('appliance-42');

// A session that spans several OCPP transactions (reconnect, re-authorization)
await charging.addTransactionIdToActiveCharge('appliance-42', 'tx-2');

// Read the history
const completed = await charging.list({
    applianceId: 'appliance-42',
    status: EnyoChargeStatus.Completed,
});
```

**Energy and cost totals are the host's to compute, never the app's.**
`stopCharge()` derives `totalEnergyKwh` and `paidPriceEuroCent` from the
session's meter readings and the electricity tariff in force while the energy
flowed. Pass readings — `meterEndValueWh`, and `energyDeliveredWh` when the
charger reports it — and let the host price them. An app that computes its own
totals makes the customer's bill depend on which app closed the session.

The same division applies to the samples in `meterValues`: leave `pricePerKwh`
and `chargingCostEuro` unset and the host resolves the tariff for each sample's
15-minute slot itself. `powerW` and `voltageL1..L3` are optional — write them
when the charger reports them; when omitted the host keeps whatever it already
recorded for that timestamp.

`startCharge()` is idempotent on `applianceId` + `transactionId`, so a repeated
StartTransaction returns the running session instead of opening a second one.
`save()` remains a whole-object update for a session that already exists; it
offers no uniqueness guarantee, so do not open sessions with it.

**A session records the answers it ran under**, so a listener sees what the
customer actually chose rather than only what the charger measured:

| Field | Meaning |
|---|---|
| `startSocPercent` / `targetSocPercent` | The SoC the session started from and was to reach. Fixed for the session. |
| `priceLimitMode` | Which ceiling applied — `ct-per-kwh`, `cheapest-share`, or absent for none. |
| `priceLimitCtPerKwh` / `priceLimitSharePercent` | The ceiling itself, read according to the mode. |
| `maxChargingPowerW` | The power the user dialled, in **Watts**. `Immediate` only. |
| `vehicleAssignment` | `detected` \| `manual` \| `unknown` — how the session found its car. |
| `detectedVehicleCurrentLimitA` | The ampere limit (per phase) the car itself held the session to, as the charging app detected it. A detection, not a setting; only ever rises within a session. |

These mirror the fields on `StartChargeV1`: the command says what a session was
asked for, the charge says what it ran with. `maxChargingPowerW` is the opening
figure only — the energy manager's `SetChargerAvailablePowerV2` envelope still
bounds the session and overrides it. Watch the units: this one is watts, while
`EnyoChargeScheduleEntry.limitAmpere` and `detectedVehicleCurrentLimitA` are
amperes per phase and the superseded `ChangeChargingPowerV1` is kW.

React to charging sessions as they happen:

```typescript
const charge = energyApp.useCharge();

const startedId = charge.listenForChargeStarted((session) => {
    console.log(`charging started on ${session.applianceId}`);
});

const updatedId = charge.listenForChargeUpdated((session) => {
    const latest = session.meterValues?.at(-1);
    console.log(`now at ${latest?.valueWh} Wh`);
});

const stoppedId = charge.listenForChargeStopped((session) => {
    if (session.status === EnyoChargeStatus.Completed) {
        console.log(`delivered ${session.totalEnergyKwh} kWh`);
    }
});

// later
charge.removeListener(startedId);
```

The three events are disjoint: `listenForChargeUpdated` fires only for changes to a
*running* session (meter values, charge mode, smart-charging schedule, additional
transaction IDs), never for the start or the end, so a handler never sees the same
event twice. Check `session.status` in the stopped listener — `Completed` and
`Failed` both end a charge. Meter updates can arrive every few seconds, so keep
the update callback cheap.

#### `useChargingCard(): EnergyAppChargingCard`

Read registered charging cards and pair new RFID cards:

```typescript
const chargingCards = energyApp.useChargingCard();

// List all registered charging cards
const cards = await chargingCards.list();

// Get a single card
const card = await chargingCards.getById('card-id');

// Handle pairing requests coming from the app
const listenerId = chargingCards.listenForPairingStarted(async (request) => {
    // Put the reader into pairing mode and wait for a card to be presented.
    // Resolve with the RFID read from the card - the host assigns it to
    // request.chargingCardId and clears its pendingRegistration flag.
    return await charger.enterPairingMode(request.applianceId, request.timeoutMs);
});

chargingCards.removeListener(listenerId);
```

Reject the promise returned by the pairing listener when no card was presented or
the charger refused to enter pairing mode - the host then reports the attempt as
failed and leaves the card pending. A package managing several chargers should
check `request.applianceId` and reject requests for appliances it does not own.

### User Features

#### `useAuthenticationV2(): EnergyAppAuthenticationV2`

Manage the sign-ins (vendor accounts, API keys, OAuth logins) the package needs. Each *authentication* is identified
by a key the package chooses and lists what it is used for: the whole package, or any number of appliances and
vehicles. Each has its own state, which the host persists and shows to the user together with the translated name,
description and state explanation (`de` / `en`).

| State | Meaning |
|---|---|
| `Unauthenticated` | Nobody signed in yet, or the user signed out. |
| `Authenticated` | The sign-in works for every target. |
| `ReauthenticationRequired` | A sign-in that used to work was lost; the user has to sign in again. |
| `AuthenticationFailed` | The last attempt failed; see `failureReason`. |

```typescript
const auth = energyApp.useAuthenticationV2();

// Check submitted credentials (one listener for all authentications of the package).
auth.listenForAuthenticationResponse(async (response) => {
    const session = await vendor.login(response.usernamePassword!);
    return session.ok
        ? {state: EnyoAuthenticationV2StateEnum.Authenticated, accountName: session.email}
        : {state: EnyoAuthenticationV2StateEnum.AuthenticationFailed, failureReason: 'invalidCredentials'};
});

// One login for two cars. Upsert on every start; the state is kept.
await auth.upsert({
    authenticationKey: 'vendor-account',
    targets: [{type: 'vehicle', vehicleId: 'veh-1'}, {type: 'vehicle', vehicleId: 'veh-2'}],
    name: [{language: 'de', value: 'Hersteller-Konto'}, {language: 'en', value: 'Vendor account'}],
    description: [
        {language: 'de', value: 'Mit diesem Konto lesen wir den Ladestand deiner Fahrzeuge.'},
        {language: 'en', value: 'We use this account to read the state of charge of your vehicles.'},
    ],
    authenticationType: 'oauth',
    oauth: {},
});
await auth.requestAuthentication('vendor-account');

// Which sign-ins does a vehicle have, and do they work?
const forCar = await auth.list({vehicleId: 'veh-1'});

// Add a newly paired car to the same login, with the vendor's ids for it.
// externalIds are stored per target and come back with list()/get() — never put secrets there.
await auth.addTargets('vendor-account', [
    {type: 'vehicle', vehicleId: 'veh-3', externalIds: {userId: 'u-4711', vendorVehicleId: 'LRW123'}},
]);
```

To ask the user to sign in again, call `requireReauthentication(key, {reason, stateReason?, affectedTargets?})`. It
sets `ReauthenticationRequired` and opens the sign-in in one step, also while the authentication is still
`Authenticated`:

| Situation | `reason` |
|---|---|
| Token expired or revoked, refresh failed | `sessionExpired` |
| More rights needed, e.g. new OAuth scopes, or access to one car revoked | `insufficientPermissions` |
| Vendor wants an action first (terms, e-mail verification) | `accountActionRequired` |

Pass `affectedTargets` when only some appliances or vehicles are affected. The user's new sign-in arrives at
`listenForAuthenticationResponse`; answering `Authenticated` ends the re-authentication. For an OAuth permission
update, request the new scopes when building the authorize URL in `listenForOauthStart`.

Validate a definition locally with `validateAuthenticationV2Definition()` / `assertValidAuthenticationV2Definition()`.
`signOut(key)` signs out of one authentication only; for a vehicle package it unpairs only the vehicles of that
authentication. For a lost sign-in, see [Lost sign-in](#lost-sign-in).

#### `useAuthentication(): EnergyAppAuthentication` (deprecated)

The v1 API knows a single package-wide state. Use `useAuthenticationV2()` instead. Sign-ins created through v1 appear
in v2 under the key `legacy` (or `legacy:appliance:<applianceId>`, see `legacyAuthenticationV2Key()`).

#### `useSettings(): EnergyAppSettings`

Manage app settings and configuration:

```typescript
const settings = energyApp.useSettings();

// Add setting configuration
await settings.addSettingConfig({
    name: 'pollInterval',
    displayName: [{ language: 'en', name: 'Poll Interval (seconds)' }],
    type: 'number',
    defaultValue: '30',
    validation: {
        min: 10,
        max: 300
    }
});

// Update setting value
await settings.updateSetting('pollInterval', '60');

// Listen for setting changes
settings.listenForSettingsChanges((settingName, newValue) => {
    console.log(`Setting ${settingName} changed to ${newValue}`);
});

// Get all settings
const allSettings = await settings.getSettingsConfig();
```

##### Action settings (buttons)

A setting of type `'action'` renders as a button for a one-off command (restart a device, start a self-test, …). Every tap writes the current time as an ISO 8601 string to the setting, so each tap arrives as a change event — react to the event, not to the stored value.

Use an action only for something that *happens*. Anything that has a state the user turns on or off (e.g. "charging cable locked") is a `checkbox`, not an action.

```typescript
await settings.addSettingConfig({
    name: `restart-${applianceId}`,
    applianceId,
    type: 'action',
    required: false,
    fieldName: [{ language: 'en', value: 'Restart wallbox' }, { language: 'de', value: 'Wallbox neu starten' }],
    actionOptions: {
        buttonCaption: [{ language: 'en', value: 'Restart now' }, { language: 'de', value: 'Jetzt neu starten' }],
        // optional: ask before triggering
        confirmationText: [{ language: 'en', value: 'Restart the wallbox?' }, { language: 'de', value: 'Wallbox neu starten?' }],
    },
});

settings.listenForSettingsChanges((event) => {
    if (event.settingName === `restart-${applianceId}`) {
        void restartWallbox();
    }
});
```

##### Expert settings and onboarding

These two optional flags work on a single setting and on a setting group:

- `expertSetting: true` hides the setting from the default view and shows it only in the expert / advanced section,
  e.g. for installers.
- `showInOnboarding: true` shows the setting during onboarding, so the user can set it while setting up the app.

A setting without its own value inherits the flag from its group. A value set on the setting overrides the group's.
Both default to `false`.

```typescript
await settings.addSettingGroup({
    groupName: 'modbus',
    caption: [{ language: 'en', value: 'Modbus' }, { language: 'de', value: 'Modbus' }],
    expertSetting: true,                 // all settings of the group are expert settings ...
    settings: [
        {
            name: 'modbus-host',
            type: 'text',
            required: true,
            fieldName: [{ language: 'en', value: 'IP address' }, { language: 'de', value: 'IP-Adresse' }],
            expertSetting: false,        // ... except this one, which overrides the group
            showInOnboarding: true,
        },
        {
            name: 'modbus-unit-id',
            type: 'integer',
            required: false,
            fieldName: [{ language: 'en', value: 'Unit ID' }, { language: 'de', value: 'Unit-ID' }],
        },
    ],
});
```

#### `useConfigurationManager(): EnergyAppConfigurationManager`

Register **internal**, non user-facing configurations for your package and react to value changes. Unlike `useSettings()`, configurations registered here are NOT rendered in the Energy App UI — they are intended for values the package itself reads and writes at runtime (e.g. internal feature toggles, tuning parameters, calibration values) and need to be persisted across restarts.

Each configuration is addressed by a unique `key` and is either of type `number` (with optional `minValue` / `maxValue` / `step` constraints) or `select` (with a fixed list of allowed `selectOptions`).

```typescript
const configManager = energyApp.useConfigurationManager();

// Register the full set of internal configurations in a single call
await configManager.registerConfigurations([
    {
        key: 'pollIntervalMs',
        type: 'number',
        defaultValue: 5000,
        numberOptions: { minValue: 1000, maxValue: 60000, step: 1000 }
    },
    {
        key: 'logLevel',
        type: 'select',
        defaultValue: 'info',
        selectOptions: [
            { value: 'debug' },
            { value: 'info' },
            { value: 'warn' },
            { value: 'error' }
        ]
    }
]);

// Read the current (or default) value for a configuration
const pollInterval = await configManager.getConfiguration('pollIntervalMs');

// React to value changes
configManager.onConfigurationChanged(event => {
    console.log(
        `Configuration ${event.key} changed from ${event.previousValue} to ${event.newValue}`
    );
});

// Remove configurations (e.g. on cleanup or after a migration)
await configManager.unregisterConfigurations(['logLevel']);
```

#### `useElectricityPrices(): EnergyAppElectricityPrices`

Access electricity pricing information:

```typescript
const prices = energyApp.useElectricityPrices();

// Get current electricity price
const currentPrice = await prices.getCurrentPrice();

// Get price forecast
const forecast = await prices.getPriceForecast({
    hoursAhead: 24
});

// Listen for price changes
prices.onPriceChange((newPrice) => {
    console.log(`New electricity price: ${newPrice.pricePerKwh} €/kWh`);
});
```

#### `useNotification(): EnergyAppNotification`

Send notifications to users. Every category must be registered before it is used; the host uses the category for the
user's on/off switch and for rate limits.

```typescript
const notifications = energyApp.useNotification();

notifications.registerNotificationCategory({
    category: 'connection-issue',
    name: [
        { language: 'en', name: 'Connection issue' },
        { language: 'de', name: 'Verbindungsproblem' }
    ]
});

const notificationId = notifications.sendNotification(
    'connection-issue',
    { applianceId, target: { type: 'appliance-settings', applianceId } },
    [
        { language: 'en', title: 'Inverter offline', body: 'Inverter communication lost - please check the connection.' },
        { language: 'de', title: 'Wechselrichter offline', body: 'Keine Verbindung zum Wechselrichter - bitte Verbindung prüfen.' }
    ]
);
```

Categories:

| Category | Use when |
|---|---|
| `connection-issue` | An appliance, gateway or upstream service is unreachable. |
| `onboarding-required` | The user has to complete (or revisit) an onboarding flow. |
| `charging-issue` | The app asked a charger to charge, but it is not charging. See [Charging issues](#charging-issues). |
| `battery-issue` | The app commanded a battery, but it does not follow the command. See [Battery issues](#battery-issues). |
| `authentication-required` | A sign-in that used to work was lost. See [Lost sign-in](#lost-sign-in). |

Targets (`options.target`) decide where tapping the notification leads:

| Target | Opens |
|---|---|
| `{ type: 'onboarding', onboardingName }` | A registered onboarding guide. |
| `{ type: 'energy-app-settings' }` | The package's own settings. |
| `{ type: 'appliance-settings', applianceId }` | The settings screen of an appliance. |
| `{ type: 'appliance', applianceId }` | The live view of an appliance (current state, power and session). |
| `{ type: 'authentication', authenticationKey? }` | The pending sign-in of an authentication, created with `useAuthenticationV2().requestAuthentication()`. (v1: `applianceId?`) |
| `{ type: 'subscription-offer', planKey }` | The offer screen for a subscription plan. |

`sendNotification` throws an `EnyoNotificationSendError` with `type: 'not-registered'` if the category was not
registered, or `type: 'rate-limit'` if the host's rate limit for the category is exceeded.

##### Charging issues

Only the app that decided a charger should charge knows that it should be charging, so the app sends
`charging-issue` notifications. The host relies on these rules and does not re-check them. Send one only when
**all** of the following hold:

- The app itself asked the charger to charge: it sent a start or resume, or it is giving the charger more than 0 W.
- The charger has stayed non-charging for at least 5 minutes after that request (status is not `Charging`, or it is
  `Charging` but draws almost no power).
- The charger is not `Suspended` with reason `EnyoChargerApplianceSuspendedReasonEnum.Ev`: the car is full or paused
  charging itself, which is not a fault.
- No grid-operator limit (§14a / `GridOperatorPowerLimitationV1`) is currently pushing the charger to 0.

Send it **at most once per plug-in**: wait until the charger is `Available` again (car unplugged) before sending
another one for that appliance. Always pass `applianceId` and the `appliance` target. The host drops more than one
`charging-issue` per appliance per 30 minutes with a `rate-limit` error.

```typescript
const notification = energyApp.useNotification();

notification.registerNotificationCategory({
    category: 'charging-issue',
    name: [
        {language: 'de', name: 'Ladeprobleme'},
        {language: 'en', name: 'Charging issues'},
    ],
    description: [
        {language: 'de', name: 'Ladeprobleme', description: 'Wenn dein Auto nicht lädt, obwohl es laden sollte.'},
        {language: 'en', name: 'Charging issues', description: 'When your car is not charging although it should.'},
    ],
});

notification.sendNotification(
    'charging-issue',
    {applianceId, target: {type: 'appliance', applianceId}},
    [
        {language: 'de', title: 'Dein Auto lädt nicht', body: 'Die Wallbox sollte gerade laden, tut es aber nicht. Prüfe bitte Auto und Ladekabel.'},
        {language: 'en', title: 'Your car is not charging', body: 'The wallbox should be charging right now but isn\'t. Please check the car and the charging cable.'},
    ],
);
```

##### Battery issues

`battery-issue` follows the same idea for home batteries. Send one only when **all** of the following hold:

- The app itself commanded the battery (`SetStorageControlV2` with mode `Controlled`, or one of the other storage
  commands) and that command is still in effect. Never while the battery runs on `Auto`.
- For at least 5 minutes the battery has not followed it, judged by `batteryPowerW` in `BatteryValuesUpdateV1`:
  not charging on `Charge`, not discharging on `Discharge`, or moving power noticeably on `Hold`.
- The battery is not simply at its limit: no charge command at or above `maxSoC` (or 100 %), no discharge command
  at or below `minSoC`.
- A discharge to the house is not just capped by low household consumption.
- No grid-operator limit (§14a) is pushing the battery to 0, and `controlAllowed` is not `false`.

Send it **at most once per issue**: wait until the battery follows a command again, or the app releases it to
`Auto`, before sending another one. Always pass `applianceId` and the `appliance` target. The host drops more than
one `battery-issue` per appliance per 30 minutes with a `rate-limit` error.

```typescript
notification.sendNotification(
    'battery-issue',
    {applianceId, target: {type: 'appliance', applianceId}},
    [
        {language: 'de', title: 'Dein Speicher reagiert nicht', body: 'Der Batteriespeicher folgt der Steuerung gerade nicht. Prüfe bitte, ob die externe Steuerung am Speicher aktiviert ist.'},
        {language: 'en', title: 'Your battery is not responding', body: 'The home battery is not following the control right now. Please check that external control is enabled on the battery.'},
    ],
);
```

##### Lost sign-in

`requestAuthentication()` already prompts the user, including for the first sign-in during onboarding.
`authentication-required` is only for a sign-in that **used to work** and was lost. Send one only when:

- The authentication was `Authenticated` before, the vendor now rejects the credentials or token, and a refresh failed.
- The failure is not transient. Timeouts or a vendor outage are a `connection-issue`.
- The user did not sign out themselves.

Before sending, call `requireReauthentication()`, so the `authentication` target has a sign-in to open. Send it **at most once per lost
session**, and not again until the authentication is `Authenticated` again. One notification covers every appliance
and vehicle of the authentication. The host allows one per authentication per 24 hours.

```typescript
await auth.requireReauthentication('vendor-account', {
    reason: 'sessionExpired',
    stateReason: [
        {language: 'de', value: 'Deine Anmeldung ist abgelaufen. Bitte melde dich erneut an.'},
        {language: 'en', value: 'Your sign-in has expired. Please sign in again.'},
    ],
});

notification.sendNotification(
    'authentication-required',
    {target: {type: 'authentication', authenticationKey: 'vendor-account'}},
    [
        {language: 'de', title: 'Bitte erneut anmelden', body: 'Deine Anmeldung ist abgelaufen. Melde dich erneut an, damit wir deine Geräte weiter steuern können.'},
        {language: 'en', title: 'Please sign in again', body: 'Your sign-in has expired. Sign in again so we can keep controlling your devices.'},
    ],
);
```

### App Intelligence

#### `useLearningPhase(): EnergyAppLearningPhase`

Track and manage learning phases — periods where an app or a specific appliance is calibrating, gathering data, or optimizing its behavior:

```typescript
const learningPhase = energyApp.useLearningPhase();

// Register a package-wide learning phase
const phaseId = await learningPhase.registerLearningPhase({
    name: 'consumption-pattern-analysis',
    reason: [
        { language: 'en', value: 'Analyzing energy consumption patterns' },
        { language: 'de', value: 'Analyse der Energieverbrauchsmuster' }
    ],
    description: [
        { language: 'en', value: 'The system is learning your household energy consumption patterns to optimize scheduling.' },
        { language: 'de', value: 'Das System lernt Ihre Energieverbrauchsmuster, um die Planung zu optimieren.' }
    ]
});

// Register a learning phase for a specific appliance
const heatpumpPhaseId = await learningPhase.registerLearningPhase({
    name: 'heating-curve-optimization',
    applianceId: 'heatpump-001',
    reason: [
        { language: 'en', value: 'Optimizing heating curve' },
        { language: 'de', value: 'Optimierung der Heizkurve' }
    ]
});

// Check if a learning phase is still active
const isLearning = await learningPhase.isInLearningPhase(heatpumpPhaseId);
console.log(`Heatpump is ${isLearning ? 'still learning' : 'done learning'}`);

// Check if a learning phase is completed
const isDone = await learningPhase.isLearningPhaseCompleted(heatpumpPhaseId);

// Get all learning phases with their status and duration
const allPhases = await learningPhase.getLearningPhases();
for (const phase of allPhases) {
    console.log(`${phase.name}: ${phase.durationInHours}h, active: ${!phase.endDate}`);
}

// Get learning phases for a specific appliance
const heatpumpPhases = await learningPhase.getLearningPhasesByApplianceId('heatpump-001');

// Complete a learning phase
await learningPhase.completeLearningPhase(heatpumpPhaseId);

// Remove a learning phase
await learningPhase.removeLearningPhase(phaseId);
```

#### `useCalibration(): EnergyAppCalibration`

Report what an appliance was **proven** to do. An appliance's `availableFeatures`
is a claim the app writes from a model database or a register map; a calibration
run is the proof. A wallbox that advertises phase switching and fails to switch,
or a heat pump wired for SG Ready with nothing on the terminals, is exactly what
the claim cannot catch. Both are kept: the claim tells onboarding what to expect,
the run tells an energy manager what it may rely on.

Supported for batteries, wallboxes, inverters, heat pumps and heating rods.

**A run is a lifecycle, not a call** — unlike `useDeviceTest()`, where the
handler's promise is the whole protocol. A battery calibration is a
charge/discharge cycle measured in hours, so the app opens a run, reports
progress against it, and closes it with a verdict:

```typescript
const calibration = energyApp.useCalibration();

const runId = await calibration.startRun({ applianceId: 'battery-1' });

await calibration.reportProgress(runId, {
    progressPercent: 40,
    currentStep: [
        { language: 'de', value: 'Batterie wird entladen' },
        { language: 'en', value: 'Discharging the battery' },
    ],
});

await calibration.completeRun(runId, {
    confirmedFeatures: [
        EnyoCalibratedFeatureEnum.BatteryGridCharging,
        EnyoCalibratedFeatureEnum.BatteryUsableCapacity,
    ],
});
```

Always close a run you opened. An app that crashes mid-run leaves it `running`
forever, which reads to a user as a device that has been calibrating for three
days — report `Interrupted` on restart when you find one of your own runs still
open.

Read it back, or react to anyone's run:

```typescript
const status = await calibration.getStatus('battery-1');   // undefined when never reported
if (status?.status === EnyoCalibrationStatusEnum.Succeeded) {
    console.log(status.confirmedFeatures);
}

const id = calibration.listenForCalibrationStatusChange(async (run) => { /* … */ });
```

**Statuses**

| Status | Meaning |
|---|---|
| `not-supported` | This appliance has no run to offer. Stop asking; don't show a control. |
| `not-calibrated` | Possible, but something is missing — see `requirements`. |
| `ready` | Every prerequisite holds; a run could start now. |
| `running` | In progress. See `progressPercent` / `currentStep`. |
| `succeeded` | Finished; `confirmedFeatures` holds what it proved. |
| `failed` | Did not finish; `failureReason` says whether retrying helps. |
| `stale` | A past success that no longer describes the device (firmware, hardware, rewiring). |

Four things to get right:

- **`undefined` is not `not-supported`.** No run at all means nobody has said anything; `not-supported` means someone said no. Only the second justifies hiding the feature.
- **Succeeding and confirming nothing is a real result.** `confirmedFeatures: []` says the run completed and proved nothing — quite different from the field being absent, which means it never got far enough to say.
- **Declare prerequisites even when you never run.** `reportRequirements()` is what turns "not calibrated" into "needs at least 30 % state of charge", which a user can act on.
- **Omit `progressPercent` rather than guessing.** A bar that sits at 10 % for three hours is worse than a spinner and an honest `currentStep`.

An app that can be asked to calibrate — from the cockpit, or an onboarding step —
registers a handler. Answer promptly with an *acceptance*, not a result; refusing
with unsatisfied `requirements` is a normal answer and more useful than starting a
run that is bound to fail:

```typescript
calibration.listenForCalibrationRequest(async (request) => {
    if (soc < 30) {
        return {
            requestId: request.requestId,
            accepted: false,
            requirements: [{
                key: 'min-soc',
                satisfied: false,
                description: [
                    { language: 'de', value: 'Mindestens 30 % Ladestand nötig' },
                    { language: 'en', value: 'Needs at least 30 % state of charge' },
                ],
            }],
        };
    }
    return { requestId: request.requestId, accepted: true, runId: await calibration.startRun({
        applianceId: request.applianceId,
        requestId: request.requestId,
    }) };
});
```

`EnyoCalibratedFeatureEnum` is deliberately its own flat vocabulary rather than
the per-type `availableFeatures` enums — those describe claims and change for
reasons unrelated to what a run can prove. Members are prefixed by device class,
and `validateCalibrationRun()` rejects a run reporting a feature from another
class, along with the self-contradictory states the optional fields otherwise
allow (features on a failed run, a failure reason on a successful one, a run
that ended before it began).

Not to be confused with a **learning phase**: that is open-ended data gathering
with no pass/fail and no feature list. The two compose — a calibration run may
open a learning phase while it settles.

Writing requires the `Calibration` permission; reading status requires none.

### Networking & Protocols

#### `useEebus(): EnergyAppEebus`

Talk to EEBUS / SHIP / SPINE devices. The returned facade exposes four sub-interfaces:

- `devices` — SHIP-level lifecycle: discovery, pairing, connection.
- `identity` — Node Identification (NID), observable identity, supported use-case discovery.
- `useCases` — typed use-case clients (LPC, LPP, MGCP, MPC, OHPCF).
- `spine` — low-level SPINE escape hatch for features not yet wrapped.

```typescript
const eebus = energyApp.useEebus();

const discovered = await eebus.devices.getDiscoveredDevices();
const device = await eebus.devices.pairDevice(discovered[0].ski);

const identity = await eebus.identity.get(device.ski);
const useCases = await eebus.identity.getSupportedUseCases(device.ski);
```

Requires the `EebusDeviceManagement` permission for the calls above. `EebusDataAccess` / `EebusControl` gate reads and writes on use-case features.

#### `useMqtt(): EnergyAppMqtt`

Connect to the internal SDK MQTT broker or an external broker, publish, subscribe, and observe connection status.

```typescript
const mqtt = energyApp.useMqtt();
const client = await mqtt.connectToSdkBroker();

await client.subscribe('sensors/+/temperature');
client.onTopic('sensors/+/temperature', (payload) => {
    console.log('Sensor reading:', payload.toString());
});

await client.publish('control/pump', 'on', /* qos */ 1, /* retain */ false);
```

For external brokers use `connectToExternalBroker(brokerUrl, options)`. Requires the `Mqtt` permission.

The SDK broker may be switched off until an app needs it. Ask for it before connecting:

```typescript
const result = await mqtt.requestBrokerEnable({
    reason: 'Publish inverter readings to the local home automation system',
});

if (!result.enabled) {
    // `pending` (awaiting confirmation) or `rejected` (policy / permission) — not an error
    console.warn(`Local broker unavailable: ${result.status}`);
    return;
}

console.log(`Broker ready at ${result.connection?.url}`);
```

The call is idempotent — an already running broker resolves with `already-enabled`.

#### `useBluetooth(): EnergyAppBluetooth`

Scan for BLE peripherals and perform GATT read / write / notify against them.

```typescript
const ble = energyApp.useBluetooth();

const devices = await ble.scan({ durationMs: 5000 });

await ble.withDevice(devices[0].address, async (session) => {
    const value = await session.read('1800', '2a00');
    await session.write('180a', '2a29', new TextEncoder().encode('hi'));
});
```

Notifications can be consumed three ways from the session: `notifications(svc, ch).onValue(cb)` (push), `.next(timeoutMs)` (pull-once), or `.values()` (async iterator). Requires the `Bluetooth` permission.

#### `useZigbee(): EnergyAppZigbee`

Pair Zigbee devices into the host's network, manage the devices this app owns, and exchange ZCL data with them so you can translate it to data bus values. Check `isZigbeeSupported()` first.

```typescript
const zigbee = energyApp.useZigbee();

// Pairing (needs the extra ZigbeePairing permission)
await zigbee.startPairing({ durationSeconds: 120 });
zigbee.listenForDeviceJoined(async (device) => {
    const applianceId = await createAppliance(device); // set metadata.zigbee = { ieeeAddress, endpoint }
    await zigbee.updateDevice(device.ieeeAddress, { applianceId });
    await zigbee.configureReporting(device.ieeeAddress, {
        endpoint: 1,
        cluster: EnyoZigbeeClusterIdEnum.ElectricalMeasurement,
        attributes: [{ attributeId: 0x050B, dataType: EnyoZigbeeDataTypeEnum.Int16,
                       minIntervalSeconds: 5, maxIntervalSeconds: 60, reportableChange: 5 }],
    });
});

// Incoming data → data bus
zigbee.listenForMessages((message) => {
    if (message.type === EnyoZigbeeMessageTypeEnum.AttributeReport) publishToDataBus(message);
}, { clusters: [EnyoZigbeeClusterIdEnum.ElectricalMeasurement] });

// Outgoing: read, write, command
const [power] = await zigbee.readAttributes(ieee, { endpoint: 1, cluster: 0x0B04, attributes: [0x050B] });
await zigbee.sendCommand(ieee, { endpoint: 1, cluster: EnyoZigbeeClusterIdEnum.OnOff, commandId: 0x01 });

// Device management
await zigbee.getDevices();
await zigbee.removeDevice(ieee, { force: true });
```

- **Devices:** `getDevices()`, `getDevice(ieee)`, `updateDevice(ieee, { name, applianceId })` (`null` clears), `removeDevice(ieee, { force })`, `listenForDeviceJoined`, `listenForDeviceLeft`.
- **Data:** `readAttributes`, `writeAttributes`, `sendCommand` (raw ZCL payload), `configureReporting` (the host binds the cluster for you), `listenForMessages` (attribute reports and device-sent commands, optionally filtered by device / cluster / type).
- **Pairing:** `startPairing`, `stopPairing`, `getPairingStatus`. In installer flows prefer the onboarding `zigbee-pairing` block, which opens and closes the network around its own screen.
- **Ownership:** a device belongs to the app whose onboarding run or `startPairing()` brought it in; every method only sees the app's own devices.
- **Appliances:** link the appliance via `metadata.zigbee` (`EnyoApplianceZigbeeMetadata`: `ieeeAddress`, optional `endpoint`, `manufacturerName`, `modelId`). Log writes/commands with `EnyoCommandProtocolEnum.Zigbee`.

Requires the `Zigbee` permission; `startPairing` / `stopPairing` and the onboarding pairing block additionally require `ZigbeePairing`.

#### `useUdp(): EnergyAppUdp`

Bind UDP sockets and exchange datagrams. Lazily instantiates a single server instance and reuses it on subsequent calls; the permission gate runs on every accessor call so revocations surface consistently.

```typescript
const udp = energyApp.useUdp();
const socket = await udp.bind({port: 5000});

socket.onMessage((msg) => {
    console.log(`Received ${msg.data.length}B from ${msg.remoteAddress}:${msg.remotePort}`);
});

await socket.send(Buffer.from('hello'), 5001, '192.168.1.50');
```

**IPv6.** `bind({port, family: 'IPv6'})` opens an IPv6-only socket (default is `'IPv4'`; bind one socket per family to reach both). It rejects with `EnergyAppUdpBindError` when the box has no IPv6. The app never needs interface names:

- A link-local address (`fe80::…`) or link-local multicast group (`ff02::…`) without an interface suffix is sent to, or joined, on the box's LAN interface.
- `remoteAddress` of a link-local sender carries its suffix (`fe80::1%wlan0`); pass it to `send()` unchanged to answer.
- `multicastGroups` / `addMembership` take `ff00::/8` groups on an IPv6 socket. `isUdpMulticastGroup`, `isIpv6LinkLocal` and `hasIpv6Zone` implement these rules for host and app alike.

```typescript
const socket = await udp.bind({port: 0, family: 'IPv6'});
socket.onMessage((msg) => socket.send(Buffer.from('details?'), msg.remotePort, msg.remoteAddress));
await socket.send(Buffer.from('discover'), 5683, 'ff02::158');
```

Throws `EnergyAppPermissionNotGrantedError` if the `Udp` permission isn't granted.

#### `useModbusRtu(): EnergyAppModbusRtu`

Modbus RTU over serial. Open a port with baud rate / parity / data bits / stop bits, then read/write registers by slave ID.

```typescript
const rtu = energyApp.useModbusRtu();
const client = await rtu.connect('/dev/ttyUSB0', { baudRate: 9600, parity: 'none' });

const registers = await client.readRegisters(/* slaveId */ 1, /* startReg */ 0, /* count */ 10);
await client.writeRegisters(1, 100, [42, 43]);
```

Requires the `ModbusRtu` permission.

#### `useWifi(): EnergyAppWifi`

List the SSIDs the device is configured to join that are currently in range.

```typescript
const wifi = energyApp.useWifi();
const ssids = await wifi.getKnownSsids();
for (const { ssid } of ssids) console.log(ssid);
```

Requires the `Wifi` permission.

### Location & Site

#### `useLocation(): EnergyAppLocation`

Read the site's location. The country (`EnyoCountryEnum`) is always set and needs no permission; zip code and full coordinates are gated by separate permissions so apps can opt into the minimum precision they need.

```typescript
const location = energyApp.useLocation();

const country = await location.getCountry();                   // no permission, never null
const zip = await location.getLocationByZipCode();             // requires LocationZipCode
const full = await location.getLocationWithCoordinates();      // requires LocationZipCode + LocationCoordinates
if (full) console.log(`lat=${full.coordinates.latitude} lon=${full.coordinates.longitude}`);
```

#### `useRoom(): EnergyAppRoom`

Read the rooms of the home, as the customer set them up in the enyo app: name, the appliances in each, the temperature the customer wants there (`targetTemperatureC`, optional — use `HEATPUMP_CURVE_OPTIMIZATION_DEFAULT_TARGET_C` = 21 °C until set). Read-only.

```typescript
const rooms = energyApp.useRoom();

applyRooms(await rooms.getRooms());
const circuitRooms = await rooms.getRoomsById(circuit.curveOptimization?.roomIds ?? []);
rooms.listenForRoomsChanged((all) => applyRooms(all));
```

Requires the `Room` permission.

#### `useRoomTemperatures(): EnergyAppRoomTemperatures`

Read the temperatures measured in the rooms, per sensor — a room can have several. `getCurrentRoomTemperatures(roomIds)` returns the latest reading of each sensor, `getRoomTemperatureHistory({roomIds, startDateIso, endDateIso, resolution})` the past ones in `'1m'` or `'15m'` buckets (average, min, max). There is no listener: follow the sensors named in the current values (`applianceId`, `sensorId`) via `TemperatureSensorValuesUpdateV1` on the data bus.

```typescript
const roomTemperatures = energyApp.useRoomTemperatures();

const current = await roomTemperatures.getCurrentRoomTemperatures(['living', 'bath']);
const history = await roomTemperatures.getRoomTemperatureHistory({
    roomIds: ['living', 'bath'],
    startDateIso: '2026-10-27T00:00:00Z',
    endDateIso: '2026-10-28T00:00:00Z',
});
```

Requires the `RoomTemperatures` permission.

#### `useVacations(): EnergyAppVacations`

Read the customer's absences (vacation mode), as planned in the enyo app — every absence that is not over yet, planned or running; they never overlap. Each `EnyoVacation` carries `startIso` / `endIso` and the customer's choices per appliance category: `heatpump.heating` — `mode` while away (`EnyoVacationHeatingModeEnum`: `FrostProtection` = `VACATION_FROST_PROTECTION_C` 7 °C, `Lowered` to `loweredTemperatureC` between `VACATION_LOWERED_MIN_C` and `VACATION_LOWERED_MAX_C` (10–20 °C), or `Normal`) and `preheatBeforeReturn` —, `heatpump.domesticHotWater.pause`, and `battery.gridServing` / `battery.minSocAtReturnPercent`. An early return moves `endIso` to that moment and fires the listener. Read-only. The energy manager turns an absence into [VacationStartedV1 / VacationStoppedV1](#vacationstartedv1--vacationstoppedv1).

```typescript
const vacations = energyApp.useVacations();

applyVacations(await vacations.getVacations());
vacations.listenForVacationsChanged((all) => applyVacations(all));
```

Requires the `EnergyManager` permission.

#### `useGridConnectionPoint(): EnergyAppGridConnectionPoint`

Read the site's grid connection details — main fuse rating, number of phases, the maximum allowed grid power, and the total power that load balancing may allocate to EV chargers. Use this to size dispatch envelopes and avoid violating the contractual cap.

`chargerLimitW` is optional: when it is not configured, load balancing falls back to `DEFAULT_CHARGER_LIMIT_W` (11 kW).

```typescript
import {DEFAULT_CHARGER_LIMIT_W} from "@enyo-energy/energy-app-sdk";

const gcp = energyApp.useGridConnectionPoint();
const point = await gcp.getGridConnectionPoint();
if (point) {
    console.log(`Fuse ${point.fuseAmpere}A across ${point.numberOfPhases} phases`);
    console.log(`Charger limit ${point.chargerLimitW ?? DEFAULT_CHARGER_LIMIT_W} W`);
}
```

### Energy Domain APIs

#### `useEnergyManager(): EnergyAppEnergyManager`

Read information about the currently active energy manager (vendor, version, supported features). Useful for apps that want to behave differently depending on which manager owns dispatch.

```typescript
const em = energyApp.useEnergyManager();
const info = await em.getEnergyManagerInfo();
if (info) console.log(`Active manager: ${info.name} v${info.version}`);
```

Requires the `EnergyManagerInfo` permission.

##### General settings

A closed, SDK-defined set of user-facing controls the active energy manager honours — the contract between the enyo cockpit and whichever manager is installed. Not to be confused with `useSettings()`, which is per-package, string-valued, and rendered on your own config screen.

| Setting | Type |
|---|---|
| `BatteryControl` | boolean |
| `BatteryChargingMode` | `paced` \| `immediate` |
| `BatteryChargeFromGrid` | boolean |
| `BatteryEvDischargeMode` | `fixed-wh` \| `soc-limit` \| `intelligent` \| `block-discharge` \| `unmanaged` |
| `BatteryEvDischargeFixedWh` | number, **Wh** (only under `fixed-wh`) |
| `BatteryEvDischargeSocLimitPercent` | number, **%** floor (only under `soc-limit`) |
| `BatteryPvPriorityTargetSocPercent` | number \| `null`, **%** target the battery is charged to from PV before other surplus consumers (absent / `null` = disabled) |
| `BatteryDischargeBlockAboveHomeConsumptionW` | number \| `null`, **W** home consumption above which the battery may not discharge (absent / `null` = disabled) |
| `BatteryDischargeBlockedSmartPlugs` | `string[]`, appliance ids of the smart plugs the battery must not feed (absent / `[]` = disabled) |
| `BatteryDischargeToGrid` | boolean, off by default — the battery may be discharged into the grid (needs `GridDischarging`) |
| `StorageGridUseOption` | `EnergyManagerStorageGridUseOptionEnum` (`exclusive` / `flat-rate`), unset = `exclusive` — the MiSpeL option agreed with the grid operator |
| `PvControl` | boolean, **on by default** (absent = `true`) — the energy manager may steer PV for optimisation (e.g. block feed-in at negative prices on inverters with `blockFeedInOnNegativePrices`) |
| `HeatpumpControl` | boolean |
| `HeatpumpEcoModeInExpensiveTimes` | boolean, off by default — switch the heat pump to its eco setpoint while electricity is expensive |
| `HeatingRodControl` | boolean |
| `HeatingRodMode` | `pv-surplus-only` \| `boost` |
| `HeatingRodBatteryDischargeSocLimitPercent` | number \| `null`, **%** floor the battery may feed the heating rod down to (absent / `null` = disabled) |
| `AirConditioningControl` | boolean |
| `AirConditioningHeatingMode` | `off` \| `boost` \| `auto`, off by default |
| `AirConditioningCoolingMode` | `off` \| `boost` \| `auto`, off by default |
| `ChargerControl` | boolean |
| `GridOptimizedEvCharging` | boolean, off by default — cost-optimised charging on a static / time-of-use tariff avoids high grid load (by EPEX spot) |
| `GridOptimizedBehavior` | boolean, off by default — the energy manager relieves grid bottlenecks the grid operator announced (see [Grid Bottlenecks](#grid-bottlenecks)) |

An energy manager declares what it honours, next to `registerFeatures()`:

```typescript
em.registerSupportedSettings([
    EnergyManagerSettingEnum.BatteryControl,
    EnergyManagerSettingEnum.BatteryChargingMode,
    EnergyManagerSettingEnum.ChargerControl,
    EnergyManagerSettingEnum.GridOptimizedEvCharging,
]);

// seed defaults without ever overriding the user
await em.setEnergyManagerSettings(
    { batteryControl: true, batteryChargingMode: EnergyManagerBatteryChargingModeEnum.Paced },
    { onlyIfUnset: true },
);
```

Anyone can read and react:

```typescript
const state = await em.getEnergyManagerSettings();   // null when no EM is configured
if (state?.supported.includes(EnergyManagerSettingEnum.ChargerControl)
    && state.values.chargerControl === false) {
    skipChargerOptimization();
}

const id = em.listenForEnergyManagerSettingsChange(async ({ changed, state }) => {
    if (changed.includes(EnergyManagerSettingEnum.ChargerControl)) {
        await applyChargerControl(state.values.chargerControl);
    }
});
em.unsubscribeEnergyManagerSettings(id);
```

Three things to get right:

- **Absent is not `false`.** `undefined` means unsupported or never chosen; `false` means the user switched it off. Check `supported` first, then the value — collapsing the two steers hardware someone deliberately disabled.
- **How the battery may feed a charging EV is one mode plus its parameter.** `BatteryEvDischargeMode` picks the strategy; `BatteryEvDischargeFixedWh` and `BatteryEvDischargeSocLimitPercent` are read only under their own mode. `block-discharge` (actively hold the battery back) and `unmanaged` (do not intervene either way) are **not** synonyms.
- **Battery-first PV surplus is a charging target, not a floor.** `BatteryPvPriorityTargetSocPercent` (`40` = charge the battery to 40 % first) only holds back consumers that run *on surplus* — an EV on PV, a `pv-surplus-only` heating rod, heat pump surplus boosts, surplus automations. Grid-backed modes and explicit user requests are unaffected. It is independent of `BatteryEvDischargeSocLimitPercent`, which is a floor for discharging into the car. Disabled while absent or `null`; write `null` to switch it off again.
- **The heating rod may draw from the battery only down to a floor, and only when asked.** `HeatingRodBatteryDischargeSocLimitPercent` (`80` = the rod may use the battery while it holds more than 80 %) is disabled while absent or `null`. It applies under both heating rod modes — under `pv-surplus-only` the battery above the floor counts as supply alongside PV, still never a grid import. It needs `batteryControl` to be enforced, and should not lie below `BatteryPvPriorityTargetSocPercent`; the validator warns on both. A consumer held back by it carries the command reason `BatteryPvPriority` (category `PvSurplus`) with `context.batteryPvPriority.targetSocPercent` and `socPercent`.
- **The battery can be blocked from discharging under a heavy load.** `BatteryDischargeBlockAboveHomeConsumptionW` (`11000` = no discharge while the house draws more than 11 kW) keeps a sauna or an oven from emptying the battery in minutes. It is in **watts** — the validator warns below 100 W, which catches a kW value. Home consumption means the household plus every appliance the energy manager does **not** track — the same quantity as `homeConsumptionW` in the home consumption timeseries. Tracked appliances (wallbox, heat pump, heating rod, …) and the battery's own charging are excluded, so a charging car alone never trips the block. The block wins over the EV and heating rod discharge permissions; charging is unaffected. Disabled while absent or `null`. A battery held by it carries `HomeConsumptionHigh` with `context.batteryDischargeBlock.thresholdW` and `powerW` set to the current consumption.
- **The battery can be kept from feeding selected smart plugs.** `BatteryDischargeBlockedSmartPlugs` holds the `EnyoAppliance.id`s of the `SmartPlug` appliances the user picked (`batteryDischargeBlockedSmartPlugApplianceIds: ['plug-garage-freezer']`). While a selected plug draws power, the energy manager caps the battery's discharge so that draw comes from PV or the grid; the rest of the house is served as before, and charging is unaffected. The array replaces the previous selection as a whole; `[]` or absent switches it off. The validator rejects non-string or empty ids and warns on duplicates, but cannot check that an id is a smart plug on the site — offer only the site's smart plugs, and drop an id when its appliance is removed. A battery held back by it carries `BatteryReservedFromSmartPlug` (category `BatteryState`) with `context.batteryToSmartPlug.applianceIds` (the blocked plugs drawing right now) and `powerW` set to their combined draw.
- **Grid-optimised EV charging is about the grid, not the bill.** `GridOptimizedEvCharging` adds no charge mode. It only affects `cost-optimized` sessions while the tariff is static or time-of-use (no effect under a dynamic one): the grid energy PV does not cover is placed in the hours with the lowest EPEX spot price before the deadline — the spot price as a proxy for grid load — instead of as late as possible or in the tariff's cheap windows. PV still comes first, the deadline still holds, and a session's price ceiling still applies against the customer's own tariff. On a time-of-use tariff a low-load hour can be a more expensive one; that is the trade the owner opts into.
- **Grid-optimised behaviour reacts to announced bottlenecks.** `GridOptimizedBehavior` is a different thing from `GridOptimizedEvCharging`: it is not about EPEX prices, and not only about the wallbox. While it is on, the energy manager reacts to the grid bottlenecks enyo core forwards from the grid operator (see [Grid Bottlenecks](#grid-bottlenecks)) — it charges the battery a little more ahead of a consumption bottleneck, reduces EV charging and covers the home from the battery during it, and keeps battery room free for a production bottleneck. It is not gated, but every reaction stays within the device's own control setting, `batteryChargeFromGrid`, charge deadlines and binding §14a limits. Commands issued for it carry `GridBottleneck` (category `GridLimitation`) with `context.gridBottleneck`.
- **Eco mode in expensive times switches setpoints, not temperatures.** `HeatpumpEcoModeInExpensiveTimes` (needs `heatpumpControl`) lets the energy manager send `HeatpumpProgramSwitchV3` with `mode: Eco` to every zone listing `eco` in `supportedProgramModes` while the tariff is expensive, and `mode: Program` once it is not. The user's own eco temperature applies (`programModeTemperaturesC`); the energy manager only chooses *when*. "Expensive" comes from the consumption tariff — the dearest slots under a dynamic tariff, the high-price windows under a time-of-use one; under a static tariff the setting has no effect, as it has on heat pumps without `ProgramSwitch`. Each such switch carries `ElectricityPriceAboveThreshold` (category `EnergyPrice`) with `electricityPricePerKwh`.
- **Air conditioning is a house-wide switch, a mode per direction and `controlAllowed` per unit.** `AirConditioningControl` lets the energy manager steer air conditioning at all; `AirConditioningHeatingMode` and `AirConditioningCoolingMode` say what it may do in each direction. `boost` leaves the unit running as the customer set it and only adds on top — pre-heating or pre-cooling (`SetAirConditioningTargetTemperatureV1`, or a start) while PV surplus, a cheap price or an efficient hour make it worthwhile — and never switches it off or below the customer's setting. `auto` additionally lets the energy manager start and stop the unit. Per unit, `EnyoAirConditioningApplianceMetadata.controlAllowed` decides whether it is steered at all (`false` = never). `resolveAirConditioningModes(metadata, values)` combines all of it per unit and returns `off` for a direction the unit lacks (`Heating` / `Cooling` feature); `isAirConditioningControlled()` answers only whether the unit is steered. Only an energy manager declaring `AirConditioningOptimization` acts on them. Reasons: `PvSurplusAvailable` on surplus, `ElectricityPriceBelowThreshold` in a cheap hour, `ScheduledOptimization` with `context.efficiency` / `context.forecast` for a run placed because it is more efficient now, and `SessionComplete` when the customer's setpoint is restored.
- **The battery may sell into the grid only when asked.** `BatteryDischargeToGrid` (needs `batteryControl`) lets the energy manager discharge the battery into the grid while the feed-in price is high; only batteries declaring `GridDischarging` follow it. Together with `BatteryChargeFromGrid` grid energy can end up in the EEG feed-in (Graustrom) — the validator warns when both are `true`, unless `storageGridUseOption` is `flat-rate`.
- **Mixing grid and solar power in the battery needs a MiSpeL option.** `StorageGridUseOption` (needs `batteryControl`) records what the operator agreed with the grid operator under the BNetzA MiSpeL decision. Unset means `exclusive` (Ausschließlichkeitsoption): the battery holds only on-site green power. `flat-rate` (Pauschaloption, Anlage 2) lets the battery mix and sell grid-charged energy too; the year's feed-in is then split by flat-rate limits (P1 = 500 kWh per kWp EEG-eligible, P4 = P1 + P3 above which feed-in counts against the year's grid draw — see the enum's docs). The energy manager cannot detect the option, and the validator always reminds of its preconditions (PV ≤ 30 kWp, direct marketing, consents, EU state-aid approval).
- **PV control is on unless switched off, and covers optimisation only.** `PvControl` is the one control switch whose absence means `true`. It is the house-wide switch; which inverters stop feeding in at negative prices stays on the inverter (`EnyoInverterApplianceMetadata.blockFeedInOnNegativePrices`). A §14a production limitation is a duty and is executed regardless. An inverter with `controlAllowed: false` is never steered. `isPvControlled(metadata, values)` checks the switch and `controlAllowed`; `isInverterFeedInBlockedOnNegativePrices(metadata, values)` adds the inverter flag.
- **Sixteen settings are gated by another** (`heatingRodMode` needs `heatingRodControl`, `batteryEvDischargeFixedWh` only applies under `batteryEvDischargeMode: 'fixed-wh'`, …). The tree is exported as `ENERGY_MANAGER_SETTING_DEPENDENCIES`, with two helpers over it: `getEnergyManagerSettingDependency(setting)` returns the direct gate and the value it must hold (or `null` for an ungated root), and `isEnergyManagerSettingActive(setting, values)` walks the whole chain — the gates are now two deep, so a Wh budget is live only when the mode is `fixed-wh` *and* battery control is on.
- **Charge modes are not here.** The default charge mode, price ceiling and cost-optimised deadline live on the wallbox (`EnyoChargerApplianceMetadata`) and the vehicle (`EnyoVehicle`), not in the energy manager settings.

#### `useElectricityTariff(): EnergyAppElectricityTariff`

A site has **two tariff slots** — one for consumption, one for feed-in — and every method addresses
them by `EnyoTariffDirectionEnum`. There is no tariff list, no default flag and no tariff id:
occupying a slot is what it means to be the tariff in force.

Consumers read:

```typescript
const tariffs = energyApp.useElectricityTariff();

const tariff = await tariffs.getTariff(EnyoTariffDirectionEnum.Consumption);
const prices = await tariffs.getPrices(EnyoTariffDirectionEnum.Consumption, { fromIso, untilIso });

// Never add a component the series already contains.
const needsGridFee = !prices?.includes.includes(EnyoPriceComponentEnum.GridFee);
```

To price one device, ask for the prices that actually bill it. This works for every appliance: the
site's consumption prices, or — for an appliance behind an active [meter cascade](#usecascade-energyappcascade)
— the cascade's, filled per 15-minute slot. The prices are effective prices (grid fee and taxes
included, see `includes`), so never add a grid fee on top:

```typescript
const billed = await tariffs.getPricesForAppliance('heatpump-1', { fromIso, untilIso });
// billed.billingMeter: 'primary' | 'cascade'
// entry.fallback: cascade had no price for this slot, the site's was used
// billed.inheritedFromSite: cascade has no tariff of its own yet
```

The app that integrates a provider owns the other side. It answers when the user picks it, sets the
tariff once it is actually usable, and pushes prices as they arrive:

```typescript
tariffs.onTariffSelected(async direction => {
    if (!await isAuthenticated()) {
        return {
            status: EnyoTariffActivationStatusEnum.AuthenticationRequired,
            authenticationUrl: buildOAuthUrl(direction),
        };
    }
    await tariffs.setTariff(direction, {
        name: 'Spot 2026',
        vendorName: 'enyo',
        currency: EnyoCurrencyEnum.EUR,
        pricing: { type: EnyoTariffPricingTypeEnum.Dynamic },
        externalTariffId: contract.id,
    });
    return { status: EnyoTariffActivationStatusEnum.Success };
});

await tariffs.publishPrices(EnyoTariffDirectionEnum.Consumption, {
    includes: [EnyoPriceComponentEnum.GridFee],   // ← we folded the fee in ourselves
    entries,
});
```

An entry may carry an optional `gridFeeGrossPerKwh`: the gross grid fee **contained in**
`pricePerKwh`, in currency units per kWh. It is a breakdown only — `pricePerKwh` is always the
total, so never compute `pricePerKwh + gridFeeGrossPerKwh`.

It may also carry an optional `spotPricePerKwh`: the net wholesale (e.g. EPEX day-ahead) price the
interval's price is based on, as the provider reports it — in currency units per kWh, possibly negative.
Informational too: never add it to `pricePerKwh`.

```typescript
entries.push({
    timestampIso: '2026-05-23T10:00:00Z',
    pricePerKwh: 0.31,
    gridFeeGrossPerKwh: 0.09,
    spotPricePerKwh: 0.084,
});
```

**Calling `setTariff` is the activation signal.** Return `AuthenticationRequired` or
`OnboardingRequired` from the handler to have the host send the user somewhere, and carry the
`authenticationUrl` / `onboardingGuideId` that makes it actionable; when that flow later completes,
call `setTariff` and the slot goes live. There is nothing else to report.

Prices are **pushed, not pulled** — providers publish day-ahead prices on their own schedule and
rate-limit their APIs, so an app fetches when it makes sense and publishes what it got.

Listen for slot changes to know when to recompose:

```typescript
const unsubscribe = tariffs.onTariffChanged(async event => {
    if (event.direction !== EnyoTariffDirectionEnum.Consumption) return;
    await recomposePrices(event.tariff);
});
// later
unsubscribe();
```

A tariff carries **no grid fee** — see [Dynamic Grid Fees & Tariff Bonuses](#dynamic-grid-fees--tariff-bonuses).

Requires the `ElectricityTariff` permission.

#### `useGridFee(): EnergyAppGridFee`

Publish time-dependent grid fees (network charges) and resolve them to a 15-minute series. See
[Dynamic Grid Fees & Tariff Bonuses](#dynamic-grid-fees--tariff-bonuses) for the full picture.

```typescript
const gridFee = energyApp.useGridFee();
const fees = await gridFee.getGridFeeValues({ fromIso, untilIso });
```

Publishers need `GridFeeRegister`; consumers need `GridFeeUse`.

#### `useCascade(): EnergyAppCascade`

A **meter cascade** (Kaskadenschaltung) is a second billing meter (Z2) installed *behind* the primary
meter (Z1) — typically for a heatpump or wallbox on a dedicated tariff with a reduced (§14a EnWG) grid
fee. Appliances behind an **active** Z2 are billed on the cascade's tariff and grid fee; everything else
on `useElectricityTariff()` and `useGridFee()`. The site has at most one cascade, and Z2 has a
**consumption tariff only** — all feed-in leaves through Z1.

**Split rule.** PV and battery cover Z2 first; Z2 only pays the cascade tariff for what Z1 imports at the
same moment. Z1 importing 2 kW, battery 1 kW, Z2 drawing 2 kW → Z2 grid share 1 kW, Z2 self-consumed
1 kW, household grid share 1 kW.

Topology — is there a cascade, is it working, who is behind it:

```typescript
const cascade = energyApp.useCascade();

const details = await cascade.getCascade();   // active, status, estimated, meterApplianceId?, applianceIds
if (details?.active && details.status !== EnyoCascadeStatusEnum.Live) {
    // 'noCascadeSource' (nothing assigned yet) or 'noGridReading' (no Z1 reading)
}
cascade.onCascadeChanged(event => reassignPrices(event.cascade));
```

With `estimated: true`, Z2 is the sum of its appliances and has no meter (`meterApplianceId` absent).
A physical Z2 meter carries the topology feature `CascadeSubMeter` — skip it when looking for the grid
meter.

Prices — to price a device, use `useElectricityTariff().getPricesForAppliance(applianceId, range)`. It
works for every appliance and picks Z2 or Z1 itself, returning the **effective** price per 15-minute slot,
grid fee and taxes included. `cascade.getPrices(range)` returns Z2's effective prices directly. Never add
a grid fee on top:

```typescript
const prices = await energyApp.useElectricityTariff().getPricesForAppliance('heatpump-1', { fromIso, untilIso });
// prices.billingMeter: 'cascade' | 'primary'
// entry.fallback: Z2 had no price for that slot, the site's was used
// prices.inheritedFromSite: Z2 has no tariff of its own yet
```

Until Z2 has its own tariff or grid fee, the hub prices it with the site's — and so do `getTariff`,
`getPrices`, `getGridFee` and `getGridFeeValues`: they return the site's values with
`inheritedFromSite: true` rather than `null`. The grid fee methods are informational (to show the fee
separately).

What Z2 is actually drawing and costing — live via the `CascadeSplitUpdateV1` data bus message
(`householdGridW`, `cascadeGridW`, `cascadeSelfConsumedW`, `subMeterPowerW`, `status`, `estimated` — the
same values the cockpit shows), and as history:

```typescript
energyApp.useDataBus().listenForMessages([EnyoDataBusMessageEnum.CascadeSplitUpdateV1], msg => {
    const { cascadeGridW, status } = (msg as EnyoDataBusCascadeSplitUpdateV1).data;
});

const history = await cascade.getCascadeTimeseries({ fromIso, untilIso, resolution: '1d' });
// resolution: '1m' (kept 31 days) | '15m' | '1d' | '1mo'
// per bucket: householdGridKwh, cascadeGridKwh, cascadeSelfConsumedKwh,
//             householdCostCt, cascadeCostCt, cascadePriceCt, estimated
```

History costs are in **ct**, priced when read with the tariffs then in force.

**The core owns the cascade tariff by default** — the user enters it in the hub. The cascade **grid fee
comes with the tariff**: it is provided by the core, or by the app that owns the cascade tariff, and goes
away with that app's ownership. An app that provides a
**dynamic** tariff can offer itself for Z2 and take it over once the user selects it, then publish its
prices:

```typescript
// Registering the handler is what lists this app in the hub's cascade tariff selection.
cascade.onTariffSelected(async () => {
    if (!await isAuthenticated()) {
        return {
            status: EnyoTariffActivationStatusEnum.AuthenticationRequired,
            authenticationUrl: buildOAuthUrl('cascade'),
        };
    }
    await cascade.setTariff({                                 // takes over the slot from the core
        name: 'Tibber Wärmepumpe',
        vendorName: 'Tibber',
        currency: EnyoCurrencyEnum.EUR,
        pricing: { type: EnyoTariffPricingTypeEnum.Dynamic }, // only dynamic tariffs can be app-provided
        externalTariffId: contract.id,
    });
    return { status: EnyoTariffActivationStatusEnum.Success };
});

await cascade.publishPrices({ includes: [], entries });      // only while this app owns Z2's tariff
await cascade.registerGridFee(reducedGridFee);              // optional: the Z2 grid fee comes with the tariff

cascade.onTariffChanged(event => {
    if (event.tariff?.externalTariffId !== contract.id) stopPublishing(); // lost ownership
});
```

| Group | Methods | Permission |
|---|---|---|
| Topology | `isActive`, `getCascade`, `getApplianceIds`, `isApplianceBehindCascade`, `onCascadeChanged` | none |
| Prices & tariff (read) | `getTariff`, `getPrices`, `onTariffChanged` | none |
| History | `getCascadeTimeseries` | `Timeseries` |
| Grid fee | `getGridFee`, `getGridFeeValues`, `onGridFeeChanged` / `registerGridFee`, `removeGridFee` (cascade tariff owner only) | `GridFeeUse` / `GridFeeRegister` |
| Dynamic tariff provider | `onTariffSelected`, `setTariff`, `publishPrices` | `ElectricityTariff` |
| Data bus | `CascadeSplitUpdateV1`, `AggregatedStateUpdateV1.data.cascade` | `SubscribeDataBus` |

Without a cascade, topology getters resolve to `null` / `false` / `[]`, cascade price and grid fee
getters to `null`, and writes reject; `useElectricityTariff().getPricesForAppliance` returns the site's
prices. Z1 also counts
everything that passes Z2, so never add the two meter readings together.

#### `useWeatherForecasting(): EnergyAppWeatherForecasting`

Register a weather-forecast provider (e.g. wraps an external API) and / or consume forecasts by zip code or coordinates.

```typescript
const weather = energyApp.useWeatherForecasting();

await weather.registerForecast({ forecastId: 'wx-prod', name: 'OpenWeather' });
const byZip = await weather.getWeatherForecastByZipCode('wx-prod');
const byCoords = await weather.getWeatherForecastByCoordinates('wx-prod', 48.13, 11.57);
```

Publishers need `WeatherForecastRegister`; consumers need `WeatherForecastUse`.

#### `useWeatherHistory(): EnergyAppWeatherHistory`

The backward-looking counterpart. Where forecasting says what the weather *will* do, this says what it
*did* between two timestamps — temperature, wind, cloud cover and solar irradiance. That is what you
need to correlate measured consumption with the weather that drove it, build heating-degree-day
statistics, check measured PV production against the irradiance that was actually available, or train
a consumption model on outdoor conditions.

```typescript
const weatherHistory = energyApp.useWeatherHistory();

await weatherHistory.registerHistory({
    historyId: 'dwd-archive',
    name: 'DWD Climate Archive',
    vendor: 'Deutscher Wetterdienst',
    availableHistoryDays: 730,
    availableMeasures: [
        WeatherHistoryMeasureEnum.OutdoorTemperature,
        WeatherHistoryMeasureEnum.WindSpeed,
        WeatherHistoryMeasureEnum.GlobalHorizontalIrradiance,
    ],
});

const temperatures = await weatherHistory.getOutdoorTemperature('dwd-archive', {
    fromIso: '2026-01-15T00:00:00Z',
    untilIso: '2026-01-16T00:00:00Z',
    resolution: WeatherHistoryResolutionEnum.OneHour,  // optional, defaults to the provider's
});

temperatures.averageCelsius;   // time-weighted mean over the interval
temperatures.minCelsius;
temperatures.maxCelsius;
temperatures.readings;         // [{ timestampIso, outdoorTemperatureCelsius }, …]
```

The interval is half-open — `fromIso` included, `untilIso` excluded — so consecutive intervals line
up without double-counting the boundary. A `resolution` finer than the provider's is filled by
linear interpolation, a coarser one aggregated as a time-weighted average.

Reaching further back than the archive goes is **not** an error: you get the covered part plus
`coveredFromIso` / `coveredUntilIso` telling you where the data actually began and ended, and an
interval the provider holds nothing for returns empty `readings` with no aggregates.

No location is passed: the registered provider resolves the device's own location through
`useLocation()`, so a consumer only states the interval it wants.

For anything beyond temperature — irradiance, wind, cloud cover — use `getWeatherHistory`, which
returns every requested measure per bucket:

```typescript
const history = await weatherHistory.getWeatherHistory('open-meteo-archive', {
    fromIso: '2026-01-15T00:00:00Z',
    untilIso: '2026-01-16T00:00:00Z',
    resolution: WeatherHistoryResolutionEnum.OneHour,
    measures: [                                    // optional, defaults to everything held
        WeatherHistoryMeasureEnum.GlobalHorizontalIrradiance,
        WeatherHistoryMeasureEnum.WindSpeed,
        WeatherHistoryMeasureEnum.CloudArea,
    ],
});

history.measures;      // what actually came back
history.readings;      // [{ timestampIso, globalHorizontalIrradiance, windSpeedMs, … }, …]
history.statistics?.[WeatherHistoryMeasureEnum.WindSpeed]?.averageValue;
```

Field names and units mirror `WeatherForecastEntry` one to one — `outdoorTemperatureCelsius`,
`windSpeedMs`, `cloudAreaPercent` (0–100), `symbol`, and `globalHorizontalIrradiance` /
`directNormalIrradiance` / `diffuseHorizontalIrradiance` in W/m² — so an observed series and a
forecast series concatenate into one timeline without translation. Every measure on a reading is
optional: you get what the provider holds and you asked for, and a measure it does not hold is simply
absent rather than an error.

`timestampIso` is the **start** of the bucket a reading or forecast entry covers. The irradiance
fields are the mean over `[timestampIso, timestampIso + resolution)` — not the value at that moment,
and not the mean of the preceding hour. Temperature, wind and cloud cover are the value at the start
of the bucket for an hourly source, and the time-weighted mean over the bucket at coarser resolutions.

Aggregates per measure live in `statistics`, keyed by `WeatherHistoryMeasureEnum`. `averageValue` is
time-weighted; for the irradiance measures it is a mean power density in W/m², so multiply by the
covered duration in hours to get received energy in Wh/m². `symbol` is categorical and therefore
never appears in `statistics`.

Publishers need `WeatherHistoryRegister`; consumers need `WeatherHistoryUse`.

#### `usePvForecasting(): EnergyAppPvForecasting`

Same shape as weather forecasting, but for PV production.

```typescript
const pvForecast = energyApp.usePvForecasting();
await pvForecast.registerForecast({ forecastId: 'pv-prod', name: 'Solargis' });
const forecast = await pvForecast.getPvForecast('pv-prod');
```

Publishers need `PvForecastRegister`; consumers need `PvForecastUse`.

#### `useDynamicPriceForecast(): EnergyAppDynamicPriceForecast`

Publish and consume forward-looking electricity-price forecasts (e.g. day-ahead spot). The data is forecast only — never settled prices.

```typescript
const dpf = energyApp.useDynamicPriceForecast();

await dpf.registerForecast({ forecastId: 'epex-da', name: 'EPEX Day-Ahead', vendor: 'EPEX' });
await dpf.publishForecast('epex-da', {
    currency: 'EUR',
    resolution: '1h',
    entries: [{ timestampIso: '2026-05-23T10:00:00Z', consumptionPricePerKwh: 0.21 }]
});

const latest = await dpf.getLatestForecast();
dpf.onForecastPublished((forecast) => console.log('new forecast', forecast.forecastId));
```

Publishers need `DynamicPriceForecastRegister`; consumers need `DynamicPriceForecastUse`.

#### `useEpexSpotPrices(): EnergyAppEpexSpotPrice`

Read the EPEX SPOT day-ahead wholesale prices the host caches for this device, so an energy manager can decide when to charge, when to run a flexible load, and when to stop exporting PV.

These are **raw market prices** — no grid fees, levies, taxes or supplier margin — and they go **negative** when supply outruns demand. For what the customer is billed use [`useElectricityPrices()`](#useelectricityprices-energyappenergyprices); for forecasts published by other apps use [`useDynamicPriceForecast()`](#usedynamicpriceforecast-energyappdynamicpriceforecast).

```typescript
const epex = energyApp.useEpexSpotPrices();

const now = await epex.getCurrentSpotPrice();
if (now && now.pricePerKwh < 0) {
    // feeding in costs money right now
}

const tomorrow = await epex.getSpotPrices({
    fromIso: '2026-08-13T00:00:00Z',
    untilIso: '2026-08-14T00:00:00Z'
});

// Pre-grouped runs of sub-zero periods — the shape curtailment logic wants.
const windows = await epex.getNegativePriceWindows();

// Tomorrow's auction clears around 14:00 CET; re-plan when it lands.
epex.onSpotPricesUpdated(prices => scheduler.replan(prices.entries));
```

Notes worth respecting:

- **Read `resolution`, don't assume it.** EPEX SPOT day-ahead moved to 15-minute periods in 2025, but older data is still hourly.
- **The series may be shorter than you asked for.** Before the day-ahead auction clears (14:00 CET/CEST), only today exists — check the last entry's `endTimestampIso`.
- **`retrievedAtIso` tells you how stale the cache is** after the device has been offline.
- Prices come both as `pricePerMwh` (the exchange's own unit) and `pricePerKwh` (the SDK's convention).
- Inverter appliances carry a `blockFeedInOnNegativePrices` flag in their metadata (`EnyoInverterApplianceMetadata`). The energy manager honours it while the energy manager setting `PvControl` is not `false` (`isInverterFeedInBlockedOnNegativePrices()`). It is configuration, not state: whoever controls the inverter is responsible for curtailing export to 0 W while the price is negative and lifting the curtailment afterwards. The price that counts is the feed-in price: the EPEX spot price under a fixed feed-in tariff, `getPrices(FeedIn)` under a dynamic one (direct marketing). Commands issued for it carry the reason `FeedInPriceNegative` (category `EnergyPrice`) with `electricityPricePerKwh` set to that price, signed.

Requires the `EpexSpotPrices` permission.

#### `usePvSystem(): EnergyAppPvSystem`

Register a PV system's structural configuration (kWp, DC string orientations, associated appliances) so other apps can reason about expected production.

```typescript
const pv = energyApp.usePvSystem();
await pv.registerPvSystem({
    id: 'pv-1',
    kWp: 9.6,
    dcStrings: [
        { azimuth: 180, tilt: 30 },
        { azimuth: 90, tilt: 30 }
    ]
});
const systems = await pv.getPvSystems();
```

Publishers need `PvSystemRegister`; consumers need `PvSystemUse`.

#### `useTimeseries(): EnergyAppTimeseries`

Query historical 15-minute aggregated data across the energy domain (PV production, battery SoC / power, meter values, grid power, home consumption, heatpump electrical / thermal, air-conditioning, temperature sensors, smart plugs). Some endpoints also support 1-minute resolution.

```typescript
const ts = energyApp.useTimeseries();
const last24h = await ts.query({
    dataType: 'pvProduction',
    resolution: '15m',
    startTime: Date.now() - 24 * 60 * 60 * 1000,
    endTime: Date.now()
});
```

Requires the `Timeseries` permission.

#### `useDiagnostics(): EnergyAppDiagnostics`

Every diagnostics publisher lives here. The platform forwards each payload to the cloud for fleet monitoring. Fire-and-forget.

| Method | Who calls it | What it carries |
|---|---|---|
| `publishCycleDiagnostics(cycle)` | energy manager, once per cycle | health of the planning loop (`EnyoEnergyManagerCycleDiagnostics`) |
| `publishCategoryFlexibility(flexibility)` | energy manager, once per planning round | flexibility announced and granted per appliance category |
| `publishForecastAccuracy(report)` | any app that forecasts | forecast accuracy per series, day and lead, see [Forecast accuracy](#forecast-accuracy) |
| `publishHeatCurveOptimizationAccuracy(report)` | heating-curve optimisation | offset, room vs target, outdoor temperature and saving per heating circuit and day |

Both accuracy methods take a report with a `mode` (`EnyoAccuracyReportModeEnum`):

- **`DailySummary`**: the final report of finished local days. Re-sending replaces it, so it is safe after a restart.
- **`Live`**: the day still running, scored so far, with `asOfIso`. Same shape as the daily summary. Republish as often as useful (e.g. hourly); each live report replaces the previous one, and the daily summary replaces it once the day is over.

Validate a cycle with `validateEnergyManagerCycleDiagnostics(cycle)` before publishing. Besides outcome, phase durations, forecaster calls, commands, acknowledgements, appliance steering and issues, a cycle can say:

- **why it ran and which one it was:** `trigger` (`EnyoEnergyManagerCycleTriggerEnum`: `timer`, `startup`, `price-update`, `appliance-change`, `user-request`, `grid-limitation-change`), `cycleSequence` (counts up from `1` per start, so gaps show lost publishes and a reset shows a restart) and `strategyVersion` (version of the planning logic).
- **how current its inputs were:** `inputFreshness` (`pricesAgeSeconds`, `pricesKnownUntilIso`, `stalestApplianceState`) and `forecastsConsumed[].ageSeconds`, so a plan built on stale data can be told apart from a bad plan.
- **which grid limits it planned around:** `gridLimitations`, one entry per limit type (§14a consumption cap, feed-in cap) with `limitW`, `sinceIso`, `untilIso`. An empty array means none was in force.
- **repeated issues once:** `issues[].count` merges repeats of the same issue.

The plan itself, with its estimated cost and savings, is published with `useEnergyManager().publishForecast()`, not here.

```typescript
const cycle: EnyoEnergyManagerCycleDiagnostics = {
    cycleStartedAtIso, cycleCompletedAtIso,
    outcome: EnyoEnergyManagerCycleOutcomeEnum.Completed,
    trigger: EnyoEnergyManagerCycleTriggerEnum.PriceUpdate,
    cycleSequence: 1287,
    strategyVersion: '2026.12-a',
    totalDurationMs: 842,
    phaseDurations, forecastsConsumed, commandsIssued, commandAcknowledgements,
    appliancesManaged, applianceSteering,
    plannedHorizonMinutes: 360,
    inputFreshness: {pricesAgeSeconds: 2400, pricesKnownUntilIso: '2026-12-10T23:00:00.000Z'},
    gridLimitations: [{type: EnyoGridOperatorLimitTypeEnum.Consumption, limitW: 4200, untilIso: '2026-12-09T20:00:00.000Z'}],
    issues: [],
};
validateEnergyManagerCycleDiagnostics(cycle);
energyApp.useDiagnostics().publishCycleDiagnostics(cycle);
```

#### Forecast accuracy

Report how well your forecasts matched what was measured. enyo evaluates the scores across the whole fleet ("Flotten-Monitoring"), so a forecast that drifts shows up before customers notice. Your app scores its own forecasts because only it knows which slots are meaningful — a curtailed PV slot, for example, cannot judge a PV forecast.

- **`useDiagnostics().publishForecastAccuracy({mode, scores})`** takes one `EnyoForecastDayScore` per forecast type, series (`applianceId`, omitted for a house-wide series), local day (`day`, a number `YYYYMMDD` in the site's time zone, e.g. `20261204`) and lead time (`EnyoForecastLeadEnum`: `DayAhead`, `TwentyFourHours`, `TwelveHours`, `SixHours`, `OneHour`, `FifteenMinutes`). Each score carries exactly one block, the one matching its `forecastType`, with readable names and units: `pvForecast` (`forecastedPvProductionKwh`, `actualPvProductionKwh`, …), `homeConsumptionForecast`, `heatpumpConsumptionForecast` (kWh, largest deviations in kW), `batterySocForecast` (`plannedSocPercent`, `actualSocPercent` as means, deviations in percentage points) or `roomTemperatureForecast` (`forecastedRoomTemperatureC`, `actualRoomTemperatureC` as means in °C, deviations in kelvin; one series per heat pump, compared with the room temperature of the heating circuit the forecast models). Publishing the same series, day and lead again replaces the earlier score, so re-sending after a restart is safe.
- **`useDiagnostics().publishHeatCurveOptimizationAccuracy({mode, days})`** takes the report of a heating-curve optimisation, one `EnyoHeatingCurveDay` per heating circuit and local day.
- **`mode`**: `DailySummary` for finished days (from `takeCompletedDays()`), `Live` with `asOfIso` for the day still running (from `peekCurrentDay()`).
- **Safe on every platform.** On an older platform, `useDiagnostics()` forwards daily summaries to the platform's forecast-accuracy package and drops live reports, or drops both when there is no such package (a warning is logged once), so you need no version check.
- **`useForecastAccuracy()` is deprecated.** Its `publishDayScores` / `publishHeatingCurveDays` still work and equal a `DailySummary` report.

Build the scores with **`ForecastDayScorer`** from the forecasts and measurements you already have:

1. **`noteForecast(seriesKey, slots, issuedAtMs)`** every time a forecast is computed. The scorer parks per lead time the value it will be judged on: `DayAhead` (`'day-ahead'`) is the forecast in force when the slot's local day began, i.e. the newest one issued before that midnight (only if there was none, the first forecast issued on the day); `TwentyFourHours` / `TwelveHours` / `SixHours` / `OneHour` / `FifteenMinutes` (`'24h'` / `'12h'` / `'6h'` / `'1h'` / `'15min'`) is the forecast in force when the slot was that far ahead, i.e. the newest one issued at least that long before the slot started — so `24h` is rolling, while `day-ahead` always means the forecast for the whole next day 00:00–23:59. Slot values are mean power in W for PV, home and heat-pump consumption, percent for the battery SoC, and °C for the room temperature.
2. **`settle(seriesKey, slotStartMs, actual, informative?)`** once a slot was measured. Pass `informative = false` for slots that cannot judge the forecast (curtailed, clipped, sensor outage) — they are dropped from every lane, so all lead times are compared on the same slots. Each slot is scored once.
3. **`peekCurrentDay(nowMs)`** whenever you want a live report: the scores of the day still running, without forgetting anything.
4. **`takeCompletedDays(nowMs)`** e.g. hourly. It returns every local day that is over (one slot after local midnight) exactly once and then forgets it. Per score you get `scoredSlots` and `hourlyScoredSlots` (24 local hours) plus the block of the forecast type: forecast and actual (kWh as W × slot hours, the mean SoC in percent, or the mean room temperature in °C), the absolute error, the largest signed deviation each way (`largestOverForecast` / `largestUnderForecast`, actual − forecast in kW, percentage points or kelvin) and the signed error per local hour, summed over the hour's scored slots (`hourlyErrorKwh` / `hourlyErrorPercentPoints` / `hourlyErrorKelvin`). Days with 23 or 25 hours are handled.
5. **`toJSON()` / `ForecastDayScorer.fromJSON(options, json)`** to persist the scorer, e.g. with `useStorage()`. `fromJSON` returns an empty scorer for missing, corrupt or incompatible state (other forecast type, time zone or slot length), so you can always restore on start.

```typescript
const options: ForecastDayScorerOptions = {
    forecastType: EnyoForecastAccuracyTypeEnum.PvProduction,  // slot values in W, fills `pvForecast` in kWh
    timeZone: 'Europe/Berlin',           // the site's IANA zone — defines `day` and the hour buckets
    scorerVersion: '1.0.0',              // bump when your scoring logic changes
    // slotMinutes: 15 (default)
    // leads: all six by default (FORECAST_ACCURACY_LEADS); score fewer with e.g.
    // leads: [EnyoForecastLeadEnum.DayAhead, EnyoForecastLeadEnum.OneHour],
};
const storage = energyApp.useStorage();
const scorer = ForecastDayScorer.fromJSON(options, await storage.load('pv-forecast-scorer'));

// whenever the forecast was recomputed
scorer.noteForecast(inverterId, forecast.map((slot) => ({startMs: slot.tsMs, value: slot.powerW})), Date.now());

// whenever a 15-minute slot was measured
scorer.settle(inverterId, slotStartMs, measuredMeanPowerW, !wasCurtailed);

// e.g. hourly
const now = Date.now();
const diagnostics = energyApp.useDiagnostics();
const scores = scorer.takeCompletedDays(now);
if (scores.length > 0) diagnostics.publishForecastAccuracy({mode: EnyoAccuracyReportModeEnum.DailySummary, scores});
diagnostics.publishForecastAccuracy({
    mode: EnyoAccuracyReportModeEnum.Live,
    scores: scorer.peekCurrentDay(now),
    asOfIso: new Date(now).toISOString(),
});
await storage.save('pv-forecast-scorer', scorer.toJSON());
```

#### `useSavings(): EnergyAppSavings`

Publish what the energy management saved the customer on a finished day, and read back which days were already reported.

The app settles a day by replaying its **measured** environment through a simulation of the same house running **uncontrolled**, and pricing both worlds against the tariff that actually applied. Publishing is an upsert keyed by `dayIso` + `method`, so a day may be recomputed after a backfill or a bugfix. The platform stores days and owns every aggregation above them (month, year, lifetime) — and excludes `Low` confidence days from those rollups.

```typescript
const savings = energyApp.useSavings();

// On boot: which days still need settling?
const { missingDayIsos } = await savings.getDailySavings({
    startDayIso: '2026-07-01',
    endDayIso: '2026-07-31'
});

for (const dayIso of missingDayIsos) {
    await savings.publishDailySavings({
        schemaVersion: 1,
        dayIso,
        timeZone: 'Europe/Berlin',
        dayStartUtcMs: startOfLocalDayUtcMs(dayIso),
        dayEndUtcMs: endOfLocalDayUtcMs(dayIso),   // 23 or 25 h on DST days
        method: EnyoSavingsMethodEnum.Settled,
        computedAtIso: new Date().toISOString(),
        calculatorVersion: '3.2.0',
        confidence: EnyoSavingsConfidenceEnum.High,
        confidenceIssues: [],
        costs: {
            currency: EnyoCurrencyEnum.EUR,
            optimizedCost: 1.42,
            baselineCost: 3.07,
            savings: 1.65,
            savingsFromSelfConsumption: 1.12,
            savingsFromArbitrage: 0.53
        },
        energy: { /* both worlds, Wh */ },
        metrics: { /* both worlds */ },
        attribution: [
            { applianceType: EnergyAppApplianceTypeEnum.Charger, savings: 0.91, shiftedEnergyWh: 12400 }
        ],
        coverage: [
            { series: 'pv', source: EnyoSavingsDataSourceEnum.Measured, expectedBuckets: 96, presentBuckets: 96 }
        ],
        assumptions: [
            { key: 'battery.dischargeEfficiency', value: 0.95 }
        ]
    });
}
```

Notes worth respecting when producing a report:

- **Publish both worlds, never only the delta.** A lone savings number is unauditable and cannot be re-aggregated.
- **Assumptions travel with the report.** The counterfactual rests on guesses; without them, changing a default silently rewrites history.
- **`dayIso` is a local calendar date.** The IANA zone and the exact UTC bounds go alongside — anything assuming 96 buckets is wrong twice a year.
- **The reference world is optional (`costs.referenceCost`).** It is the same uncontrolled load without PV, battery or energy management, bought at the calculator's reference tariff. `referenceCost - optimizedCost` is the total saving; `savings` stays the energy management's own part. Publish the reference tariff in `assumptions` under the key `reference.consumptionPricePerKwh`.
- **Per-slot detail (`slots`) is opt-in.** Settlement is stateless, so the app can regenerate it on demand; only publish it for days under investigation.
- **Units follow the platform:** energy in Wh, power in W, prices per kWh, currency as `EnyoCurrencyEnum`.

Requires the `Savings` permission.

#### `useTimeseriesStore(): EnergyAppTimeseriesStore`

Store your app's own timeseries — numbers (temperatures, internal registers, learned parameters) and text (states, modes, error codes) — and query them back. Use it for anything that is not already on the data bus (`useTimeseries()` covers that) and that changes over time (`useStorage()` rewrites a whole object per key and is the wrong fit).

- **Define once.** `defineSeries({name, valueType, unit?, retentionDays?})` is idempotent, so call it on every start. The `valueType` (`Number` or `Text`) is fixed so the host can store numbers compressed and text deduplicated. Series belong to your package only.
- **Write in batches.** `write(points)` takes up to 1000 points across several series. A point is identified by series, tags and timestamp, so writing it again overwrites it and retries are safe. Invalid points come back in `rejected`, and the rest of the batch is stored. For values that arrive one at a time, use `TimeseriesStoreWriteBuffer`: it stamps each point when added, writes in batches on size or on an interval, keeps points across failed writes, and flushes on `dispose()`.
- **Tags are for a few fixed dimensions** (`{phase: 'L1'}`, `{circuit: '2'}`), at most 8 per point. Every combination is its own stream, so never put changing values into tags.
- **Query.**
  - `queryPoints({series, fromIso, untilIso, tags?, order?, limit?, cursor?})` returns raw points page by page.
  - `queryAggregated({series, fromIso, untilIso, resolution, aggregations, tags?, groupByTags?})` returns host-side buckets (`'1m'` to `'1d'`, UTC-aligned) with `avg`/`min`/`max`/`sum` (number series only) and `count`/`first`/`last`. Only non-empty buckets are returned.
  - `getLatest(series, tags?)` returns the newest point per stream, e.g. to restore state after a restart.
- **Clean up.** The host drops points after the retention. `deletePoints({series, fromIso, untilIso, tags?})` removes a range, and `deleteSeries(name)` removes everything.

```typescript
const store = energyApp.useTimeseriesStore();
await store.defineSeries({name: 'compressor.temperature', valueType: EnyoTimeseriesStoreValueTypeEnum.Number, unit: '°C', retentionDays: 90});
await store.defineSeries({name: 'compressor.state', valueType: EnyoTimeseriesStoreValueTypeEnum.Text});

const buffer = new TimeseriesStoreWriteBuffer({store, interval: energyApp.useInterval(), flushInterval: '30s'});
energyApp.onShutdown(() => buffer.dispose());

buffer.add({series: 'compressor.temperature', value: 61.5, tags: {circuit: '1'}});
buffer.add({series: 'compressor.state', value: 'defrost'});

const hourly = await store.queryAggregated({
    series: 'compressor.temperature',
    fromIso: '2026-11-01T00:00:00Z',
    untilIso: '2026-11-02T00:00:00Z',
    resolution: '1h',
    aggregations: [EnyoTimeseriesStoreAggregationEnum.Avg, EnyoTimeseriesStoreAggregationEnum.Max],
    groupByTags: ['circuit'],
});
```

Validate during development with `validateTimeseriesStoreSeriesDefinition`, `validateTimeseriesStorePoints` and `validateTimeseriesStoreAggregatedQuery`. Requires the `TimeseriesStore` permission.

#### `useCommandLog(): EnergyAppCommandLog`

Record which register, configuration key or message your app wrote to an appliance — and read those
writes back. This is the answer to *"why did the device do that?"*: an appliance's state shows what it
is doing now, not that you wrote holding register 40023 four seconds ago because the energy manager cut
available power, nor that the write was rejected.

```typescript
const commandLog = energyApp.useCommandLog();

await commandLog.logCommand({
    applianceId,
    protocol: EnyoCommandProtocolEnum.Modbus,
    operation: 'write-single-register',
    target: '40023',
    previousValue: String(before),
    newValue: String(limitW),
    outcome: EnyoCommandOutcomeEnum.Success,
    reason: 'energy manager reduced available power',
});

// Everything we failed to write to this appliance today.
const failures = await commandLog.getCommands({
    applianceId,
    outcome: EnyoCommandOutcomeEnum.Failed,
    fromIso: startOfDay,
});
```

- **Writes, not reads.** Polling a register every two seconds does not belong here; recording reads
  would bury the writes the log exists for.
- **Log the attempt, not only the success.** `Failed`, `TimedOut` and `Rejected` entries are the ones
  someone goes looking for. `Rejected` is separate from `Failed` on purpose — a device that answered and
  refused is a different diagnosis from one that could not be reached.
- **Fill `reason`.** *What* was written can be reconstructed from the device; *why* cannot.
- **Never gate the command on the log.** Log after the write is attempted; a failure to log must not
  surface as a failure to control the appliance.
- **Append-only.** No update, no delete — a log the app can rewrite cannot explain an incident.
  Retention is the host's.
- **Reads span every app** unless you filter by `packageName`: two packages fighting over the same
  register are invisible from one app's own entries.

Requires the `CommandLog` permission.

#### `useWebhook(): EnergyAppWebhook`

Receive webhooks from a vendor cloud. Apps run behind NAT on the hub, so every app gets **one** public
endpoint on the enyo API instead; whatever JSON body is POSTed to it is forwarded to the app as a parsed object.

```typescript
const webhook = energyApp.useWebhook();

const url = await webhook.getWebhookUrl();     // stable per app installation
await vendorApi.subscribe({ callbackUrl: url });

const listenerId = webhook.listenForWebhook<VendorEvent>(async (event) => {
    // event: { webhookRequestId, source, receivedAtIso, body } — source defaults to 'custom-webhook'
    await handleVendorEvent(event.body);   // already parsed JSON
});
```

- **One endpoint per app.** Several event types share the same URL; tell them apart by the body.
- **The body is already parsed.** `body` is the JSON object the caller sent. The type parameter is an
  assertion, not validation — check the fields you rely on.
- **At-least-once delivery.** A call may be forwarded more than once and order is not guaranteed —
  deduplicate on `webhookRequestId`.
- **Hidden sources need a token.** Some webhook sources are only delivered to listeners that present their static
  access token. Pass it per listener; the listener then receives these sources in addition to the public ones:

  ```typescript
  webhook.listenForWebhook<VendorEvent>(handleEvent, {
      secretKeys: [{ source: 'vendor-cloud', token: vendorWebhookToken }]
  });
  ```

  The token only applies to that listener, and a source with a wrong token is not delivered. Keep the token in the
  secret manager, not in the source code.

Requires the `Webhook` permission.

#### `useAppIdentity(): EnergyAppIdentity`

Prove to any REST API (a vendor's or enyo's) that a call comes from **enyo Box `<deviceId>`**, **app `<packageName>`
version n**. The app gets one token (a JWT, ES256, signed by enyo, valid 14 days) and sends it as a bearer token.

```typescript
const { token } = await energyApp.useAppIdentity().getToken({ customClaims: { customer_id: 'C-17' } });

await fetch('https://api.vendor.example/v1/readings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ readings }),
});
```

- **Call `getToken()` per request, don't cache it.** The Box replaces the token when enyo rotates its key or revokes
  tokens. It is answered on the Box, without a cloud round trip.
- **Own fields (optional).** `customClaims` are signed into the token as `app_claims`. Keys: letters, digits and `_`
  (at most 64 characters); values: string, finite number or boolean; at most 20 fields and 2 KB. enyo signs them as
  "this app on this Box asserted them"; it does not check their content. The same fields again return the cached
  token; other fields make the Box fetch a new one.
- **Errors.** `getToken()` rejects when the Box has no valid token (never enrolled, offline longer than the token
  lives, revoked) or the custom fields are invalid; the message says why. On an enyo Box older than this feature it
  rejects as well.
- **It is a bearer token.** Send it over TLS only and don't log it.
- **No permission, no manifest entry.** The Box key never reaches the app.

##### Verifying the token (for the receiving API)

**Online check (simplest).** `POST https://<api>/api/energy-app-token/verify` with `{ token }` answers
`{ valid, reason?, claims }`. It also sees revocations immediately.

**Offline / own check.** Get the keys from the JWKS at `GET /api/energy-app-token/jwks` (also listed in
`/.well-known/openid-configuration`), or pin the enyo Box Root CA (`GET /api/box-pki/root.pem`) and follow `x5c` in
the token header. Check `typ: enyo-app+jwt`, ES256, `iss`, `aud: enyo-energy-app`, `exp`, and that `package_name` /
`cloud_package_id` is **your own app**. Offline verifiers learn about revocations only through the 14-day lifetime,
or by polling `GET /api/energy-app-token/revocations`.

Token claims:

| Claim | Meaning |
|---|---|
| `device_id` | The enyo Box the app runs on |
| `package_name`, `package_version` | The app and its version |
| `channel` | The release channel the app was installed from |
| `sdk_version` | The SDK version the app was built with |
| `installed_package_id`, `cloud_package_id` | The installation on the Box and the package in the enyo cloud |
| `key_protection` | How the Box key is held: `software`, `hardware` or `hardware-attested` (a vendor can require hardware) |
| `app_claims` | Optional: the app's own fields from `customClaims` |

#### `useSubscriptions(): EnergyAppSubscriptions`

Read the subscriptions a customer bought for this app **on this device**. The plans and their prices are
declared in the package definition (see [Subscription Plans](#subscription-plans)); enyo handles checkout,
billing, renewal and cancellation. The app never starts a purchase — it reads the result and reacts to it.

```typescript
import { isPlanActive } from '@enyo-energy/energy-app-sdk';

const subscriptions = energyApp.useSubscriptions();

// On boot: read the current state.
applyPlan(isPlanActive(await subscriptions.getSubscriptions(), 'premium'));

// Afterwards: purchases, renewals, cancellations, failed payments and expiry.
subscriptions.listenForSubscriptionChanges(async ({ subscription, previousStatus }) => {
    // previousStatus is undefined for a new subscription
    applyPlan(isPlanActive(await subscriptions.getSubscriptions(), 'premium'));
});
```

- **Use `isPlanActive()` / `isSubscriptionActive()`** instead of comparing statuses yourself. `trialing`, `active`,
  `cancelled-until-period-end` and `grace` count as active; `expired` does not.
- **`getSubscriptions()` returns expired subscriptions too**, so the app can tell "never bought" from "expired".
- **The listener does not replay the current state.** Call `getSubscriptions()` on boot.
- **Works offline.** The host keeps the last known state on the device and reports time-based changes (end of
  trial, grace or paid period) without a connection.
- **Fall back safely.** When a plan stops being active, release any control over appliances instead of leaving
  them in the last commanded state.
- **Per-unit plans:** report the units with `setUnits(planKey, units)` and check each one with
  `isUnitActive(subscriptions, planKey, unit)` — see [Per-unit plans](#per-unit-plans).
- **Point the user to an offer** with a notification target `{ type: 'subscription-offer', planKey: 'premium' }`,
  or set `EnergyAppStateEnum.SubscriptionRequired` when the whole app needs a plan (`subscriptionMode: 'required'`
  only).

For tests, `InMemorySubscriptions` implements the same interface; `upsertSubscription()` plays the part of enyo
and notifies the listeners.

Requires the `Subscriptions` permission.

#### `useConsent(): EnergyAppConsent`

Read the consents your package declares in `consents` of the package definition — whether each one is in force,
which version was agreed to, and whether the installer or the customer gave it. Consents are asked for in onboarding
guides (a `consent` block, or `consentKeys` on an `additional-setup` block) and recorded by enyo; the app only reads
the result. See [ONBOARDING.md](./ONBOARDING.md#asking-for-consent-consent-consentkeys).

```typescript
const consent = energyApp.useConsent();
const apply = (state: EnyoConsentState) => {
    if (state.consentKey === 'share-usage-data') usageSharing.setEnabled(state.granted);
};
(await consent.getConsents()).forEach(apply);
consent.listenForConsentChanges(apply);
```

- **Act on `granted`.** It is `false` for a consent never given, withdrawn, or given for an older `version`.
- **Validate the declarations** with `validatePackageConsents()` before publishing.

Not permission-gated: an app only ever sees its own package's consents.

### Operational Utilities

#### `useOnboardingV2(): EnergyAppOnboardingV2`

Serve the onboarding guides your app ships. Guides are **pulled, not published**: you register one handler, and the host calls it with "give me your v2 onboarding guides". You answer with the **complete set** or with **nothing** — there is no save, update or delete, and every answer replaces the host's picture of what your app offers.

```typescript
await energyApp.useOnboardingV2().registerOnboardingGuidesHandler(async (request) => {
    const result = { requestId: request.requestId, guides: buildGuides() };

    const { ok, errors } = validateOnboardingV2GuidesResult(result, {
        files: packageDefinition.files,
    });
    if (!ok) {
        console.error('onboarding guides invalid', errors);
        return null;   // keep whatever the host already has
    }

    return result;
});
```

`null` and `[]` are **not** the same answer: `[]` says "I genuinely have no guides" and drops the host's cached ones, `null` says "I cannot answer right now" and leaves them alone. Use `null` for transient failures. The host stops waiting after `request.timeoutMs`, so build the guides in memory rather than fetching them.

Guides declare **slots**, not values: `onboardingV2Block.dynamic(id, kind)` for an OCPP URL or a device IP. Register a second handler to fill them, and return `null` for anything you cannot resolve — a dynamic block is passive content, so an unresolved value never strands a run.

```typescript
await energyApp.useOnboardingV2().registerDynamicValueHandler(async (request) => {
    if (request.kind !== EnyoOnboardingV2DynamicKind.OcppUrl) return null;

    const { cloud, local } = await energyApp.useOcpp().getAvailableConnectionDetails();
    const endpoint = cloud ?? local;
    if (!endpoint) return null;   // unavailable beats wrong

    return { requestId: request.requestId, kind: request.kind, value: endpoint.url };
});
```

Guides can also carry `additional-setup` blocks — the one interactive block **your app** judges. It collects fields (including masked `Password`/`Token` fields, which v2 previously had no way to gather at all), calls a third handler, and branches on the outcome you return:

```typescript
await energyApp.useOnboardingV2().registerAdditionalSetupHandler(async (request) => {
    if (request.setupKey !== 'vendor-cloud-token') return { requestId: request.requestId, outcome: 'failed' };
    const token = request.values.find((v) => v.name === 'api-token')?.value;
    if (!token || !(await vendorCloud.verify(token))) {
        return { requestId: request.requestId, outcome: 'invalid' };
    }
    await energyApp.useSecretManager().saveSecret('vendor-cloud', { token });
    return { requestId: request.requestId, outcome: 'connected' };
});
```

Every such block must declare a `failed` outcome — it absorbs a rejection, a timeout, a missing handler, and an outcome value matching no branch (guide and handler are linked only by strings). Secrets are never logged, never prefilled, and not kept in run state. See [ONBOARDING.md](./ONBOARDING.md#app-defined-setups-additional-setup).

A `MultiSelect` field shows a list to tick. With `optionsFromApp: true` the list is loaded from your app when the step opens — for example the wallboxes on the account the installer has just signed in to. Supply it with `registerSetupOptionsHandler()`; preselect with `selected`. See [ONBOARDING.md](./ONBOARDING.md#picking-from-a-list-multi-select-and-options-from-the-app).

A setup that takes minutes declares `progressPhases` and `maxDurationMs` on the block and reports with `reportSetupProgress(request.requestId, {phaseKey, percent})`; the installer sees a progress bar with every phase done, running or still to come, and the guide moves on when the handler resolves. A setup the customer must allow first lists the package consents to ask for in `consentKeys`. See [ONBOARDING.md](./ONBOARDING.md#long-running-setups-progress-phases).

Guides pick the device on a screen of their own. `device-select` lists the network devices the run found; `eebus-device-select` lists the discovered EEBUS peers, filtered by the SHIP device type they announce (`EnyoEebusDeviceTypeEnum`); `zigbee-pairing` opens the Zigbee network and lists devices as they join (handler: `registerZigbeePairingHandler`, see [ONBOARDING.md](./ONBOARDING.md#pairing-zigbee-devices-zigbee-pairing)). Both carry their own `headline`/`description`, and both **skip the screen entirely** when exactly one candidate matches the filter — the handler still runs and the run is still bound, with `autoSelected: true` on the request. Register one handler per kind; a network device and an EEBUS peer are different things and neither handler is a fallback for the other:

```typescript
const onboarding = energyApp.useOnboardingV2();

await onboarding.registerDeviceSelectHandler(async (request) => ({
    requestId: request.requestId,
    applianceIds: await adoptDevices(request.devices, request.applianceId),
}));

await onboarding.registerEebusDeviceSelectHandler(async (request) => ({
    requestId: request.requestId,   // request.peer.ski identifies the paired device
    applianceIds: await adoptEebusPeer(request.peer, request.applianceId),
}));
```

On an `offline-reconnect` run the request carries the appliance that went offline — re-point it and answer with the same `applianceId` rather than creating a second one. See [ONBOARDING.md](./ONBOARDING.md#picking-the-device-device-select).

`appliance-select` lists the appliances that already exist on the site, filtered by `applianceTypes`, so a dry-contact app can learn which heat pump or wallbox its relay is wired to without the `listAll()` permission. Outcomes are `EnyoOnboardingV2ApplianceSelectOutcome` (`selected` / `not-found`). The handler gets the picked appliance, links the app's own smart plug to it (an `sgReadyRelays` entry on a heat pump or a `contactRelays` entry on a wallbox) and answers with the app's appliance ids:

```typescript
await onboarding.registerApplianceSelectHandler(async (request) => {
    await linkRelay(request.appliance, myPlugId);
    return { requestId: request.requestId, applianceIds: [myPlugId] };
});
```

See [ONBOARDING.md](./ONBOARDING.md#picking-an-existing-appliance-appliance-select).

For a package with several `connectionTypes`, a guide can declare the `connectionType` it covers; the host offers it only for runs where the user chose that type. Every request of a run (dynamic, additional-setup, validation, device-select, EEBUS, Zigbee, appliance-select) carries the chosen `connectionType`; record it on the appliances you create as `metadata.packageConnectionType`. See [ONBOARDING.md](./ONBOARDING.md#guides-per-connection-type-connectiontype).

Your answer wins over the host's own resolution, so a wrong value is worse than none — the installer pastes it into a charger and it fails minutes later as an `ocpp-connect` timeout. `validateOnboardingV2DynamicResult()` catches the copy-target mistakes (whitespace, a non-absolute URL, a plaintext scheme).

Each guide declares the `startVariant` it applies to (`device-not-found`, `device-found-config`, `manual-setup`, `maintenance`, `offline-reconnect`). It must **not** declare `vendorId` or `modelIds`: enyo attaches those bindings when the guide is registered, an app-supplied value is overwritten, and `validateOnboardingGuideV2()` warns about it. See [ONBOARDING.md](./ONBOARDING.md#serving-guides-the-host-pulls-the-app-never-publishes) for the full v2 model.

Not permission-gated.

#### `useOnboarding(): EnergyAppOnboarding`

> **Deprecated** — the v1 model. New guides use the v2 graph model and are served through [`useOnboardingV2()`](#useonboardingv2-energyapponboardingv2).

Drive a multi-step onboarding guide — start / advance / back / skip / cancel, persist responses, and observe step transitions.

```typescript
const guide = energyApp.useOnboarding();

await guide.startGuide('pv-setup', EnyoOnboardingGuideCategory.PvSystem);
const step = await guide.nextStep('pv-setup');
await guide.respondToStep('pv-setup', { answer: 'yes' });

const listenerId = guide.onStepListener('pv-setup', (event) => {
    console.log('step changed:', event.stepId);
});
```

#### `useSecretManager(): EnergyAppSecretManager`

Encrypted retrieval / storage of developer-org secrets (API keys, vendor tokens, OAuth client secrets). Strongly typed accessors keep the call site safe.

```typescript
const secrets = energyApp.useSecretManager();

await secrets.saveSecret('weather-api', { token: 'xyz' });
const cred = await secrets.getSecret<{ token: string }>('weather-api');

const names = await secrets.listAvailableSecrets();
await secrets.removeSecret('weather-api');
```

Requires the `SecretManager` permission.

#### `useSequenceGenerator(): EnergyAppSequenceGenerator`

Process-local monotonic counter, keyed by an arbitrary name. Use it for stable request / message IDs without coordinating across instances.

```typescript
const seq = energyApp.useSequenceGenerator();
const reqId = await seq.next('mqtt-publish');   // 1, 2, 3, …
const txId = await seq.next('ocpp-tx');         // independent counter
```

## Advanced Modbus Integration

The SDK includes a powerful, vendor-agnostic Modbus implementation for energy management systems. This allows you to connect to any Modbus-enabled device through configuration without code changes.

### ✨ Features

- **Vendor Agnostic** - Works with SMA, Fronius or any Modbus device via configuration
- **Type Safe** - Full TypeScript support with proper DataBus message types
- **Configurable** - Register addresses, data types, scaling all configurable
- **Fault Tolerant** - Built-in connection health monitoring and retry logic
- **Modular** - Clean separation between inverters, batteries, and meters

### 🚀 Quick Start

#### Basic Modbus Setup

```typescript
import { EnergyApp } from '@enyo-energy/energy-app-sdk';
import {
    EnergyAppModbusInverter,
    EnergyAppModbusBattery,
    EnergyAppModbusMeter
} from '@enyo-energy/energy-app-sdk';

const energyApp = new EnergyApp();
const dependencies = { client: energyApp, randomUUID: () => crypto.randomUUID() };

// Network device configuration
const networkDevice = {
    id: 'device-1',
    hostname: '192.168.1.100',
    // ... other network device properties
};

// Create configurable inverter
const modbusInverter = new EnergyAppModbusInverter(dependencies, {
    name: [{ language: 'en', name: 'Solar Inverter' }],
    registers: {
        serialNumber: {
            address: 400001,
            dataType: 'uint16'
        },
        power: {
            address: 400010,
            dataType: 'int32',
            required: true
        },
        voltageL1: {
            address: 400020,
            dataType: 'uint32',
            scale: 2
        },
        totalEnergy: {
            address: 400030,
            dataType: 'uint32'
        }
    },
    options: {
        unitId: 1,
        timeout: 5000
    }
}, networkDevice);

// Create battery with inverter dependency
const modbusBattery = new EnergyAppModbusBattery(dependencies, {
    inverter: modbusInverter,
    name: [{ language: 'en', name: 'Battery Storage' }],
    registers: {
        soc: {
            address: 500001,
            dataType: 'uint16',
            required: true
        },
        current: {
            address: 500005,
            dataType: 'int16',
            scale: 1
        },
        voltage: {
            address: 500010,
            dataType: 'uint16',
            scale: 1
        }
    },
    options: {}
});

// Create standalone meter
const modbusMeter = new EnergyAppModbusMeter(dependencies, {
    name: [{ language: 'en', name: 'Grid Meter' }],
    registers: {
        gridPower: {
            address: 600001,
            dataType: 'int32',
            required: true
        },
        gridFeedInEnergy: {
            address: 600010,
            dataType: 'uint32'
        },
        gridConsumptionEnergy: {
            address: 600020,
            dataType: 'uint32'
        }
    },
    options: {
        unitId: 2
    }
}, networkDevice);

// Connect and start data collection
await modbusInverter.connect();
await modbusBattery.connect();
await modbusMeter.connect();

// Fetch data (returns proper DataBus messages)
const inverterData = await modbusInverter.updateData();
const batteryData = await modbusBattery.updateData();
const meterData = await modbusMeter.updateData();
```

### 📊 Supported Data Types

- `uint16` - 16-bit unsigned integer (1 register)
- `int16` - 16-bit signed integer (1 register)
- `uint32` - 32-bit unsigned integer (2 registers)
- `int32` - 32-bit signed integer (2 registers)
- `float32` - 32-bit float (2 registers)

### ⚙️ Register Configuration

```typescript
interface EnergyAppModbusRegisterConfig {
    address: number;                    // Modbus register address
    dataType: EnergyAppModbusDataType;  // Data type
    scale?: number;                     // Scaling factor (FIX2 = scale 2)
    quantity?: number;                  // Number of registers (auto-calculated)
    required?: boolean;                 // Whether register is required
}
```

### 🔄 DataBus Integration

The Modbus implementation seamlessly integrates with the enyo DataBus using typed messages:

- `EnyoDataBusInverterValuesV1` - Inverter data messages
- `EnyoDataBusBatteryValuesUpdateV1` - Battery data messages
- `EnyoDataBusMeterValuesUpdateV1` - Meter data messages

All messages include proper timestamps and message types for seamless integration with the enyo platform.

### 🛠️ Error Handling

The implementation provides comprehensive error handling with specific error types:

- **EnergyAppModbusConfigurationError** - Invalid configuration parameters
- **EnergyAppModbusConnectionError** - Connection and communication failures
- **EnergyAppModbusReadError** - Register read failures with context

```typescript
try {
    await modbusInverter.connect();
    const data = await modbusInverter.updateData();
} catch (error) {
    if (error instanceof EnergyAppModbusConnectionError) {
        console.error('Connection failed:', error.message);
        // Handle connection issues
    } else if (error instanceof EnergyAppModbusConfigurationError) {
        console.error('Configuration error:', error.message);
        // Fix configuration issues
    }
}
```

### 🏗️ Architecture

The Modbus implementation follows a clean, modular architecture:

- **EnergyAppModbusInverter** - Configurable inverter implementation
- **EnergyAppModbusBattery** - Battery with inverter dependency support
- **EnergyAppModbusMeter** - Standalone meter implementation
- **EnergyAppModbusRegisterMapper** - Configuration-driven register access
- **EnergyAppModbusDataTypeConverter** - Vendor-agnostic data handling
- **EnergyAppModbusFaultTolerantReader** - Fault-tolerant communication layer
- **EnergyAppModbusConnectionHealth** - Connection health monitoring

This modular design ensures maintainability, testability, and extensibility for future enhancements.

## Appliance Management

`ApplianceManager` is the recommended way to keep the SDK's appliance list and your in-process state in sync. It wraps `useAppliances()` with caching, identifier-based lookup strategies, bulk operations, and helpers that the device-integrations and `NetworkDeviceManager` consume internally.

```typescript
import { ApplianceManager } from '@enyo-energy/energy-app-sdk';

const applianceManager = await ApplianceManager.initialize(energyApp, {
    // Optional config: identifier strategy, cache options, etc.
});

// Create or update by identifier (idempotent — uses the configured strategy).
const applianceId = await applianceManager.createOrUpdateAppliance({
    identifier: 'sn-1234567890',
    name: [{ language: 'en', name: 'Inverter A' }],
    type: EnyoApplianceTypeEnum.Inverter,
    /* ... */
});

// Lookups
const inverters = await applianceManager.getAppliancesByType(EnyoApplianceTypeEnum.Inverter);
const byId = await applianceManager.findApplianceById(applianceId);
const matches = await applianceManager.findByIdentifier('sn-1234567890');

// State transitions
await applianceManager.updateApplianceState(
    applianceId,
    EnyoApplianceConnectionType.Modbus,
    EnyoApplianceStateEnum.Connected
);
```

**Key methods**

| Method | Purpose |
|---|---|
| `static initialize(app, config?)` | Build a manager, prime the cache, install SDK listeners. |
| `createOrUpdateAppliance(config)` | Upsert by the configured `IdentifierStrategy`. Returns the appliance ID. Throws `MissingIdentifierError` if the strategy returns no identifier, or `DuplicateIdentifierError` if the identifier maps to more than one appliance. |
| `updateAppliance(id, patch)` | Patch an existing appliance. |
| `removeAppliance(id)` / `removeAppliancesByIdentifier(id)` | Delete one / many. |
| `findApplianceById(id)` | SDK lookup by appliance ID. Returns `null` on not-found; **propagates** SDK errors. |
| `findByIdentifier(extractedId)` | Cache-first lookup keyed by the configured identifier strategy. Falls through to one SDK list call on cache miss. |
| `findFirstByStrategies(value, strategies)` | Probes each strategy in order against the SDK list; returns the first match plus which strategy hit. |
| `findAppliancesByNetworkDeviceId(deviceId)` | Synchronous, cache-backed reverse lookup from a NetworkDevice to its appliances. |
| `getAppliancesByType(type)` / `getAllAppliancesByType(type)` | Filtered listing (own / all). |
| `updateApplianceState(id, connection, state)` | State transitions (`Connected` / `Offline` / `Error` / …). |
| `setAppliancesStateByIdentifier(id, state)` | Bulk state transition for every appliance sharing an identifier; preserves each appliance's existing `connectionType`. |
| `bulkUpdate(updates)` | Atomic batch of state changes. |
| `setIdentifierStrategy(strategy, rebuildCache)` / `getIdentifierStrategy()` | Swap the identifier-resolution strategy at runtime. `rebuildCache` is required: pass `false` to keep the cached appliances and just recompute the in-memory identifier index against the new strategy, or `true` to force a full refresh from the SDK. |
| `refreshCache()` / `clearCache()` | Manual cache control. |
| `dispose()` | Release SDK listeners. |

Identifier strategies are exported from the package — typical choices match on serial number, network device, or a composite of `manufacturer + model + sn`.

For devices without a serial number, use `NetworkDeviceIdStrategy` as the fallback rather than `HostnameStrategy`. A hostname changes (IP address ↔ DNS name, router renames), and every change creates a second appliance. The network device id stays the same, because the box matches network devices by their MAC address. The strategy identifies an appliance by `type` + its first network device id. An optional sub-key, such as the Modbus unit id or a battery index, tells apart several appliances of the same type behind one gateway:

```typescript
const manager = await ApplianceManager.initialize(energyApp, {
    identifierStrategy: IdentifierStrategyFactory.fallback([
        IdentifierStrategyFactory.serialNumber(),
        IdentifierStrategyFactory.networkDeviceId(a => a.metadata?.modbus?.unitId),
    ]),
});
```

With this strategy, pass `networkDevices` on every `createOrUpdateAppliance` call. Without them no identifier can be extracted.

`createOrUpdateAppliance` keeps the stored `networkDeviceIds` when a call omits `networkDevices`, so a link added from the backoffice survives the app's next save. Pass `networkDevices: []` to clear the links.

### Battery-powered appliances

An appliance that runs on its own cell — a wireless room sensor, a radio button, a battery-backed gateway — declares `EnyoApplianceAvailableFeaturesEnum.BatteryPowered` and reports `EnyoAppliance.batteryState`:

```typescript
await appliances.save({
    // …
    availableFeatures: [EnyoApplianceAvailableFeaturesEnum.BatteryPowered],
    batteryState: {
        levelPercent: 62,
        low: false,
        replaceable: true,
        measuredAtIso: new Date().toISOString(),
    },
});
```

Publish changes on `ApplianceStateUpdateV1` (`data.batteryState`) when the level moves meaningfully or `low` flips — not on every reading, or a sensor reporting hourly fills the bus with a number that changes once a month.

- **This is not a home storage battery.** `EnyoApplianceBatteryState` is about keeping a sensor alive; `EnyoBatteryState` is the runtime state of a `Storage` appliance, in kWh and priced. The names are close and the concepts are unrelated.
- **`low` is the load-bearing field, not `levelPercent`.** A primary cell's voltage barely moves until it is nearly flat, so many devices report only a coarse level or none at all. Set `low` from whatever the device actually says rather than leaving a consumer to pick a threshold it cannot calibrate.
- **Declare the feature even before the first reading.** It is how a maintenance view knows to watch for a flat battery, and it keeps a device whose reporting is intermittent from appearing and disappearing from that list.
- **Always set `measuredAtIso`.** These devices report rarely, so a level without an age says nothing about whether the device is still alive — which is the question a low battery is usually asked alongside.

### Connection type of an appliance

An app that supports several connection types learns the one the user
chose from the `connectionType` of each onboarding request. It records it on the appliances it creates, in
`metadata.packageConnectionType`, so it knows at runtime how to reach each appliance.

### Wireless signal quality

An appliance connected over a radio link — Wi-Fi, Zigbee, Bluetooth — reports the link's quality as `EnyoAppliance.signalState`:

```typescript
await appliances.save({
    // …
    signalState: {
        rssiDbm: -71,
        linkQuality: 148,
        quality: 'fair',
        measuredAtIso: new Date().toISOString(),
    },
});
```

Publish changes on `ApplianceStateUpdateV1` (`data.signalState`) when `quality` changes — not on every reading, since signal strength jitters by a few dB all the time.

- **`quality` is the load-bearing field.** `rssiDbm` and `linkQuality` mean different things per protocol (Zigbee LQI is 0–255, Wi-Fi RSSI is in dBm), so they cannot be compared across appliances. Derive `quality` in your app, which knows the protocol's thresholds.
- **Report raw values verbatim.** Leave `rssiDbm` or `linkQuality` out when the radio doesn't report them rather than converting one into the other.
- **Omit `signalState` on wired appliances.**

## Network Devices & Access Recovery

Packages that talk to local hardware over TCP (Modbus, SunSpec, EEBUS over SHIP, REST) must deal with two failure modes the `useNetworkDevices()` API exposes only at a low level:

1. **Network-access-denied errors** — `EnyoNetworkDevice.accessStatus` is device-wide (`granted | denied | pending`). It does **not** carry per-port grants. A device can report `'granted'` while your package never received (or has since lost) access to its Modbus port, and the first symptom is the runtime error `[NET] Network access denied: Host '...:502' is not in the allowed list.` from a poll cycle.
2. **User-driven access transitions** — the user revokes or re-grants access via the UI; the SDK fires `listenForDeviceAccessChange`, and packages need to disconnect / reconnect accordingly.

The SDK ships two classes that encapsulate this lifecycle so packages don't reinvent it: a low-level **`NetworkAccessGuard`** for access-denied recovery, and a higher-level **`NetworkDeviceManager`** that wires the guard together with all the network-device listeners and the package's `ApplianceManager`.

### NetworkAccessGuard

`NetworkAccessGuard` recovers from access-denied errors raised by the SDK's network layer. Construct one per package with the ports it needs and a restored-callback that reconnects whatever client was reading from the device.

```typescript
import { NetworkAccessGuard } from '@enyo-energy/energy-app-sdk';

const accessGuard = new NetworkAccessGuard(energyApp, {
  ports: [502],
  onAccessRestored: async (networkDeviceId) => {
    await myModbusPool.reconnect(networkDeviceId);
  },
});

// Precondition before a Modbus connect:
if (!(await accessGuard.ensureAccess(networkDevice.id))) {
  console.warn(`Modbus port access not granted for ${networkDevice.hostname}`);
  return;
}

// Wrap any Modbus read so an access-denied error triggers recovery:
const registers = await accessGuard.withAccessGuard(networkDevice.id, () =>
  modbusClient.readHoldingRegisters(40000, 4),
);
```

Recovery lifecycle:

1. A read fails inside `withAccessGuard`. The guard detects the access-denied error via `NetworkAccessGuard.isAccessDeniedError(error)`, re-throws it to the caller (so the current poll cycle fails fast), and kicks off recovery in the background.
2. The guard calls `requestDeviceAccess(deviceId, ports)`. If the SDK answers `'granted'` synchronously (the port was just missing from the allow-list and no user prompt is needed), the `onAccessRestored` handler fires immediately.
3. Otherwise the device stays in a pending set and the `listenForDeviceAccessChange` registration fires the handler when the SDK reports the device flipped to `'granted'`.

Re-entrancy: repeated `recoverAccess(...)` calls for the same device while a recovery is already in flight are coalesced — the handler runs exactly once per restoration.

The guard exposes:

| Method | Purpose |
| --- | --- |
| `static isAccessDeniedError(error)` | Recognise the SDK's access-denied error string |
| `ensureAccess(deviceId)` | Idempotent port-allow-list request before a connect |
| `withAccessGuard(deviceId, action)` | Wrap any async TCP call — recovers on access-denied |
| `recoverAccess(deviceId)` | Explicit recovery trigger after catching an access-denied error |
| `onAccessRestored(handler)` / `onAccessDenied(handler)` | Register additional handlers at runtime; returns a disposer |
| `isRecovering(deviceId)` | Introspect whether a recovery is in flight |
| `dispose()` | Tear down the SDK listener |

### NetworkDeviceManager

`NetworkDeviceManager` is the recommended entry point for any package that owns appliances backed by NetworkDevices. It bundles a `NetworkAccessGuard` with the three NetworkDevice-related SDK listeners (`listenForDeviceAccessChange`, `listenForDetectedDevice`, `listenForNetworkDeviceRemoved`) and resolves every event into **per-appliance callbacks** by joining against the package's `ApplianceManager`.

```typescript
import {
  ApplianceManager,
  EnergyApp,
  NetworkDeviceManager,
} from '@enyo-energy/energy-app-sdk';

const energyApp = new EnergyApp();
const applianceManager = await ApplianceManager.initialize(energyApp);

const networkManager = await NetworkDeviceManager.initialize(
  energyApp,
  applianceManager,
  {
    ports: [502],
    autoToggleApplianceState: true,
    onApplianceAccessRestored: async ({ appliance, networkDeviceId }) => {
      // Re-establish a Modbus session and restart the polling loop for this appliance.
      await myModbusPool.reconnect(networkDeviceId);
    },
    onApplianceAccessRevoked: async ({ appliance, networkDeviceId }) => {
      // User revoked access in the UI — tear down the connection.
      await myModbusPool.disconnect(networkDeviceId);
    },
    onApplianceAccessDenied: async ({ appliance, networkDeviceId }) => {
      // An access-denied error was just observed at runtime — mark the
      // appliance offline. `autoToggleApplianceState: true` already does
      // this; the handler is here for any custom side-effects.
    },
    onApplianceNetworkDeviceRemoved: async ({ appliance, networkDeviceId }) => {
      await myModbusPool.disconnect(networkDeviceId);
    },
    onNetworkDeviceDetected: async (devices) => {
      // New device found — classify + connect.
      for (const device of devices) {
        await classifyAndConnect(device);
      }
    },
    onNetworkDeviceAccessChanged: async (deviceId, status) => {
      // Optional: raw access-status passthrough, fires even for devices
      // the package has no appliances on yet. Useful for first-time
      // onboarding where a 'granted' transition needs to drive a discovery
      // pass before any appliance exists.
    },
  },
);

// Every Modbus read inside the poll loop:
await networkManager.withAccessGuard(networkDeviceId, () =>
  modbusClient.readHoldingRegisters(40000, 4),
);
```

What the manager handles for you:

- **Access-denied recovery** — `withAccessGuard` / `ensureAccess` delegate to the bundled `NetworkAccessGuard`.
- **User-driven transitions** — on `listenForDeviceAccessChange`, the manager dispatches `onApplianceAccessRestored` on `'granted'` and `onApplianceAccessRevoked` on `'denied'` / `'pending'`, resolving each transition into the per-appliance events your reconnect/disconnect code needs.
- **Listener dedup** — both the manager's SDK access-change listener and the guard's own restored callback feed into the same internal `dispatchAccessRestored`. The manager records which devices have already been dispatched for the current `'granted'` transition and short-circuits a second dispatch, so the dedup is order-independent and does not rely on SDK listener FIFO semantics. The mark is cleared on the next non-granted transition or device removal.
- **AccessDenied vs AccessRevoked** — both signal "the package can no longer read this device", but the source differs. `onApplianceAccessDenied` fires when `withAccessGuard` catches a runtime read error (the SDK's "Network access denied" message). `onApplianceAccessRevoked` fires when the SDK explicitly reports a status transition to `'denied'` or `'pending'` (typically a user-driven UI action). Wire both if you want a single "lost access" signal — they will not double-fire for one underlying event.
- **One manager per `EnergyApp`** — `NetworkDeviceManager.initialize` enforces a single active manager per `EnergyApp` instance. Calling it a second time without first calling `dispose()` throws `NetworkDeviceManagerAlreadyInitializedError`. After disposal a fresh manager can be created.
- **Device removal** — on `listenForNetworkDeviceRemoved`, the manager fires `onApplianceNetworkDeviceRemoved` per affected appliance and clears its cache.
- **Optional auto-state toggle** — with `autoToggleApplianceState: true`, the manager flips affected appliances to `EnyoApplianceStateEnum.Offline` on denial / revocation / removal, and back to `EnyoApplianceStateEnum.Connected` on restoration, via `applianceManager.updateApplianceState(...)`.

Every handler is also registerable at runtime via `manager.onApplianceAccessRestored(fn)` / `onApplianceAccessDenied(fn)` / `onApplianceAccessRevoked(fn)` / `onApplianceNetworkDeviceRemoved(fn)` / `onNetworkDeviceDetected(fn)` / `onNetworkDeviceAccessChanged(fn)`, each returning a disposer.

### Startup pattern

The SDK's `listenForDeviceAccessChange` only fires on *transitions* — devices that are already `'granted'` from a previous session won't trigger it. Recommended startup flow for a package that supports both first-onboarding and warm restarts:

```typescript
client.register(async () => {
  const applianceManager = await ApplianceManager.initialize(client);
  const networkManager = await NetworkDeviceManager.initialize(
    client,
    applianceManager,
    {
      ports: [502],
      onApplianceAccessRestored: ({ networkDeviceId }) => connectDevice(networkDeviceId),
      onApplianceAccessRevoked: ({ networkDeviceId }) => disconnectDevice(networkDeviceId),
      onNetworkDeviceDetected: async (devices) => {
        for (const device of devices) await connectDevice(device.id);
      },
    },
  );

  // Warm-restart: reconnect to devices that already have access.
  const granted = await client.useNetworkDevices().getDevices({ accessStatus: 'granted' });
  for (const device of granted) {
    await connectDevice(device.id);
  }

  client.updateEnergyAppState(EnergyAppStateEnum.Running);
});

async function connectDevice(networkDeviceId: string) {
  if (!(await networkManager.ensureAccess(networkDeviceId))) return;
  // ...classify, open modbus client, register appliances...
}
```

This pattern matches the wiring used by real Sungrow / Fronius energy-app packages: one `NetworkDeviceManager` per package, `ensureAccess` before every connect, `withAccessGuard` around every poll, and a single `getDevices({ accessStatus: 'granted' })` pass at startup to cover the warm-restart case.

## Package Files

Ship images and other public assets with your package. You declare them by local path
and name in the package definition, the enyo CLI uploads them during `enyo release`,
and the rest of the definition refers to each upload **by name** rather than by URL —
so nothing has to hard-code a URL that only exists after the release.

Today the consumers are the onboarding v2 image block (see ONBOARDING.md) and the
[scene visuals](#scene-visuals).

```typescript
import {
    defineEnergyAppPackage,
    definePublicFile,
    validatePackageFiles
} from '@enyo-energy/energy-app-sdk';

const packageDef = defineEnergyAppPackage({
    // ...
    files: [
        definePublicFile({
            name: 'dip-switches',
            path: './assets/onboarding/dip-switches.png',
            internalComment: 'Photo of the DIP block behind the front cover'
        }),
        definePublicFile({name: 'wiring', path: './assets/onboarding/wiring.jpg'})
    ]
});

// then, in a guide:
onboardingV2Block.imageFile('show-dips', 'dip-switches');
```

| Field | Meaning |
|---|---|
| `name` | Kebab-case slug, unique in the package. The handle everything else refers to — treat it as an API; renaming it breaks every reference. |
| `path` | Path relative to the package root. Must stay inside the package: absolute paths, `..` and URLs are rejected. |
| `mimeType` | Optional; inferred from the extension when omitted. |
| `internalComment` | Optional note, never shown to users. |

**Every entry is public.** The upload is readable by anyone with (or guessing) its URL,
with no authentication in front of it — that is the point: an installer app has to show
the image before the energy app runs anywhere. Declare vendor material only —
installation diagrams, wiring photos, product shots — never customer data, credentials
or licensed content.

This is unrelated to `useFiles()`, the runtime API for offering a user a file to save:
those bytes are produced on demand by the running app and never become a URL.

Validate the declarations before releasing:

```typescript
const {ok, errors, warnings} = validatePackageFiles(packageDef.files);
// or: assertValidPackageFiles(packageDef.files) — throws PackageFilesValidationError
```

It checks that names are unique slugs, that paths stay inside the package and carry an
extension, and that any declared MIME type is well formed; two names pointing at one
path is a warning.

## Scene Visuals

Show the customer's own heat pump, battery, inverter or wallbox in the enyo house scene
instead of a generic device. The exact image format, sizes, anchors and how to render one
are in [DEVICE_RENDERINGS.md](./DEVICE_RENDERINGS.md). Each visual is a rendering made with the enyo render kit
`enyo-scene-v1`, which fixes camera, light and scale. Its images are ordinary
[package files](#package-files): the enyo CLI uploads them on release to the public
bucket like every other file, and the visual refers to them by name.

```typescript
import {
    defineEnergyAppPackage,
    definePublicFile,
    EnyoApplianceTypeEnum,
    validatePackageSceneVisuals
} from '@enyo-energy/energy-app-sdk';

const packageDef = defineEnergyAppPackage({
    // ...
    files: [
        definePublicFile({name: 'nibe-s2125', path: './assets/scene/nibe-s2125.webp'}),
        definePublicFile({name: 'nibe-s2125-winter', path: './assets/scene/nibe-s2125-winter.webp'}),
    ],
    sceneVisuals: [{
        name: 'nibe-s2125',
        applianceType: EnyoApplianceTypeEnum.Heatpump,
        match: [{vendorName: 'NIBE', modelNames: ['S2125-8', 'S2125-12']}],
        images: {default: 'nibe-s2125', winter: 'nibe-s2125-winter'},
        anchor: {x: 107, y: 270},   // floor point in px of the image
        renderKit: 'enyo-scene-v1',
    }],
});

const {ok, errors} = validatePackageSceneVisuals(packageDef);
```

| Field | Meaning |
|---|---|
| `name` | Kebab-case, unique in the package. Appliances refer to it in `metadata.sceneVisualName`. |
| `applianceType` | `Heatpump`, `Storage`, `Inverter` or `Charger`; the other types have no spot in the scene. |
| `match` | Vendors and models from `compatibility`. Omit to use it for all of the app's devices of the type. |
| `images` | `default`, and optionally `winter` (snow on top surfaces, same size and anchor). |
| `anchor` | The point placed on the device's spot: bottom centre of the base, or of the mounting plate for wall devices. |
| `renderKit` | Always `'enyo-scene-v1'` today. |

**Which visual an appliance gets:** the one named in `metadata.sceneVisualName` (for
apps that only learn the exact model at runtime, e.g. over Modbus), else one that matches
the vendor and model, else one that matches the vendor, else the one without `match`.
`resolveSceneVisual()` does the same, for tests.

**Image format (`enyo-scene-v1`):** WebP with a transparent background, sRGB, at 2× the
scene (canvas 1560 × 1200), cropped to the device plus 4 px of margin, with only a soft
contact shadow baked in. The largest image per type is in `ENYO_SCENE_V1_MAX_IMAGE_SIZE`
(heat pump 214 × 274, battery 94 × 216, inverter 90 × 110, wallbox 38 × 114 px).

`validatePackageSceneVisuals()` rejects unknown file names, files that are not WebP,
vendors and models missing from `compatibility`, two visuals matching the same device,
and bad anchors. Given measurements of the files in `options.images`, it also rejects
images without transparency, images larger than the maximum, anchors outside the image,
and winter images of another size.

> **Preview (`@experimental`):** the format is measured from the current renders and not
> yet confirmed by design, the Blender kit does not exist yet, and the enyo CLI does not
> measure the image files yet. Once confirmed, `enyo-scene-v1` never changes; other
> values become `enyo-scene-v2`.

### Model images

A front-view 3D rendering of one model, shown in onboarding, the store's compatibility
list and the device page. Set it on the model in `compatibility`; the file is an ordinary
package file and is uploaded publicly on release.

```typescript
files: [definePublicFile({name: 'nibe-s2125-front', path: './assets/models/nibe-s2125-front.webp'})],
compatibility: [{vendorName: 'NIBE', models: [{
    modelName: 'S2125-8',
    features: [/* ... */],
    modelImage: {file: 'nibe-s2125-front', renderKit: 'enyo-model-v1'},
}]}],
```

Format (`enyo-model-v1`): WebP with a transparent background, exactly 1024 × 1024 px,
straight front view, device centred on a baseline 64 px above the bottom, larger side
896 px. `validatePackageModelImages()` checks the declarations, and given measurements in
`options.images` also rejects images without transparency or of another size. Details in
[DEVICE_RENDERINGS.md](./DEVICE_RENDERINGS.md#part-2-model-images).

> **Preview (`@experimental`):** the format is a proposal not yet confirmed by design, the
> Blender kit does not exist yet, and the enyo CLI does not measure the image files yet.
> Once confirmed, `enyo-model-v1` never changes; other values become `enyo-model-v2`.

## Subscription Plans

Sell a one-time purchase or a monthly or yearly subscription for the whole app or for parts of it. Declare the plans, **including their prices**,
in the package definition. The enyo CLI reads them during `enyo release`; enyo offers them to the customer and
handles checkout, VAT, invoices, renewal and cancellation. Subscriptions belong to the **device** the app runs on.

```typescript
import {
    defineEnergyAppPackage,
    defineSubscriptionPlan,
    EnergyAppPermissionTypeEnum,
    EnyoCurrencyEnum,
    EnyoSubscriptionModeEnum,
    EnyoSubscriptionPaymentIntervalEnum,
    validatePackageSubscriptionPlans
} from '@enyo-energy/energy-app-sdk';

const packageDef = defineEnergyAppPackage({
    // ...
    permissions: [EnergyAppPermissionTypeEnum.Subscriptions /* , ... */],
    subscriptionMode: EnyoSubscriptionModeEnum.Required,   // see "Subscription mode" below
    subscriptionPlans: [
        defineSubscriptionPlan({
            planKey: 'premium',
            paymentInterval: EnyoSubscriptionPaymentIntervalEnum.Yearly,
            prices: [{ amountWithoutTax: 41.18, currency: EnyoCurrencyEnum.EUR }],
            trialDays: 30,
            storeEntry: [
                {
                    language: 'en',
                    title: 'Premium',
                    shortDescription: 'Optimises your heat pump with dynamic prices.',
                    benefits: ['Dynamic price optimisation', 'Heat pump boost']
                },
                {
                    language: 'de',
                    title: 'Premium',
                    shortDescription: 'Optimiert deine Wärmepumpe mit dynamischen Preisen.',
                    benefits: ['Optimierung nach dynamischen Preisen', 'Wärmepumpen-Boost']
                }
            ]
        })
    ]
});
```

| Field | Meaning |
|---|---|
| `planKey` | Kebab-case slug, unique in the package. Subscriptions refer to the plan by it — treat it as an API. |
| `paymentInterval` | `one-time`, `monthly` or `yearly`. One-time purchases never renew and stay `active` until refunded. |
| `pricingModel` | `per-package` (default): one price for the package on the device. `per-unit`: the price is charged per unit — see [Per-unit plans](#per-unit-plans). |
| `prices` | One net price per currency. `amountWithoutTax` is always the **total for one interval** — per month, per year, or the single one-time amount; per unit for `per-unit` plans — in the currency (not cent), at most two decimals; enyo adds VAT. |
| `trialDays` | Optional free trial in days. Not allowed for `one-time` plans. |
| `storeEntry` | Title, short description and optional benefits; `de` and `en` are required. Prefer `includedFeatures` over `benefits`. |
| `includedFeatures` | Optional feature keys from `subscriptionFeatures`, or `{ featureKey, value }` with a translated value — see [Offer screen](#offer-screen). |
| `highlight` | Optional badge: `recommended`, `best-value` or `most-popular`. At most one plan per package. |
| `internalComment` | Optional note, never shown to users. |

What a plan unlocks is decided by the app: check `isPlanActive(subscriptions, planKey)` at runtime (see
[`useSubscriptions()`](#usesubscriptions-energyappsubscriptions)).

### Subscription mode

As soon as a package declares `subscriptionPlans`, it must also declare `subscriptionMode`: does the app work
without a plan at all? enyo uses it to decide what to offer — a free base option next to the plans, a downgrade to
that base in the subscription management, and the wording of the cancellation and uninstall texts.

| `subscriptionMode` | Meaning | App state without an active plan |
|---|---|---|
| `required` | The app sells its whole function; without a plan it does nothing useful. enyo offers no free option, and cancelling warns that the app stops working. | Reports `SubscriptionRequired`, and `Running` again once a plan is active. |
| `optional` | The app has a free base; its plans add features. enyo offers the free base and lets the customer downgrade to it. | Keeps running. **Never** reports `SubscriptionRequired` — gate only the paid features with `isPlanActive()` / `isUnitActive()`. |

```typescript
defineEnergyAppPackage({
    // ...
    subscriptionMode: EnyoSubscriptionModeEnum.Optional,
    subscriptionPlans: [/* price optimisation on top of free basic control */]
});
```

In tests, `InMemorySubscriptions` takes the mode as its third constructor argument; `assertEnergyAppState(state)`
throws when an `optional` package reports `SubscriptionRequired`. The same check is available as
`assertEnergyAppStateMatchesSubscriptionMode(mode, state)`.

### Offer screen

Promote the plans on the screen where enyo sells them: declare a **feature catalog** once, say which features the
**free tier** and each plan include, and build the screen from **blocks**. All three are optional. Without an offer
screen, enyo shows only the plan cards.

```typescript
import {
    defineSubscriptionFeature,
    defineSubscriptionOfferScreen,
    EnyoSubscriptionOfferHintKindEnum,
    EnyoSubscriptionOfferIconEnum,
    EnyoSubscriptionPlanHighlightEnum
} from '@enyo-energy/energy-app-sdk';

defineEnergyAppPackage({
    // ...
    subscriptionMode: EnyoSubscriptionModeEnum.Optional,
    subscriptionFeatures: [
        defineSubscriptionFeature({
            featureKey: 'pv-charging',
            icon: EnyoSubscriptionOfferIconEnum.Sun,
            storeEntry: [
                { language: 'en', title: 'PV surplus charging' },
                { language: 'de', title: 'PV-Überschussladen' }
            ]
        }),
        defineSubscriptionFeature({
            featureKey: 'price-optimisation',
            icon: EnyoSubscriptionOfferIconEnum.PiggyBank,
            storeEntry: [
                { language: 'en', title: 'Dynamic price optimisation', description: 'Charges when electricity is cheapest.' },
                { language: 'de', title: 'Optimierung nach dynamischen Preisen', description: 'Lädt, wenn Strom am günstigsten ist.' }
            ]
        }),
        defineSubscriptionFeature({
            featureKey: 'vehicles',
            icon: EnyoSubscriptionOfferIconEnum.Car,
            storeEntry: [{ language: 'en', title: 'Connected vehicles' }, { language: 'de', title: 'Verbundene Fahrzeuge' }]
        })
    ],
    subscriptionFreeTier: {
        storeEntry: [{ language: 'en', title: 'Basic' }, { language: 'de', title: 'Basis' }],
        includedFeatures: ['pv-charging']
    },
    subscriptionPlans: [
        defineSubscriptionPlan({
            planKey: 'premium',
            highlight: EnyoSubscriptionPlanHighlightEnum.Recommended,
            includedFeatures: [
                'pv-charging',
                'price-optimisation',
                { featureKey: 'vehicles', value: [{ language: 'en', value: 'up to 5' }, { language: 'de', value: 'bis zu 5' }] }
            ],
            // paymentInterval, prices, storeEntry ...
        })
    ],
    subscriptionOfferScreen: defineSubscriptionOfferScreen({
        blocks: [
            { type: 'hero', icon: 'piggy-bank', storeEntry: [
                { language: 'en', title: 'Charge for less', text: 'Smart charging with dynamic prices.' },
                { language: 'de', title: 'Günstiger laden', text: 'Intelligentes Laden mit dynamischen Preisen.' }
            ] },
            { type: 'comparison' },                     // Basic vs. Premium, one row per feature
            { type: 'hint', kind: EnyoSubscriptionOfferHintKindEnum.PricingReason, icon: 'handshake', storeEntry: [
                { language: 'en', title: 'Why does this cost money?', text: 'The car vendors charge us for every connected vehicle.' },
                { language: 'de', title: 'Warum kostet das Geld?', text: 'Die Fahrzeughersteller berechnen uns jedes verbundene Fahrzeug.' }
            ] },
            { type: 'plans' }
        ]
    })
});
```

| Block | Shows | Notes |
|---|---|---|
| `hero` | A large headline with optional text and icon | `title` is required. |
| `features` | Features with icon and description | `featureKeys` picks and orders them; omit it to list all. |
| `comparison` | A table: one row per feature, one column per tier | The free column is shown when a free tier is declared (`includeFreeTier` overrides this). `planKeys` and `featureKeys` pick the columns and rows. A cell shows a check mark, the feature's `value`, or nothing. Needs at least two columns. |
| `hint` | A highlighted note | `kind`: `pricing-reason` (why it costs money), `requirement`, `info`, `legal`. `text` is required. |
| `plans` | The plan cards and checkout | At most one. Without it, the plans follow the last block. |

- **Icons** come from a fixed set, `EnyoSubscriptionOfferIconEnum` (`piggy-bank`, `sun`, `car`, `wallbox`, `heat-pump`,
  `handshake`, …), so every app's offer screen looks the same.
- **A plan's `includedFeatures` should list everything the customer gets with it**, including the free tier's
  features. The comparison table takes each column straight from the tier's list.
- **`subscriptionFreeTier` is only allowed with `subscriptionMode: 'optional'`**.
- Every text needs `de` and `en`. `validatePackageSubscriptionPlans()` checks all of this as well (it calls
  `validatePackageSubscriptionOffer()`). It also warns about features that no tier includes and comparison rows
  that stay empty.

### Per-unit plans

For a `per-unit` plan the price is charged once per unit — 3 units on a yearly plan for 10 € cost 30 € per year
(net). Each unit has a `type` and a `referenceId` it is paid under:

| `type` | `referenceId` | Name shown to the customer |
|---|---|---|
| `appliance` | the enyo appliance id (`EnyoAppliance.id`) | taken from the appliance |
| `vehicle` | the enyo vehicle id (`EnyoVehicle.id` = `EnyoLinkedVehicle.vehicleId`), **never** the vendor's `externalId` | taken from the vehicle |
| `custom` | an id chosen by the app | `name`, translated; `de` and `en` are required |

Where a unit comes from depends on its type:

| Unit | How the app declares it | Who keeps the list |
|---|---|---|
| Appliance | `billing: { billed: true, planKey }` on the appliance it saves | The host — added on save, removed when the appliance is removed or the mark is cleared |
| Vehicle | `billing: { billed: true, planKey }` in the pair result | The host — added on pairing, removed on unpairing |
| Custom | `setUnits(planKey, units)` — on boot and whenever one is added or removed | The app |

Marking appliances and vehicles where they are created keeps the billed units in step with what is actually
connected, gives every unit the right enyo id, and lets the host bill a removal by its reason (see below). An app
that also creates appliances it doesn't bill, such as a meter next to the heat pump, simply leaves `billing` off
them. `onUnpairVehicle` and `listenForApplianceRemoved` then only need to stop serving the unit. `billing.planKey`
must name a `per-unit` plan of the package; check it with `validateSubscriptionBilling(billing, plans)`.

```typescript
// A heat pump billed per unit; the meter the app also creates is not billed.
await energyApp.useAppliances().save({
    ...heatpump,
    billing: { billed: true, planKey: 'heatpump-optimisation' }
});
await energyApp.useAppliances().save(meter);

// A car billed per unit, marked in the pair result.
vehicles.onPairVehicle(async (vehicle, selection) => ({
    paired: true,
    externalId: car.id,
    billing: { billed: true, planKey: 'smartcar-vehicle' }
}));
```

For anything else, report custom units yourself. `setUnits()` only takes custom units:

```typescript
import { EnyoSubscriptionUnitTypeEnum, isUnitActive } from '@enyo-energy/energy-app-sdk';

const subscriptions = energyApp.useSubscriptions();

await subscriptions.setUnits('room-climate', [{
    type: EnyoSubscriptionUnitTypeEnum.Custom,
    referenceId: 'living-room',
    name: [{ language: 'en', value: 'Living room' }, { language: 'de', value: 'Wohnzimmer' }]
}]);

// Whatever the type: only the units the customer paid for are active.
const all = await subscriptions.getSubscriptions();
setClimateControl('living-room', isUnitActive(all, 'room-climate', { type: 'custom', referenceId: 'living-room' }));
setOptimisation(heatpump, isUnitActive(all, 'heatpump-optimisation', { type: 'appliance', referenceId: heatpump.id }));
```

`getUnits(planKey)` returns all units of a plan — the billed appliances and vehicles plus the custom units.

- **Reporting a unit does not pay for it.** Paid units are listed in `subscription.units`; when the customer pays
  for more units, or a unit is removed, the change listeners are called.
- **Keep `referenceId` stable.** `type` plus `referenceId` identify the unit; a new reference is a new, unpaid unit.
- `validateSubscriptionUnits(units)` applies the host's rules up front: known type, non-empty reference, no unit
  twice, `de` and `en` names on custom units.

#### What a removal means for billing

The host decides, never the app's unit list:

| Unit leaves because… | Billing |
|---|---|
| The customer confirmed „Trennen" / „Entfernen" in the enyo app (vehicle unpaired by the user, appliance removed by the user) | The quantity drops at the next renewal; removing the last unit cancels the subscription at the end of the period. Nothing is refunded. |
| The vehicle was deleted in the enyo app | Same as above. |
| The app unlinked the car because it is gone from the vendor account — `unpairVehicle(id, EnyoVehiclePackageUnpairReasonEnum.VehicleNotFound)` | Same as above. |
| Vendor sign-out | **Unchanged.** Usually followed by signing in again; a paid unit stays paid. |
| The app unlinked the car because the vendor revoked access — `unpairVehicle(id, EnyoVehiclePackageUnpairReasonEnum.AccessRevoked)` | Unchanged — access is usually granted again. |
| Unknown reason, `unpairVehicle()` without a reason, or the app's own report shrinks | Unchanged. |

A shorter unit list alone — an expired token, an app bug — never cancels anything a customer paid for. Every
change takes effect at the next renewal or at the end of the paid period; there are no pro-rata refunds.

**A price change needs a new release** and only applies to new purchases — running subscriptions keep the price
they were bought at.

Validate the plans before releasing:

```typescript
const { ok, errors } = validatePackageSubscriptionPlans(packageDef);
// or: assertValidPackageSubscriptionPlans(packageDef) — throws PackageSubscriptionPlansValidationError
```

It checks that `subscriptionMode` is declared, that plan keys are unique slugs, that the payment interval and
pricing model are known, that every plan has at least one positive price per currency with at most two decimals,
that `trialDays` is a positive whole number and not set on a `one-time` plan, that `de` and `en` store entries
exist, and that the package requests the `Subscriptions` permission. A `subscriptionMode` without plans is a warning.

## Printable Manual Setup Guide

A package can declare **one optional** onboarding guide (v2) as static data in its package
definition. The enyo CLI reads it during `enyo release`, and enyo renders it as a printable
PDF installation manual. It is separate from the interactive guides an app returns from
`useOnboardingV2().registerOnboardingGuidesHandler()`: it never takes part in an onboarding
run, so it needs no `name` and doesn't conflict with those guides in any way.

Paper cannot scan the network or ask the app anything, so the guide must describe a
**manual setup**:

- `startVariant: EnyoOnboardingV2StartVariant.ManualSetup` and `requiresNetworkScan: false`
- no `network-scan` / `device-test` actions, no `device-select` / `eebus-device-select` /
  `zigbee-pairing` / `appliance-select` blocks, no `dynamic` blocks, no `start-variant` targets
- no `applianceId`, `vendorId` or `modelIds`
- plain JSON only, and every image block `file` declared in `files`

```typescript
import {
    defineEnergyAppPackage,
    definePublicFile,
    validatePackageOnboardingGuide
} from '@enyo-energy/energy-app-sdk';
import {manualSetupGuide} from './src/onboarding/manual-setup.guide.js';

const packageDef = defineEnergyAppPackage({
    // ...
    files: [definePublicFile({name: 'modbus-menu', path: './assets/modbus-menu.png'})],
    onboardingGuide: manualSetupGuide
});

const {ok, errors, warnings} = validatePackageOnboardingGuide(packageDef);
```

The complete authoring guide, with the reason behind each rule and a full example, is the
JSDoc of `EnergyAppPackageDefinition.onboardingGuide`.

## Installer Mail

A package can declare the mail a customer sends to their installer from the enyo customer
portal, telling the installer what to do. The enyo CLI reads it during `enyo release`. In the
portal the customer enters the installer's address and details only they know, such as the
device's serial number; enyo fills in the placeholders, renders the Markdown body as an HTML
mail and sends it — with the PDF of the [Printable Manual Setup Guide](#printable-manual-setup-guide)
attached when the package declares one (`attachOnboardingGuide: false` turns that off).

- `subject` is plain text on one line, `body` is Markdown (raw HTML is not rendered); both
  need `de` and `en`.
- Placeholders are written as `{{name}}`; `installerMailPlaceholder()` writes them for you.
  The list is closed (`EnyoInstallerMailPlaceholder`): `customerName`, `customerNumber`,
  `customerEmail`, `customerPhone`, `installationStreet`, `installationZip`,
  `installationCity`, `serialNumber` (entered by the customer), `vendorName`, `modelName`,
  `energyAppName`, `onboardingGuideUrl`.
- Any value can be missing when the mail is sent and is then left empty — put placeholders in
  lists of details rather than in the middle of a sentence.
- `attachments` names further files declared in `files`.

```typescript
import {
    defineEnergyAppPackage,
    defineInstallerMail,
    EnyoInstallerMailPlaceholder as P,
    installerMailPlaceholder as p,
    renderInstallerMail,
    validatePackageInstallerMail
} from '@enyo-energy/energy-app-sdk';

const packageDef = defineEnergyAppPackage({
    // ...
    onboardingGuide: manualSetupGuide,
    onboardingFlowInstallerMail: defineInstallerMail({
        subject: [
            {language: 'de', value: `Einrichtung ${p(P.EnergyAppName)} bei ${p(P.CustomerName)}`},
            {language: 'en', value: `${p(P.EnergyAppName)} setup for ${p(P.CustomerName)}`}
        ],
        body: [
            {language: 'de', value: [
                'Bitte aktiviere Modbus TCP am Wechselrichter, damit enyo ihn steuern kann.',
                '',
                `- **Kunde:** ${p(P.CustomerName)} (${p(P.CustomerNumber)})`,
                `- **Adresse:** ${p(P.InstallationStreet)}, ${p(P.InstallationZip)} ${p(P.InstallationCity)}`,
                `- **Gerät:** ${p(P.VendorName)} ${p(P.ModelName)}, Seriennummer ${p(P.SerialNumber)}`,
                '',
                `Die Schritt-für-Schritt-Anleitung findest du [hier](${p(P.OnboardingGuideUrl)}).`
            ].join('\n')},
            {language: 'en', value: '...'}
        ]
    })
});

const {ok, errors, warnings} = validatePackageInstallerMail(packageDef);

// Preview what the installer receives:
const preview = renderInstallerMail(packageDef.onboardingFlowInstallerMail!, 'de', {
    [P.CustomerName]: 'Erika Mustermann',
    [P.SerialNumber]: 'SN-123'
});
```

Unknown placeholders, unpaired `{{` / `}}`, a missing language, a multi-line subject,
`{{onboardingGuideUrl}}` or `attachOnboardingGuide: true` without an `onboardingGuide`, and
attachments not declared in `files` are errors; raw HTML in the body and different
placeholders per language are warnings.

## Compatibility Declaration

`compatibility` is the list of vendors and models enyo shows customers in the enyo Store,
the onboarding flows and the customer portal. Each model may carry `modelYears`
(`{from?, to?}`, both inclusive) — use it whenever a model name spans several generations,
for vehicles as well as for inverters, wallboxes or heat pumps.

```typescript
import {isYearInCompatibilityRange, validatePackageCompatibility} from '@enyo-energy/energy-app-sdk';

compatibility: [{
    vendorName: 'SolarEdge',
    models: [
        {modelName: 'SE10K', modelYears: {from: 2016, to: 2020}, features: []},
        {modelName: 'SE10K-RW0TEBNN4', modelYears: {from: 2021}, features: []}
    ]
}]

const {ok, errors, warnings} = validatePackageCompatibility(packageDef);
isYearInCompatibilityRange({from: 2021}, 2023); // true
```

Duplicate vendors, the same model name for overlapping years, `from` after `to` and years
outside 1990 to two years ahead are errors. An empty range, and a vehicle model without
`modelYears`, are warnings.

### What works, what needs setup, what is restricted

enyo turns a model's declaration into what it tells the customer, so say precisely what
works. Three lists per model:

| Field | Answers | Enum |
|---|---|---|
| `features` | What enyo can do with the device | `EnergyAppModelFeatureEnum` |
| `requirements` | What must be in place first | `EnergyAppModelRequirementEnum` |
| `limitations` | What works, but not fully | `EnergyAppModelLimitationEnum` |
| `unsupportedFeatures` | What has been checked and does not work | `EnergyAppModelFeatureEnum` |

Declare a feature together with its limitation rather than leaving it out: a missing feature
reads as "does not work". A minimum firmware goes into `minimumFirmwareVersion`.

```typescript
import {
    EnergyAppModelFeatureEnum as F,
    EnergyAppModelLimitationEnum as L,
    EnergyAppModelRequirementEnum as R
} from '@enyo-energy/energy-app-sdk';

models: [
    // Only grid-charges at full power: no setpoint, no hold, no discharge control
    {modelName: 'SENEC.Home V3', category: EnergyAppPackageCategory.BatteryStorage,
     features: [F.BatteryGridChargeFullPowerOnly, F.GridPowerReadout]},
    // Steerable wallbox that needs Modbus switched on and switches phases between sessions only
    {modelName: 'AC22E', category: EnergyAppPackageCategory.Wallbox,
     features: [F.ChargingStartStop, F.ChargingPowerLimitation, F.ChargingSchedule, F.ChargingPhaseSwitching],
     requirements: [R.InstallerEnablement],
     limitations: [L.PhaseSwitchingBetweenSessionsOnly]}
]
```

Features that decide whether the energy manager steers a device at all:

- **Wallbox:** `ChargingSchedule` — without it the wallbox is not planned, whatever else it supports.
- **Battery:** `BatteryChargingFromGrid` plus `BatteryHold` or the limitations for price
  steering; `BatteryGridChargeFullPowerOnly` (instead of those) for a battery that can only be
  filled at full power, plus `BatteryGridChargeFullPowerStoppable` if that charge can be ended early.
  When only one direction can be held, add `BatteryChargeCannotBeBlocked` or
  `BatteryDischargeCannotBeBlocked` to `limitations`; when a charge power is executed as a forced
  setpoint (drawing the rest from the grid) rather than a cap, add `BatteryChargeSetpointForced`.
- **Heating rod:** `HeatingRodPowerModulation` to heat with PV surplus.
- **Air conditioning:** `ClimateHeating` and / or `ClimateCooling` — the energy manager plans each
  direction only for units that declare it — plus `ClimateModeControl` to start and stop and
  `ClimateTemperatureSetpoint` or `ClimatePowerControl` to boost.
- **Any device:** `GridOperatorConsumptionLimitation` / `GridOperatorProductionLimitation` —
  grid operator limits (§14a EnWG) only reach devices that declare them.

`ENERGY_APP_MODEL_FEATURE_CATEGORIES` maps every feature to the package categories it belongs
to, and `getModelFeaturesForCategory()` lists a category's features. Use them instead of a copy
of the grouping. `validatePackageCompatibility()` additionally reports:

- **errors:** unknown values in the three lists, `BatteryGridChargeFullPowerOnly` together
  with a setpoint, hold or discharge feature, and `BatteryGridChargeFullPowerStoppable` without it;
- **warnings:** a value listed twice, a feature that does not fit the model's category (or the
  package's, when the model has none), features on a model declared not compatible, and a
  limitation that restricts none of the declared features.

### §14a control

`gridOperatorControlInterfaces` says how the grid operator can dim a model under §14a EnWG —
a property of the device, whoever does the dimming. Sales and installers read it to know
whether a model can take part in §14a and what has to be wired.

| Value (`EnergyAppModelGridOperatorControlInterfaceEnum`) | Dimmed through |
|---|---|
| `eebus` | EEBUS (LPC / LPP) |
| `modbus` | Modbus TCP / RTU registers |
| `other-digital` | Another digital interface: vendor API, MQTT, HTTP, a proprietary bus such as eBUS |
| `switching-contact` | A potential-free input (utility lock, SG Ready, wallbox enable) driven by a relay |

List every interface the model has. An empty list means "cannot be dimmed under §14a"; omit
the field while that is unknown. `getGridOperatorControlSummary(model)` condenses the list into
one value to display (`EnergyAppGridOperatorControlSummaryEnum`): `digital`, `switching-contact`,
`digital-and-switching-contact`, `none` or `unknown`; `findCompatibleAppOptions()` returns it as
`gridOperatorControl` next to `gridOperatorControlInterfaces`.

```typescript
{modelName: 'aroTHERM plus', category: EnergyAppPackageCategory.HeatPump,
 features: [F.GridOperatorConsumptionLimitation],
 gridOperatorControlInterfaces: [I.Eebus, I.SwitchingContact]}
```

`GridOperatorConsumptionLimitation` / `GridOperatorProductionLimitation` stay the statement
that *this app* passes the limit on. `validatePackageCompatibility()` rejects unknown values and
an empty list next to one of those features, and warns about a duplicate value, one of those
features without `gridOperatorControlInterfaces`, and interfaces on a category that is not dimmed
(e.g. a meter).

### Sales information

Sales needs to say "does not work" as clearly as "works", and how sure that answer is. Per model:

- `unsupportedFeatures` — features checked and found not to work (e.g. `BatteryChargingFromGrid`
  for a battery that cannot be charged from the grid). A feature missing from `features` only means
  "not declared"; `getModelFeatureSupport(model, feature)` returns `supported`, `requires-accessory`
  (listed in `featuresRequiringAccessory`), `unsupported` or `unknown` (`EnergyAppModelFeatureSupportEnum`).
- `verification` (`EnergyAppModelVerificationEnum`) — `datasheet`, `lab` or `field`.
- `customerNote` — a public, translated note (`[{language: 'de', value}, {language: 'en', value}]`)
  for what no enum expresses. `internalComment` stays internal.

```typescript
{modelName: 'Home V3', category: EnergyAppPackageCategory.BatteryStorage,
 features: [F.BatteryGridChargeFullPowerOnly],
 unsupportedFeatures: [F.BatteryChargingFromGrid, F.BatteryHold],
 verification: EnergyAppModelVerificationEnum.Field,
 customerNote: [
     {language: 'de', value: 'Lädt aus dem Netz nur mit voller Leistung.'},
     {language: 'en', value: 'Charges from the grid at full power only.'},
 ]}
```

`getModelOptimizationLevel(model, {packageCategories, vendorStatus})` grades a model as `full`,
`partial`, `monitoring-only`, `not-compatible`, `not-applicable` (meters, tariffs) or `unknown`
(`EnergyAppModelOptimizationLevelEnum`). The level is derived, never declared: `full` when the
model has every control its category needs (`ENERGY_APP_MODEL_OPTIMIZATION_RULES`, e.g.
`ChargingSchedule` for a wallbox, grid charging plus hold or discharge limitation for a battery) and
none of them is restricted by a limitation or listed in `featuresRequiringAccessory`; `partial` with
any steering feature.

Display texts in German and English (`name` and a one-sentence `description`) for every value live
in the SDK, each map exhaustive over its enum: `ENERGY_APP_MODEL_FEATURE_LABELS`,
`ENERGY_APP_MODEL_REQUIREMENT_LABELS`, `ENERGY_APP_MODEL_LIMITATION_LABELS`,
`ENERGY_APP_CONNECTION_TYPE_LABELS`, `ENERGY_APP_GRID_OPERATOR_CONTROL_INTERFACE_LABELS`,
`ENERGY_APP_GRID_OPERATOR_CONTROL_SUMMARY_LABELS`, `ENERGY_APP_MODEL_VERIFICATION_LABELS`,
`ENERGY_APP_MODEL_FEATURE_SUPPORT_LABELS`, `ENERGY_APP_MODEL_OPTIMIZATION_LEVEL_LABELS`,
`ENERGY_APP_MODEL_TEMPERATURE_LABELS` and `ENERGY_APP_MODEL_SYSTEM_TYPE_LABELS`.
Use them instead of keeping your own texts.

`findCompatibleAppOptions()` returns `unsupportedFeatures`, `verification`, `customerNote` and
`optimizationLevel` with each option. `validatePackageCompatibility()` rejects unknown values, a
feature listed in both `features` and `unsupportedFeatures`, and a malformed `customerNote`
(unknown language, empty text, a language twice); it warns about an unsupported feature outside the
model's category and a note without German or English.

### Comparison data

enyo's public vendor comparisons ("how well can your heat pump / PV system / wallbox be controlled?")
are built from these declarations only, so every field left out shows as "unclear". All fields are
optional and mean "unknown" when absent.

| Field | Shown as | Notes |
|---|---|---|
| `readableTemperatures` | "Temperaturen": flow, return, room, … | `EnergyAppModelTemperatureEnum`; `[]` = none |
| `readingIntervalSeconds` | "Datenaktualität": every 10 s / every 5 min | Typical interval; also on a connection option, which overrides the model's |
| `featureNotes` | A qualifier under a feature: "bis 60 °C", "mit WPM-Regler" | Per declared feature, translated, a few words |
| `requirementNotes` | Which gateway, what the subscription costs | Per requirement, translated; also on a connection option, overriding the model's per requirement |
| `systemType` | PV filter: hybrid, all-in-one, without storage, retrofit | `EnergyAppModelSystemTypeEnum`, inverters and batteries only |

Readout features for the comparisons: `HeatpumpHeatEnergyReadout` (heat output, for COP),
`HeatpumpFaultReadout`, `HeatpumpHeatingCurveReadout`, `BatteryStateReadout` and
`PvProductionReadout`; `HeatpumpTimeProgramControl` reads and writes the device's time programs.
Declare a readout the app cannot provide in `unsupportedFeatures`. When a feature only works with an
extra accessory or controller of the vendor, list it in `featuresRequiringAccessory` and name the accessory in that feature's `featureNotes`.
It then counts as "teilweise": `getModelFeatureSupport()` returns `requires-accessory`, and
`getModelOptimizationLevel()` grades the model `partial` when such a feature is needed for `full`. The model-wide
`FeatureRequiresAccessory` limitation is deprecated: it cannot say which feature it means.

```typescript
{modelName: 'WPL 25 A', category: EnergyAppPackageCategory.HeatPump,
 features: [F.HeatpumpDhwBoost, F.HeatpumpHeatEnergyReadout, F.HeatpumpFaultReadout],
 requirements: [R.Gateway],
 featuresRequiringAccessory: [F.HeatpumpHeatEnergyReadout],
 readableTemperatures: [T.Outdoor, T.Flow, T.Return, T.DomesticHotWater],
 readingIntervalSeconds: 10,
 featureNotes: {
     [F.HeatpumpDhwBoost]: [{language: 'de', value: 'bis 60 °C'}, {language: 'en', value: 'up to 60 °C'}],
     [F.HeatpumpHeatEnergyReadout]: [{language: 'de', value: 'mit WPM-Regler'}, {language: 'en', value: 'with WPM controller'}],
 },
 requirementNotes: {
     [R.Gateway]: [{language: 'de', value: 'ISG web'}, {language: 'en', value: 'ISG web'}],
 }}
```

`findCompatibleAppOptions()` returns them per option (and `featuresRequiringAccessory`, limited to the
option's working features), with the connection option's `readingIntervalSeconds` and `requirementNotes`
applied. `validatePackageCompatibility()` rejects unknown
values, a non-positive interval, unknown note keys and malformed note texts; it warns about a note for a
feature or requirement the model does not declare, a note longer than
`COMPATIBILITY_SHORT_NOTE_MAX_LENGTH` (60) characters, `DelayedReadings` (on the model or an option)
without a reading interval, the deprecated `FeatureRequiresAccessory` limitation, an accessory feature
without a `featureNotes` entry (an accessory feature missing from `features` or also in
`unsupportedFeatures` is an error), a `systemType` outside
inverters and batteries, and `pv-inverter` together with battery features.

### Connection types

Several apps can support the same device: a heat pump through the vendor cloud, through Modbus TCP
and through a dry-contact relay on its SG Ready inputs. `connectionTypes` lists how an app connects,
one option per way, so the user can choose between them.

| Value (`type`) | Connects through |
|---|---|
| `cloud` | The vendor's cloud API (pair it with the `VendorCloudAccount` requirement) |
| `modbus-tcp` / `modbus-rtu` | Modbus over the network / an RS485 cable to the box |
| `http` / `mqtt` / `eebus` | A local HTTP API / MQTT / EEBus |
| `ocpp` | The charger connects to the box as its central system |
| `dry-contact` | A potential-free relay wired to the device's inputs (e.g. SG Ready) |

Each entry is an `EnergyAppPackageConnectionOption`:

| Field | Meaning |
|---|---|
| `type` | The connection type; each at most once per list |
| `recommended` | `true` marks the connection enyo recommends; at most one per list |
| `requirements` | What this connection needs on top of the model's requirements, e.g. `VendorCloudAccount` |
| `limitations` | What this connection restricts on top of the model's limitations, e.g. `DelayedReadings` |
| `unsupportedFeatures` | Model features that do not work over this connection |
| `readingIntervalSeconds` | How often fresh values arrive over this connection; overrides the model's |
| `requirementNotes` | Short note per requirement, e.g. the subscription cost; overrides the model's per requirement |

The model's `features`, `requirements` and `limitations` describe the device and hold for every
option; an option only adds what its connection changes.

```typescript
// One app, two ways to connect — Modbus TCP recommended
connectionTypes: [
    {type: EnergyAppPackageConnectionTypeEnum.ModbusTcp, recommended: true},
    {
        type: EnergyAppPackageConnectionTypeEnum.Cloud,
        requirements: [R.VendorCloudAccount],
        limitations: [L.DelayedReadings],
        unsupportedFeatures: [F.HeatpumpDhwBoost],
    },
],
compatibility: [{vendorName: 'Daikin', models: [
    {modelName: 'Altherma 3 H', features: [F.HeatpumpDhwBoost, F.HeatpumpTemperatureSetpoint]},
    // No Modbus on this series: the app uses its local HTTP API
    {modelName: 'Altherma 4 H', features: [F.HeatpumpDhwBoost],
     connectionTypes: [{type: EnergyAppPackageConnectionTypeEnum.Http}]},
]}],
```

Declare the list on the package. A vendor or model that connects differently declares its own list,
which replaces the inherited one as a whole, `recommended` included;
`getEffectiveConnectionTypes(definition, vendor, model)` resolves which list applies.

**Choosing a connection.** `findCompatibleAppOptions(definitions, {vendorName, modelName?, year?})` is
how the enyo Store and onboarding build the choice: one option per package and connection option,
with `recommended`, the `scope` (`local` / `cloud`, from `ENERGY_APP_CONNECTION_TYPE_SCOPES`), and the
model's features, requirements and limitations with the connection option merged in. The options are
ordered:

1. compatible before not compatible;
2. recommended first, across all packages;
3. by `defaultEnergyApp` when only the vendor is known;
4. by number of working features;
5. local before cloud.

The user's choice reaches the app as `connectionType` on every onboarding request; a guide can be
limited to one connection type with its own `connectionType`, and the app records the choice on its
appliances as `metadata.packageConnectionType`.

**Recommendation across apps.** Each package marks its own recommendation. When two apps for the
same device each recommend a connection — a Modbus app and a cloud app, say — the recommendation no
longer helps the user. `findConnectionRecommendationConflicts(definitions)` lists such devices; run
it over all packages, e.g. before a release.

`validatePackageCompatibility()` rejects an empty list, an entry that is not an object, an unknown
`type`, more than one `recommended` option in a list, and unknown requirements, limitations or
features on an option. It warns when:

- no connection type is declared anywhere;
- a type is listed twice, or an override repeats the inherited list;
- a `cloud` option has no `VendorCloudAccount` (on the option or the model), or the model requires it
  without a `cloud` option;
- a `deviceDetection` method (Modbus, HTTP, OCPP, EEBus, MQTT) has no matching connection type;
- the `DryContact` category is used without the `dry-contact` connection type.

## Firmware Update Registry

Ship firmware images with your package and hand them to devices at runtime. You declare the files by local path in the package definition, the enyo CLI uploads them during `enyo release`, and the app reaches them through `energyApp.useFirmwareRegistry()`. The release tarball never carries the bytes.

Requires the `FirmwareRegistry` permission.

**Firmware versions are opaque strings.** A version is whatever the vendor calls it — `2.4.1`, `2024-11-rc3`, `A7F2` — and is never parsed, ordered, or compared beyond exact equality. Nothing can be derived from the string itself, so the update order is declared rather than computed. `firmwareMode` picks which form that takes.

### Firmware modes

| `firmwareMode` | Order comes from | Use when |
|---|---|---|
| `'latest'` *(default)* | **Declaration order** — the last entry declared for the device's model is always the one offered | Devices accept any image directly |
| `'dependent'` | The explicit **`installForFirmwareVersion`** edges on each entry | Devices must be stepped through intermediate versions |

### Declaring firmware

`firmwareMode: 'latest'` — a plain list, last one wins:

```typescript
import { defineEnergyAppPackage, defineFirmwareFile, EnergyAppPackageFirmwareModeEnum, EnergyAppPermissionTypeEnum } from '@enyo-energy/energy-app-sdk';

export default defineEnergyAppPackage({
    version: '1',
    packageName: 'acme-wallbox',
    // ...
    permissions: [EnergyAppPermissionTypeEnum.FirmwareRegistry],
    firmwareMode: EnergyAppPackageFirmwareModeEnum.Latest,
    firmware: [
        defineFirmwareFile({
            fileId: 'ac22-2024-11',
            path: './firmware/ac22-2024-11.bin',
            firmwareVersion: '2024-11-rc3',
            modelNames: ['AC-22-Pro']
        }),
        defineFirmwareFile({
            fileId: 'ac22-current',
            path: './firmware/ac22-current.bin',
            firmwareVersion: 'A7F2',
            modelNames: ['AC-22-Pro']
        })
        // ↑ last declared for AC-22-Pro — every AC-22-Pro is offered this one
    ]
});
```

`firmwareMode: 'dependent'` — each entry declares the versions it installs *for*:

```typescript
firmwareMode: EnergyAppPackageFirmwareModeEnum.Dependent,
firmware: [
    defineFirmwareFile({
        fileId: 'ac22-baseline',
        path: './firmware/ac22-2024-11-rc3.bin',
        firmwareVersion: '2024-11-rc3',
        modelNames: ['AC-22-Pro'],
        // offered to devices whose reported version matches no declared entry
        fallbackForUnknownVersion: true
    }),
    defineFirmwareFile({
        fileId: 'ac22-hotfix-a',
        path: './firmware/ac22-hotfix-a.bin',
        firmwareVersion: 'A7F2',
        installForFirmwareVersion: ['2024-11-rc3'],
        modelNames: ['AC-22-Pro']
    }),
    defineFirmwareFile({
        fileId: 'ac22-stable',
        path: './firmware/ac22-stable.bin',
        firmwareVersion: '1.0',
        // collapses two old versions into one image
        installForFirmwareVersion: ['A7F2', 'legacy-b'],
        modelNames: ['AC-22-Pro'],
        releaseNotes: [
            { language: 'en', value: 'Fixes phase rotation detection.' },
            { language: 'de', value: 'Behebt die Erkennung der Phasenlage.' }
        ]
    })
]
```

`installForFirmwareVersion` is the whole graph. Three entries each naming their predecessor form a chain; two entries naming the same predecessor for *different* models form a branch; one entry naming several predecessors merges old versions into a single image. Omitting it makes an entry a root that is never offered as an update to a known version. Under `'latest'` the field is ignored (and the validator warns if you set it).

`modelNames` scopes resolution in both modes — an entry without it applies to every model the package supports.

### Resolving the next version

```typescript
const registry = energyApp.useFirmwareRegistry();

const next = await registry.getNextFirmware(device.reportedVersion, { modelName: 'AC-22-Pro' });
if (!next) {
    // Already up to date — the normal outcome, not an error.
    return;
}
console.log(`Update available: ${next.firmwareVersion} (${next.sizeBytes} bytes)`);
```

Under `'dependent'`, `getNextFirmware()` returns **one hop**, not the destination. After the device installs the image and reports its new version, call again to continue the chain — each step is verified on the device before the next is offered. When you need the whole chain up front:

```typescript
const path = await registry.getFirmwareUpdatePath(device.reportedVersion, { modelName: 'AC-22-Pro' });
const totalMb = path.reduce((sum, file) => sum + file.sizeBytes, 0) / 1_000_000;
console.log(`${path.length} updates pending, ${totalMb.toFixed(1)} MB total`);
```

Under `'latest'` there is no chain to walk: `getNextFirmware()` hands back the last declared entry for the model until the device runs it, and `getFirmwareUpdatePath()` never returns more than one entry.

### Downloading a file

Firmware images are large, so the bytes never cross the app/host boundary. Request a signed, time-limited URL instead — one that many wallboxes and inverters can fetch themselves:

```typescript
const download = await registry.requestDownloadUrl(next.fileId, { ttlSeconds: 900 });

// Either hand the URL to the device...
await device.installFirmwareFromUrl(download.url, download.sha256);

// ...or stream it into the app.
const response = await fetch(download.url);
```

Two rules:

- **Request the URL at the moment of use.** It expires at `download.expiresAt` (epoch ms) and the storage backend then rejects it. Never cache or persist it.
- **Always verify `sha256`** against the downloaded bytes before flashing.

### Validating the graph

An ambiguous or cyclic `'dependent'` graph has no correct resolution at runtime, so validate before releasing:

```typescript
import { validateFirmwareRegistry, assertValidFirmwareRegistry } from '@enyo-energy/energy-app-sdk';

const result = validateFirmwareRegistry(packageDefinition);
if (!result.ok) console.error(result.errors);
console.warn(result.warnings);

assertValidFirmwareRegistry(packageDefinition); // or throw on the first failure
```

Blocking errors in both modes: duplicate `fileId`s, two entries installing the same version for overlapping models, and declaring firmware without the `FirmwareRegistry` permission. Under `'dependent'` additionally: two entries installing for the same current version on overlapping models, cycles, an entry listing its own version in `installForFirmwareVersion`, and multiple fallbacks per model.

Warnings: under `'latest'`, entries that declare `installForFirmwareVersion` or `fallbackForUnknownVersion` — both are ignored there, so declaring them usually means `'dependent'` was intended. Under `'dependent'`: a source version matching no declared entry — which is exactly how you attach a chain to firmware that shipped before this registry existed — and entries that are neither reachable nor a fallback. In both modes: models or vendors missing from `compatibility`.

For local unit tests, `resolveNextFirmware()` and `resolveFirmwareUpdatePath()` run the same resolution the host performs, against a plain array of entries:

```typescript
resolveNextFirmware(definition.firmware ?? [], currentVersion, {
    modelName: 'AC-22-Pro',
    firmwareMode: definition.firmwareMode
});
```

## Retry Framework

`RetryManager` centralises retry / backoff / circuit-breaker logic so polling loops don't have to reinvent it. Register one entry per logical operation, give it a `RetryPolicy`, and run attempts through `execute(id, fn)` — the manager handles attempt counting, exponential backoff, transition into `Open` after repeated failures, and recovery on the next success.

```typescript
import { RetryManager, exponentialBackoff } from '@enyo-energy/energy-app-sdk';

const retries = new RetryManager();

retries.register('modbus-inverter-1', {
    backoff: exponentialBackoff({ initialMs: 1_000, maxMs: 60_000, factor: 2 }),
    maxAttempts: Infinity,           // keep retrying forever
    openAfterConsecutiveFailures: 5, // trip the breaker after 5 fails
});

const value = await retries.execute('modbus-inverter-1', () =>
    modbusClient.readHoldingRegisters(40000, 4)
);

// React to circuit-breaker transitions (Idle → Retrying → Open → Closed).
const unsubscribe = retries.onStateChange((snapshot) => {
    console.log(`[${snapshot.id}] ${snapshot.state} (attempt ${snapshot.attempts})`);
});

retries.statuses();         // current snapshots of every registered op
retries.reset('modbus-inverter-1');
retries.unregister('modbus-inverter-1');
```

Backoff helpers (`exponentialBackoff`, `fixedBackoff`, `linearBackoff` — see `src/implementations/retry/backoff.ts`) and the dedicated error types (`RetryAbortedError`, `RetryOpenError`) live alongside the manager so you can distinguish "we gave up" from "the caller cancelled".

## Device Integrations

Device Integrations are the high-level building blocks for apps that **drive a real device** — a heatpump, EV wallbox, PV inverter, battery storage system, or air-conditioning unit. Each integration class hides the data-bus plumbing for its appliance type so you only implement the business logic that physically controls the device.

### ✨ What the integration framework does for you

- **Subscribes** to the relevant `*CommandV1` data-bus messages for the appliance type.
- **Dispatches** each command to the async handler you register.
- **Auto-acknowledges** every command via a `CommandAcknowledgeV1` response containing your `Accepted` / `Rejected` / `NotSupported` answer.
- **Ignores commands for other packages' appliances** — neither handled nor acknowledged once `extractApplianceId` says they are not yours (see [IntegrationEnergyApp](#integrationenergyapp-base-class)).
- **Handles broadcast `GridOperatorPowerLimitationV1`** (§14a EnWG) and routes it once per managed appliance.
- **Manages lifecycle** — auto-starts on construction and auto-stops on shutdown by default.
- **Exposes typed `publish*` helpers** so your handler implementations can broadcast status updates back to the system without hand-building messages.

### 🚀 Quick Start

```typescript
import {
    HeatpumpIntegrationEnergyApp,
    EnyoSourceEnum,
    EnyoCommandAcknowledgeAnswerEnum,
    ApplianceManager,
} from '@enyo-energy/energy-app-sdk';

class MyHeatpumpApp extends HeatpumpIntegrationEnergyApp {
    constructor(applianceManager: ApplianceManager) {
        super({ source: EnyoSourceEnum.Device, applianceManager });
    }

    protected async handleHeatpumpOverheating(message) {
        await driveOverheating(message.data);
        return { answer: EnyoCommandAcknowledgeAnswerEnum.Accepted };
    }

    protected async handleHeatpumpAvailablePowerAnnouncement(message) {
        await scaleHeatpumpToEnvelope(message.data);
        return { answer: EnyoCommandAcknowledgeAnswerEnum.Accepted };
    }

    protected async handleGridOperatorPowerLimitation(message, applianceId) {
        await applyGridLimit(applianceId, message.data);
        return { applianceId, answer: EnyoCommandAcknowledgeAnswerEnum.Accepted };
    }
}
```

### IntegrationEnergyApp (Base Class)

`IntegrationEnergyApp` is the abstract base every device integration extends. It owns the data-bus subscription/acknowledgment loop and the broadcast routing so subclasses only declare *what* commands they care about and *how* to fulfil them.

**Constructor options (`IntegrationEnergyAppOptions`)**

| Field | Type | Default | Purpose |
|---|---|---|---|
| `source` | `EnyoSourceEnum` | required | Source identifier for outbound messages (typically `Device`). |
| `applianceManager` | `ApplianceManager` | optional | Lookup all appliances of the integration's `managedApplianceType`. |
| `applianceIds` | `string[]` | optional | Explicit list of appliance IDs to manage. Overrides the manager-based lookup. |
| `autoStart` | `boolean` | `true` | Subscribe to the data bus immediately after construction. |
| `autoStopOnShutdown` | `boolean` | `true` | Register an SDK shutdown hook to release listeners. |

**Lifecycle**

- `start(): void` — idempotent; registers all command handlers via the subclass's `registerHandlers()`.
- `stop(): void` — releases listeners and disposes the outbound command handler.

**For subclass authors**

- `protected abstract registerHandlers(): void` — call `registerCommandHandler(messageType, handler)` for each command you want to receive.
- `protected abstract handleGridOperatorPowerLimitation(message, applianceId)` — handle the §14a EnWG broadcast per managed appliance.
- `protected abstract get managedApplianceType(): EnyoApplianceTypeEnum` — used to resolve appliance IDs when no explicit list is given.
- `protected extractApplianceId(message): string | undefined` — the own appliance a command is for. The default returns the addressed appliance (`message.applianceId`, else `data.applianceId`). Override it to return `undefined` for appliances your app does not manage — see below.

**Commands for other packages' appliances**

An app with the `AllAppliances` permission receives every appliance-addressed command on the hub, also those meant for another package's appliance (and the hub falls back to all packages when it cannot resolve an owner). Override `extractApplianceId` to say which appliances are yours:

```typescript
protected override extractApplianceId(message: EnyoDataBusMessage): string | undefined {
    const applianceId = super.extractApplianceId(message);
    return applianceId !== undefined && this.ownsAppliance(applianceId) ? applianceId : undefined;
}
```

Since 1.62.0, a command that names an appliance for which `extractApplianceId` returns `undefined` is dropped before anything runs: no handler, none of the validation or metadata reads an integration does in front of it (e.g. `VacationStartedV1` against the heat pump's metadata), and no `CommandAcknowledgeV1`. Its owner answers it — an answer from your app, even `NotSupported`, would be taken as the owner's (for a vacation, `NotSupported` is final and cancels that heat pump's vacation). Commands without any appliance id still run their handler, without an acknowledgment, and `GridOperatorPowerLimitationV1` (§14a) keeps being fanned out over your managed appliances. Earlier SDK versions ran the handler and only skipped the acknowledgment; a `registerCommandHandler` override that filters foreign commands still works, but is no longer needed.

### HeatpumpIntegrationEnergyApp

Drives a heatpump. Manages building / DHW overheating commands and grid-power-availability announcements.

> **Preferred: control heatpumps with the V3 messages.** `HeatpumpControlV3` (power, power sources, which zones to heat now, until when), `HeatpumpControlCancelV3` (cancel a session) and `HeatpumpControlStatusV3` (progress) are the preferred way to control a heatpump — for energy managers sending commands and for integrations receiving them. Use them for all new work. `HeatpumpOverheatingV1`, `SetHeatpumpAvailablePowerV2` and `HeatpumpAvailablePowerAnnouncementV1` are deprecated and only remain for heatpumps that do not declare `ControlV3`. See [HeatpumpControlV3](#heatpumpcontrolv3). Likewise, a heatpump offers its flexibility with `HeatpumpFlexibilityAnnouncementV3` rather than the generic `ApplianceFlexibilityAnnouncementV1` / `V2` — see [HeatpumpFlexibilityAnnouncementV3](#heatpumpflexibilityannouncementv3).

- **Subscribed commands:** `HeatpumpControlV3`, `HeatpumpControlCancelV3`, `HeatpumpProgramSwitchV3`, `SetHeatpumpHeatingCurveOffsetV1`, `VacationStartedV1`, `VacationStoppedV1`, `SetLegionellaScheduleV1`, `SetHeatpumpTimeProgramV1`, `HeatpumpOverheatingV1` (deprecated), `HeatpumpAvailablePowerAnnouncementV1` (deprecated), `SetHeatpumpAvailablePowerV2` (deprecated), `SetHeatpumpRoomTemperatureV1`, `GridOperatorPowerLimitationV1` (broadcast)
- **Implement:** `handleHeatpumpOverheating`, `handleHeatpumpAvailablePowerAnnouncement`, `handleSetHeatpumpAvailablePower`, `handleGridOperatorPowerLimitation`
- **Optional overrides:**
  - `handleSetHeatpumpRoomTemperature` — write a measured room temperature into a heating circuit. Answers `NotSupported` by default; override it when the heatpump declares `RoomTemperatureInput`.
  - `handleHeatpumpControl` — support `HeatpumpControlV3` (see below). Answers `NotSupported` by default; override it and declare `ControlV3`.
  - `handleHeatpumpProgramSwitch(request)` — switch a zone to comfort or eco, or back to its time program (see [HeatpumpProgramSwitchV3](#heatpumpprogramswitchv3)). Answers `NotSupported` by default; override it and declare `ProgramSwitch`.
  - `handleHeatpumpHeatingCurveOffset(message)` — shift a heating circuit's curve permanently, relative to its initial curve (see [SetHeatpumpHeatingCurveOffsetV1](#setheatpumpheatingcurveoffsetv1)). Answers `NotSupported` by default; override it and declare `HeatingCurveOffset`.
  - `handleVacationStarted(message)` / `handleVacationStopped(message)` — the customer is away: heat with frost protection or lowered and / or pause hot water, then restore everything (see [VacationStartedV1 / VacationStoppedV1](#vacationstartedv1--vacationstoppedv1)). Answer `NotSupported` by default; override both and declare `VacationFrostProtection`, `VacationLowered` and / or `VacationHotWaterPause`.
  - `handleLegionellaSchedule(message)` — write a new start slot of the weekly legionella program of a hot water zone (see [SetLegionellaScheduleV1](#setlegionellaschedulev1)). Answers `NotSupported` by default; override it and declare `LegionellaSchedule`. After `Accepted`, the base class stores the slot as `energyManagerSlot` (`recordLegionellaSchedule()`).
  - `handleTimeProgramSchedule(message)` — write the weekly time program of a heating circuit or hot water zone into the device (see [SetHeatpumpTimeProgramV1](#setheatpumptimeprogramv1)). Answers `NotSupported` by default; override it and declare `TimeProgramSchedule`.
  - `publishLegionellaStatus(applianceId, status)` — optional: report a legionella run (see [LegionellaStatusV1](#legionellastatusv1-optional)); declare `LegionellaRunStatus`.
  - `handleHeatpumpControlCancel` — withdraw a cancelled session on the device. By default `Accepted` for heatpumps declaring `ControlV3`, `NotSupported` otherwise.
  - `onHeatpumpControlEnded(applianceId, cause)` — return the heatpump to its own behaviour when a session ends; `cause` is `HeatpumpControlEndCauseEnum.Expired`, `Ended` or `Cancelled`. Does nothing by default.
  - `resolveHeatpumpMetadata(applianceId)` — the metadata actions are validated against. Defaults to the stored appliance's `heatpump` metadata.
- **Helpers for a V3 implementation:** `checkHeatpumpControlActions(message)` (validates every action against metadata and offer), `isHeatpumpControlChanged(message)` (new session or changed actions?), and the exported `computeHeatpumpSetpointRaise(...)` and `combineHeatpumpControlAnswers(...)`.
- **Publish helpers:**
  - `publishHeatpumpControlStatus(applianceId, {sessionId, actions})` — how a session's actions progress (`HeatpumpControlStatusV3`).
  - `publishHeatpumpFlexibility(applianceId, options, {validForSeconds?, repeatEverySeconds?})` — offer per zone how far the heatpump can be raised right now (`HeatpumpFlexibilityAnnouncementV3`); repeated automatically until replaced (see below).
  - `publishHeatpumpValuesUpdate(applianceId, values)` — operation mode, electrical and thermal power, energies.
  - `publishHeatpumpTemperatures(applianceId, temperatures)` — outdoor, flow / target flow / return, DHW tanks, heating circuits (room, flow, target flow, return), buffer tank. Each heating circuit must set at least one current temperature (`temperatureC`, `roomTemperatureC`, `flowTemperatureC` or `returnTemperatureC`) — `temperatureC` itself is optional; the payload is checked with the exported `validateHeatpumpTemperatures(data)` and an invalid one throws.

#### HeatpumpControlV3

**The preferred way to control a heatpump.** Energy managers send `HeatpumpControlV3` / `HeatpumpControlCancelV3` to heatpumps declaring `ControlV3`, and the deprecated `HeatpumpOverheatingV1` / `SetHeatpumpAvailablePowerV2` to all others — the choice comes from the metadata, not from probing. Integrations override `handleHeatpumpControl`, declare `ControlV3` (and `PvSurplusSignal` where the device takes a PV surplus signal), and report progress with `publishHeatpumpControlStatus`.

One message per control session says **how much** power (`availablePowerW`), **from where** (`powerSources`: PV / battery / grid), **which zones to heat now** (`actions`: DHW, buffer tank or room, each with `index`, `deltaK` and an optional `heatSource`) and **until when** (`validUntilIso`).

```typescript
{
    sessionId: 'night-tariff-2026-10-15',          // the same across every repeat
    validUntilIso: '2026-10-15T00:01:00.000Z',     // liveness: repeated ~every 10 s, ~60 s ahead
    availablePowerW: 3000,
    powerSources: [{ source: EnyoPowerSourceEnum.Grid, powerW: 3000 }],
    actions: [{ target: EnyoHeatpumpControlTargetEnum.Dhw, index: 0, deltaK: 5 }],
}
```

- **An action means "heat this zone now".** It pulls heating into a cheap or sunny period — e.g. night tariff 0–5 h. Answer it `Accepted` only when the device will actually start heating. A setpoint-only heatpump (Stiebel Eltron, Nibe) only starts once the temperature is a hysteresis below the setpoint, so write at least `currentTemperature + hysteresisK` (`domesticHotWater[].hysteresisK` / `bufferTanks[].hysteresisK`) even if `deltaK` asks for less. If `maxTemperatureC` leaves no such setpoint, answer `Rejected` — never `Accepted` with nothing happening. `computeHeatpumpSetpointRaise({setpointC, deltaK, currentTemperatureC, hysteresisK, maxTemperatureC})` does the arithmetic the same way for every app.
- **Room `deltaK` is always Kelvin of room temperature.** On an outdoor-controlled circuit (`heatingControlReference: Outdoor`) the app translates it into a heating-curve shift, on a room-controlled one into a higher room setpoint. The energy manager never sends a curve shift. Above the circuit's `heatingCutoffOutdoorTemperatureC` a room action cannot take effect and is `Rejected`.
- **Report what was written.** Each `actionResults` entry carries `appliedTargetTemperatureC` (the setpoint written), `appliedDeltaK` (the effective raise, possibly above `deltaK`) and, for a room on an outdoor-controlled circuit, `appliedHeatingCurveShiftK`.
- **Sessions.** Repeats arrive about every 10 s with the same `sessionId`; apply the actions only when `isHeatpumpControlChanged(message)` says the session or its actions changed, and just update the power otherwise. The base class handles liveness for every V3 implementation: it rejects a message whose `validUntilIso` is invalid or past, and calls `onHeatpumpControlEnded` when no repeat arrives by `validUntilIso` (`Expired`), on a message with no actions and no `availablePowerW` (`Ended` — passed to `handleHeatpumpControl` first, so the device can be reset at once), or on a cancel (`Cancelled`).
- **Cancelling.** `HeatpumpControlCancelV3` with a `sessionId` cancels that session right away, instead of waiting up to ~60 s for `validUntilIso` to lapse. It only touches the named session, so a newer one that replaced it is safe, which an empty `HeatpumpControlV3` cannot guarantee. Idempotent: `Accepted` also when the session is no longer running. Stop repeating the session first, or the next repeat starts it again.
- **Answers per action.** The acknowledgment carries one `actionResults` entry per action; return them in `IntegrationCommandResponse.actionResults` and the base class passes them through. The top-level `answer` is `Accepted` as soon as the power or one action is accepted, `NotSupported` only when nothing is supported, otherwise `Rejected` (`combineHeatpumpControlAnswers`).
- **Progress.** `HeatpumpControlStatusV3` reports each action as `Waiting` (accepted, not heating yet — defrost, minimum off-time), `Running`, `Completed` (target reached — the energy manager may end the session early) or `Aborted` (stopped or refused — the energy manager re-plans), with `currentTemperatureC`, `appliedTargetTemperatureC`, `startedAtIso`, `endedAtIso` and a `reason`. Send it on every state change and once more when the session ends.
- **Validation** (`checkHeatpumpControlActions(message)`, or `validateHeatpumpControlAction(action, metadata, powerSources, offer?)` directly):
  - A heating rod (`heatSource` `HeatingRod` / `Both`) runs on PV surplus only: rejected unless `powerSources` are PV alone, and `NotSupported` without `HeatingRodControllable`.
  - Each target needs its overheating feature (`DomesticHotWaterOverheating`, `BufferTankOverheating`, `RoomOverheating`), else `NotSupported`.
  - DHW must stay within `domesticHotWater[].maxTemperatureC`: setpoint + `deltaK` above it is rejected.
  - When the session names an `offerId`, each action must fit the heatpump's current offer.

#### HeatpumpProgramSwitchV3

Switches one heating circuit or DHW zone to its **comfort** or **eco** setpoint regardless of the time program, or back to the **program** — e.g. eco while electricity is expensive, comfort while there is PV surplus. The temperatures are the user's own; the energy manager chooses only which of them applies. It comes with a reason (`EnyoDataBusCommandReason`), e.g. `ElectricityPriceAboveThreshold` or `PvSurplusAvailable`.

```typescript
{
    target: EnyoHeatpumpControlTargetEnum.Room,       // Room or Dhw
    index: 0,
    mode: EnyoHeatpumpProgramModeEnum.Eco,             // Program | Comfort | Eco
    untilIso: '2026-10-18T17:30:00.000Z',              // required for Comfort / Eco, at most 30 min ahead
    reason: { type: EnyoDataBusCommandReasonTypeEnum.ElectricityPriceAboveThreshold },
}
```

- **Only to heatpumps declaring `ProgramSwitch`**, and only with a mode the zone lists in `heatingCircuits[].supportedProgramModes` / `domesticHotWater[].supportedProgramModes`. `programModeTemperaturesC` (`{comfort: 22, eco: 20}`) tells the energy manager what eco means at this house, and `activeProgramMode` what the zone runs in right now — so it notices a manual change.
- **One zone per message**, answered with a plain `CommandAcknowledgeV1`.
- **Ending and safety net.** `mode: Program` ends a switch (idempotent). A switch to comfort or eco holds until `untilIso` (at most `HEATPUMP_PROGRAM_SWITCH_MAX_MINUTES` = 30 min ahead); the energy manager re-sends about every 15 min while it should hold. When `untilIso` passes without a newer message, the base class calls `handleHeatpumpProgramSwitch` with `mode: Program` and `cause: HeatpumpProgramSwitchCauseEnum.Expired` — so after a restart of either side a zone is back on its program within 30 min, and the app stores nothing.
- **Alongside `HeatpumpControlV3`.** The two run side by side: the mode sets the base, an action raises above it (eco 20 °C + room action +1 K = 21 °C).
- **Short changes only.** A switch is for minutes to hours (eco in the expensive hours of a dynamic tariff, comfort on PV surplus). A lasting change to the schedule (a removed night setback, fixed expensive HT windows) is written into the device's program with [SetHeatpumpTimeProgramV1](#setheatpumptimeprogramv1).
- **Not for rate-limited control paths.** The energy manager re-sends a switch about every 15 min to hold it. An integration whose control path is rate-limited (e.g. a vendor cloud with a daily request quota) should not declare `ProgramSwitch`; it offers `TimeProgramSchedule` for lasting changes instead.
- **Owner's consent for price-driven eco.** An energy manager switches zones to eco for price reasons only while the general setting `heatpumpEcoModeInExpensiveTimes` (and `heatpumpControl`) is `true` — see [General settings](#general-settings).
- **Validation** (run by the base class before the handler, or `validateHeatpumpProgramSwitch(data, metadata)` directly): target `Room` / `Dhw`, a known mode, a valid `untilIso` for comfort / eco (`Rejected`); `ProgramSwitch` declared and the mode listed for the zone (`NotSupported`); a known zone index (`Rejected`).

#### SetHeatpumpHeatingCurveOffsetV1

Shifts the heating curve of one heating circuit in parallel — **permanently**, until the next message. The energy manager uses it to lower the curve as far as the measured room temperature allows (less flow temperature, roughly 2.5 % less heating electricity per K).

```typescript
{
    heatingCircuitIndex: 0,
    offsetK: -1.5,   // K of flow temperature, relative to the initial curve; 0 restores it
}
```

- **Relative to the initial curve, never to the current one.** Before the first offset other than `0`, the integration stores the curve set on the device as `heatingCircuits[].initialHeatingCurve` (`ApplianceManager.rememberHeatpumpInitialHeatingCurve` keeps an already stored one). The same message may therefore arrive twice.
- **`offsetK: 0` restores** the initial curve exactly, including vendor parameters, then clears it (`ApplianceManager.clearHeatpumpInitialHeatingCurve`, which also sets `activeHeatingCurveOffsetK` to `0`).
- **No expiry.** If the hub is offline nobody could reset it anyway; the stored initial curve is the safety net.
- **Vendor units.** Convert to whatever the device shifts in (K of room temperature, steps, …) and report the effective shift in K of flow temperature as `heatingCircuits[].activeHeatingCurveOffsetK`, read back from the device. The energy manager waits for it before the next change.
- **Changed by hand.** If the curve read from the device differs from `initialHeatingCurve` shifted by `activeHeatingCurveOffsetK` by more than 0.5 K at any point (`isHeatingCurveManuallyChanged(initial, offsetK, read)`), store the read curve as the new `initialHeatingCurve`, set `activeHeatingCurveOffsetK` to `0` and log it in a plain sentence.
- **Alongside `HeatpumpControlV3` and `HeatpumpProgramSwitchV3`.** Boost and eco act on top; the offset is the new base.
- **Devices that shift in whole steps.** Some devices can't take any offset, only whole steps, and one step moves the flow temperature by about 2.5–3 K. Declare that step size as `heatingCurveOffsetRangeK.stepK` (e.g. `{minK: -5, maxK: 5, stepK: 2.5}`). If one step's effect varies, declare the smaller value. Convert with `offsetK / stepK` device steps and report `activeHeatingCurveOffsetK` as `steps × stepK`, so it matches exactly what was sent. The energy manager sends only multiples of `stepK`, rounded with `roundHeatingCurveOffsetToStep(offsetK, range, rounding?)` (`Nearest`, `TowardZero` or `AwayFromZero`). If the rounded value equals the active offset, the device can't make the change and the energy manager sends nothing. An offset off the grid is answered `Rejected`, so an energy manager that doesn't round gets an answer instead of waiting for a change that never comes. `isHeatingCurveOffsetOnStep(offsetK, range)` checks a value.
- **Validation** (run by the base class before the handler via `checkHeatingCurveOffset`, or `validateHeatpumpHeatingCurveOffset(data, metadata)` directly): a valid index and finite `offsetK` (`Rejected`); `HeatingCurveOffset` declared (`NotSupported`); a known circuit and — unless `offsetK` is `0` — within `heatingCurveOffsetRangeK` and on its `stepK` grid (`Rejected`).
- **Customer settings.** Whether to optimise at all, and which rooms of the home the circuit heats (`roomIds`, whether or not a room has a sensor), live in `heatingCircuits[].curveOptimization`. The rooms themselves come from `useRoom().getRoomsById(roomIds)`, their measured temperatures from `useRoomTemperatures()`; `curveOptimizationRooms(curveOptimization, rooms)` resolves them. Every room counts, whatever its thermostat: as a thermostat may hold a room at its target on a curve set too high, the energy manager starts with a first drop (smaller on a floor, which answers slowly, than on radiators — the circuit's `type`), probes the curve lower in small steps while every room holds its target, and goes back one step once a room falls short. Rooms without a sensor are left out; the room furthest below its target counts, and the curve is lowered by at most `HEATPUMP_CURVE_OPTIMIZATION_MAX_LOWERING_K` (5 K). Integrations only read them.

```typescript
protected async handleHeatpumpHeatingCurveOffset(message: EnyoDataBusSetHeatpumpHeatingCurveOffsetV1) {
    const {heatingCircuitIndex: index, offsetK} = message.data;
    if (offsetK !== 0) {
        await this.appliances.rememberHeatpumpInitialHeatingCurve(message.applianceId, index, await this.readCurve(index));
    }
    await this.device.writeCurveShift(index, offsetK);
    if (offsetK === 0) {
        await this.appliances.clearHeatpumpInitialHeatingCurve(message.applianceId, index);
    } else {
        await this.appliances.updateHeatpumpHeatingCircuit(message.applianceId, index, {
            activeHeatingCurveOffsetK: await this.readEffectiveShiftK(index),
        });
    }
    return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
}
```

#### VacationStartedV1 / VacationStoppedV1

The customer is away (`useVacations()`): `VacationStartedV1` carries the customer's preferences, nested by appliance type — `heatpump` (heating while away, whether hot water is paused) and `battery` — and the integration decides how to realise them, ideally with the device's own holiday / absence mode. `VacationStoppedV1` ends the vacation (return, early return or removed): restore everything so the zones follow their own time program again. Both are answered with the usual `CommandAcknowledgeV1`.

```typescript
// VacationStartedV1
{
    vacationId: 'vacation-1',
    returnIso: '2026-12-14T18:00:00.000Z',  // planned return; safety net: end everything by then on your own
    heatpump: {
        heating: { mode: EnyoVacationHeatingEnum.FrostProtection, targetTemperatureC: 7 },  // absent = heat as usual
        domesticHotWater: { pause: true },  // absent or pause: false = hot water as usual; legionella protection keeps running
    },
    // battery: { gridServing: true, minSocAtReturnPercent: 50 },  // for batteries with their own vacation handling; not sent by the enyo energy manager today
    reason: { type: EnyoDataBusCommandReasonTypeEnum.UserRequest },
}
// VacationStoppedV1
{ vacationId: 'vacation-1' }
```

- **Only to heatpumps declaring a vacation feature.** `heatpump.heating.mode` `FrostProtection` (`EnyoVacationHeatingEnum`, the device's own frost protection ≈ `VACATION_FROST_PROTECTION_C` 7 °C) needs `VacationFrostProtection`; `Lowered` needs `VacationLowered` and a `targetTemperatureC` inside the appliance-level `vacationLoweredRangeC` (the setpoint the device can hold for all its circuits); `heatpump.domesticHotWater.pause: true` needs `VacationHotWaterPause`. A heatpump without any vacation feature gets the eco fallback via `HeatpumpProgramSwitchV3`.
- **Idempotent, the complete wanted state.** The energy manager re-sends `VacationStartedV1` whenever the wanted state changes and at least hourly. Pre-heating for the return stays with the energy manager: when heating resumes it re-sends the message without `heatpump.heating`, when hot water resumes with `domesticHotWater.pause: false`, and when nothing is left it sends `VacationStoppedV1`.
- **Ends by itself.** Write `returnIso` to the device as the end of its holiday mode, or end everything yourself at `returnIso` if no `VacationStoppedV1` arrives.
- **Stop is always accepted.** Answer `VacationStoppedV1` `Accepted` even when nothing runs.
- **Precedence.** While a vacation heating state is active the energy manager sends no `HeatpumpProgramSwitchV3` and no `HeatpumpControlV3` room action for the heatpump; while `heatpump.domesticHotWater.pause` is set, no hot water boosts.
- **Validation** (run by the base class before the handlers, or `validateVacationStarted(data, metadata)` / `validateVacationStopped(data)` directly): malformed data is `Rejected`; a `heatpump.heating` mode whose feature is missing, a lowered target outside `vacationLoweredRangeC` or `heatpump.domesticHotWater.pause: true` without `VacationHotWaterPause` is `NotSupported`. A stop is only rejected when malformed.

#### SetLegionellaScheduleV1

Once a week the device heats the hot water tank to about 60 °C, at a slot the owner set on the device (e.g. Saturday 01:00). `SetLegionellaScheduleV1` moves that slot to a time with solar power or cheaper electricity, or puts the owner's slot back. The device still runs the program itself: the energy manager never starts or stops a run and never changes the temperature. The same message goes to heat pumps (per hot water zone) and to heating rods.

```typescript
{
    domesticHotWaterIndex: 0,                        // heat pump zone; omit for a heating rod or the first zone
    slot: { dayOfWeek: 6, timeOfDay: '13:00' },      // 0 = Sunday … 6 = Saturday, local HH:mm
    nextRunIso: '2026-11-28T13:00:00+01:00',         // the absolute start this slot stands for
    ownerRunIso: '2026-11-28T01:00:00+01:00',        // the owner's run this move replaces
    // restored: true,                               // puts the owner's slot back
    reason: { /* deviceSetting: HygieneProgramStart, ownerValue → appliedValue */ },
}
```

- **Report the program.** Set `legionella` (`EnyoLegionellaProgramMetadata`) on the hot water zone (`EnyoHeatpumpApplianceDomesticHotWater.legionella`) or on the heating rod (`EnyoHeatingRodApplianceMetadata.legionella`): `ownerSlot` (required; keep it when the energy manager writes another slot), `activeSlot` (what the device holds now), `adjustable` (`DayAndTime` or `TimeOnly`), `granularityMinutes`, `targetTemperatureC`, `estimatedDurationMinutes`, `lastCompletedIso`, and `energyManagerSlot` (the slot the energy manager wrote; see below). Reporting the program is enough for recommendations the customer carries out by hand.
- **Energy manager slot vs. owner change.** After an `Accepted` answer `HeatpumpIntegrationEnergyApp` stores the slot as `energyManagerSlot` and `activeSlot` (`applyLegionellaSchedule()`; override `recordLegionellaSchedule()` to store it elsewhere), and clears `energyManagerSlot` on `restored`. Every time you read the slot from the device, call `reconcileLegionellaProgram(program, deviceSlot)` and save the result: a slot that is neither `energyManagerSlot` nor (without one) `ownerSlot` was set by the owner, becomes the new `ownerSlot`, and `ownerChanged` is `true`. Heating rod apps call `applyLegionellaSchedule()` themselves after writing.
- **Declare `LegionellaSchedule`** (`EnyoHeatpumpApplianceAvailableFeaturesEnum` / `EnyoHeatingRodApplianceAvailableFeaturesEnum`) together with `adjustable` when the app can write the slot. Only then is the command sent, and only then can the customer pick `Auto`.
- **Write it into the device**, so the run happens even when the app or the energy manager is not running. Same slot again is `Accepted`.
- **Never skip a week.** `nextRunIso` must be in the future and, when `lastCompletedIso` is known, at most `LEGIONELLA_PROGRAM_MAX_GAP_HOURS` (8 days) after it. Restoring the owner's slot is exempt.
- **In time.** A move must arrive at least `LEGIONELLA_PROGRAM_MIN_LEAD_MINUTES` (60) before `ownerRunIso`; once the owner's run of a week has passed, that week is not moved (it would run twice). Compute `nextRunIso` and `ownerRunIso` with `nextLegionellaRunIso(slot, timeZone, now)`, so both sides get the same instant across DST changes.
- **Precedence.** The legionella run wins over a vacation hot water pause and over eco.
- **Validation** (run by `HeatpumpIntegrationEnergyApp` before `handleLegionellaSchedule`; heating rod apps call `validateHeatingRodLegionellaSchedule(data, metadata)` in their own listener, and `validateHeatpumpLegionellaSchedule(data, metadata)` exists for heat pumps): malformed data, `restored` with a slot other than `ownerSlot`, a next run in the past or one that skips a week, or a move closer than the lead time to the owner's run is `Rejected`; a missing feature, program or `adjustable`, another weekday under `TimeOnly`, or a time off the `granularityMinutes` grid is `NotSupported`. `validateLegionellaProgramMetadata(program, scheduleDeclared)` checks the reported metadata; `validateHeatpumpAdvancedMetadata()` runs it for every hot water zone.

#### LegionellaStatusV1 (optional)

An energy app may report each run of the legionella program: `Scheduled` → `Running` → `Completed` / `Failed` (`EnyoLegionellaRunStateEnum`). It is **optional**: declare `LegionellaRunStatus` (heat pump or heating rod feature) only when the app sends it. Without it, the energy manager assumes a run is done `estimatedDurationMinutes` after `nextRunIso`, and the app shows no run progress.

```typescript
{
    domesticHotWaterIndex: 0,                         // omit for a heating rod
    state: EnyoLegionellaRunStateEnum.Completed,
    slot: { dayOfWeek: 6, timeOfDay: '13:00' },
    movedByEnergyManager: true,                       // slot is energyManagerSlot
    startedIso: '2026-11-28T12:00:00.000Z',           // Running / Completed / Failed
    completedIso: '2026-11-28T13:20:00.000Z',         // Completed
    reachedTemperatureC: 61,
    // nextRunIso: …                                  // Scheduled
    // failureReason: '60 °C not reached within 3 h'  // Failed
}
```

- Send it on every state change, and `Scheduled` again whenever the slot changes. It is not a command and is not acknowledged.
- Heat pumps: `publishLegionellaStatus(applianceId, status)`. Heating rods: `buildLegionellaStatusMessage(applianceId, status, source)` and send it yourself. Both validate with `validateLegionellaStatusMessage()`.
- Devices that run the program but don't report it: feed the tank temperature into `LegionellaRunDetector` (`schedule(nextRunIso)`, then `update(temperatureC)`). It reports `Running` from the start, `Completed` once `targetTemperatureC - toleranceK` held for `holdMinutes` (default 30), and `Failed` after `maxDurationMinutes` (default 240).
- The energy manager restores the owner's slot on `Completed` or `Failed`; the host shows the next run, whether it was moved, and its outcome — also in `Auto`.

#### SetHeatpumpTimeProgramV1

Writes the weekly time program of a heating circuit or hot water zone into the device, or puts the owner's program back. It is general purpose: whenever the energy manager changes a zone's weekly schedule for a lasting time, it goes through this message, and the device then runs the new program on its own, also when the app or the energy manager is not running. Examples: the same program for the whole day (a removed night setback), an eco window in the fixed expensive hours of a time-variable tariff, a hot water charge window moved to cheap or sunny hours. Short changes stay with [HeatpumpProgramSwitchV3](#heatpumpprogramswitchv3).

```typescript
{
    target: EnyoHeatpumpControlTargetEnum.Room,           // Room or Dhw
    index: 0,                                             // omit for the first zone
    timeProgram: {                                        // replaces the zone's whole program
        defaultLevel: EnyoHeatpumpTimeProgramLevelEnum.Comfort,
        periods: [],
        levelTemperaturesC: { Comfort: 20, Reduced: 16 }, // optional; without it the device keeps its setpoints
    },
    // restored: true,                                    // puts the owner's program back
    reason: { type: EnyoDataBusCommandReasonTypeEnum.UserRequest },
}
```

- **Declare `TimeProgramSchedule`** when the app can write the program, and report the zone's `timeProgram`. A zone without a reported `timeProgram` is never written.
- **State the device's limits** in `timeProgram.writeLimits` (`EnyoHeatpumpTimeProgramWriteLimits`): `maxPeriodsPerDay`, `granularityMinutes` (the time grid), `levels` (the levels accepted in periods and as default) and `levelTemperaturesWritable`. An absent field means no stated limit. The energy manager builds the program within them.
- **Write it into the device** and report the new program as the zone's `timeProgram` afterwards (read back where possible). The same program again is `Accepted`.
- **The owner's program stays with the energy manager.** It remembers the owner's program before its first write and sends it back with `restored: true` when its change ends. To tell an owner change apart it compares only the schedule with `heatpumpTimeProgramSchedulesEqual(a, b)`: the same level in every minute of the week, however the program is written down (a `Comfort` default equals a `Reduced` default with Comfort 00:00–24:00 every day); `levelTemperaturesC`, `active`, `updatedAtMs` and `writeLimits` are ignored. Reported schedule equal to the written one: the write is in effect. Equal to the owner's, or a reading older than the write: it has not arrived yet — wait and send it again later, never take it for an owner change. Equal to neither: the owner changed it on the device; the owner's program wins and nothing is written back. A changed setpoint alone is no program change. Write the owner's schedule back with the zone's **current** `levelTemperaturesC`. `heatpumpTimeProgramsEqual(a, b)` compares the setpoints too (e.g. to skip a write the device already holds). Send the zone's reported `levelTemperaturesC` along, unchanged unless you mean to change them.
- **Setpoints per level.** Writing `levelTemperaturesC` (where `levelTemperaturesWritable` is not `false`) changes the setpoints themselves, e.g. a smaller night setback (16 °C → 18 °C).
- **Validation** (run by `HeatpumpIntegrationEnergyApp` before `handleTimeProgramSchedule`, or `validateHeatpumpTimeProgramSchedule(data, metadata)` directly): malformed data (target, `index`, a program failing `validateHeatpumpTimeProgram`, a non-boolean `restored`) is `Rejected`; a missing feature, an unknown zone, a zone without `timeProgram`, or a program outside its `writeLimits` (too many periods on a day, a time off the grid, a level not in `levels`, changed `levelTemperaturesC` while they are not writable) is `NotSupported`. `validateHeatpumpTimeProgram` also checks reported `writeLimits`, and `validateHeatpumpAdvancedMetadata()` warns when `TimeProgramSchedule` is declared but no zone reports a `timeProgram`.

#### HeatpumpFlexibilityAnnouncementV3

The heatpump's offer, in the vocabulary of `HeatpumpControlV3`: per zone (`target` + `index`), how far it can be raised right now (`maxDeltaK` above `setpointC`, room in Kelvin of room temperature) and the smallest raise that actually starts it (`minDeltaK`, e.g. the remaining hysteresis), with which heat source at what power (`heatSources`: compressor and heating rod as separate entries, each with a `power` band and an optional `estimatedElectricalKwh` for the full raise), and when (`earliestStartIso` / `latestStartIso`, `minDurationMinutes`). An optional `required: {deltaK, byIso}` turns a "may" into a "must, by then" — e.g. hot water dropping below comfort at 18:00. Declare `FlexibilityAnnouncementV3` on the heatpump; for such heatpumps it supersedes the generic `ApplianceFlexibilityAnnouncementV1` / `V2`.

```typescript
const offerId = await this.publishHeatpumpFlexibility('heatpump-1', [{
    target: EnyoHeatpumpControlTargetEnum.Dhw,
    index: 0,
    currentTemperatureC: 47,
    setpointC: 50,
    maxDeltaK: 10,
    heatSources: [
        { heatSource: EnyoHeatpumpHeatSourceEnum.Compressor, power: { minWatt: 800, maxWatt: 2300, stepWatt: 100 }, estimatedElectricalKwh: 1.4 },
        { heatSource: EnyoHeatpumpHeatSourceEnum.HeatingRod, power: { minWatt: 3000, maxWatt: 3000, stepWatt: 3000 }, estimatedElectricalKwh: 4.1 },
    ],
    required: { deltaK: 3, byIso: '2026-10-14T18:00:00.000Z' },
}]);
```

- **Lifecycle.** The latest offer per appliance replaces the previous one and holds until `validUntilIso`. `publishHeatpumpFlexibility` repeats it with a fresh `validUntilIso` (default: valid 15 min, repeated every 5 min) until you call it again, and stops repeating on `stop()`. Publish `[]` to withdraw the offer.
- **`offerId`** is derived from what is offered (`heatpumpFlexibilityOfferId`), ignoring measured values and order — it stays the same while the tank warms up and changes when the offer changes.
- **Answering an offer.** The energy manager answers with `HeatpumpControlV3` — one action per offered zone, `deltaK` ≤ `maxDeltaK`, a `heatSource` from the offered ones — and names the offer in `data.offerId`. When a session names an `offerId`, the base class checks every action against the heatpump's current offer and rejects what was not offered. A session without `offerId` is the energy manager's own plan and is checked against the metadata only.
- **Validation** (`validateHeatpumpFlexibilityAnnouncement(data, metadata?)`, run by `publishHeatpumpFlexibility` before sending): `maxDeltaK` positive; at least one heat source, none twice, a sane power band; start window and `required.byIso` valid, `required.deltaK` ≤ `maxDeltaK`; each zone at most once; and against the metadata, DHW `setpointC + maxDeltaK` ≤ `maxTemperatureC`, a heating rod only with `HeatingRodControllable`, and each target's overheating feature declared.

#### Advanced heatpump metadata

Beyond tanks and circuits, the heatpump metadata (`EnyoHeatpumpApplianceMetadata`) can carry what the device is configured to do. Declare each part with its feature flag in `availableFeatures` so consumers know to expect it:

| Feature flag | Where the data lives |
|---|---|
| `HeatingCurve` | `heatingCircuits[].heatingCurve` — outdoor → flow temperature `points` (vendor-neutral, linearly interpolated), plus raw `slope` / `parallelShiftK`, min / max flow and an optional cooling curve |
| `TimeProgram` | `heatingCircuits[].timeProgram` and `domesticHotWater[].timeProgram` — weekly periods (`daysOfWeek` 0 = Sunday, local `HH:mm` times, may wrap past midnight) switching between `Comfort` / `Reduced` / `Off` / `Boost` |
| `TimeProgramSchedule` | The heatpump's app writes a zone's `timeProgram` via `SetHeatpumpTimeProgramV1`. `timeProgram.writeLimits` — what the device accepts (`maxPeriodsPerDay`, `granularityMinutes`, `levels`, `levelTemperaturesWritable`) |
| `ProgramSwitch` | `heatingCircuits[].supportedProgramModes` / `programModeTemperaturesC` / `activeProgramMode` and the same on `domesticHotWater[]` — which zones can be switched to comfort / eco with `HeatpumpProgramSwitchV3`, at which setpoints, and the mode they run in now |
| `RoomTemperature` | `heatingCircuits[].roomTemperatureC` in `HeatpumpTemperaturesUpdateV1`; where it is measured goes in `heatingCircuits[].roomTemperatureSource` (`None` / `Internal` / `External`) and, for an enyo sensor, `roomTemperatureSensor` |
| `RoomTemperatureInput` | The heatpump accepts measured room temperatures via `SetHeatpumpRoomTemperatureV1` |
| `HeatingCurveOffset` | The heatpump's app shifts a circuit's curve via `SetHeatpumpHeatingCurveOffsetV1`. `heatingCircuits[].heatingCurveOffsetRangeK` (allowed range, must contain 0; `stepK` for devices that shift in whole steps), `activeHeatingCurveOffsetK` (effective shift read back) and `initialHeatingCurve` (the curve before the first shift) |
| `VacationFrostProtection` | The heatpump's app handles `VacationStartedV1` with `heatpump.heating.mode` `FrostProtection` — the device's own frost protection while the customer is away |
| `VacationLowered` | The heatpump's app handles `VacationStartedV1` with `heatpump.heating.mode` `Lowered`. `vacationLoweredRangeC` (required) — the setpoints (°C) the device can hold for all its circuits |
| `VacationHotWaterPause` | The heatpump's app handles `VacationStartedV1` with `heatpump.domesticHotWater.pause: true`. Declare it only if legionella protection keeps running |
| — | `heatingCircuits[].curveOptimization` — the customer's choice for the room-temperature based curve optimisation: `enabled` (off by default) and `roomIds` (the rooms the circuit heats, see `useRoom()`). Customer-owned; integrations only read it |
| — | `building.recommendedHeatingCurve` — the curve the building actually needs, learned from the days the room held its target |
| `PvSurplusSignal` | The heatpump takes `availablePowerW` of `HeatpumpControlV3` as a PV surplus signal (e.g. Lambda register 102). Supersedes the deprecated `AvailablePowerAnnouncement` |
| `ControlV3` | The heatpump's app handles `HeatpumpControlV3` / `HeatpumpControlCancelV3` and reports `HeatpumpControlStatusV3`. The energy manager sends V3 only to heatpumps declaring it. Needs at least one overheating feature to be actionable |
| `FlexibilityAnnouncementV3` | The heatpump publishes `HeatpumpFlexibilityAnnouncementV3` offers; the energy manager plans from them instead of deriving the headroom from metadata. Needs at least one overheating feature to be actionable |
| — | `heatingCircuits[].heatingControlReference` — what the circuit steers by: `Outdoor` (heating curve) or `Room`. Independent of `roomTemperatureSource`, which says where the room is measured |
| — | `heatingCircuits[].heatingCutoffOutdoorTemperatureC` — the heatpump's own heating cut-off (Heizgrenze / Sommerabschaltung) setting. Above it a room action cannot take effect. Unlike the learned `building.heatingLimitC`; the validator warns when the two differ by more than 3 K |
| `FlowTemperature` / `ReturnTemperature` | `heatpumpFlowTemperatureC`, `heatpumpTargetFlowTemperatureC`, `heatpumpReturnTemperatureC` and per-circuit `flowTemperatureC`, `targetFlowTemperatureC`, `returnTemperatureC` in `HeatpumpTemperaturesUpdateV1` |

`updateAppliance` replaces the whole `heatingCircuits` / `domesticHotWater` array, so use the `ApplianceManager` helpers to change a single entry:

```typescript
await applianceManager.updateHeatpumpHeatingCircuit(applianceId, 0, {
    heatingCurve: {
        points: [
            { outdoorTemperatureC: -15, flowTemperatureC: 48 },
            { outdoorTemperatureC: 0, flowTemperatureC: 38 },
            { outdoorTemperatureC: 15, flowTemperatureC: 27 },
        ],
        slope: 0.8,
        parallelShiftK: 0,
    },
    timeProgram: {
        defaultLevel: EnyoHeatpumpTimeProgramLevelEnum.Reduced,
        levelTemperaturesC: { Comfort: 21, Reduced: 18 },
        periods: [{ daysOfWeek: [1, 2, 3, 4, 5], startTimeOfDay: '06:00', endTimeOfDay: '22:00', level: EnyoHeatpumpTimeProgramLevelEnum.Comfort }],
    },
});
await applianceManager.updateHeatpumpDomesticHotWater(applianceId, 0, { timeProgram: dhwProgram });
```

Validate before publishing with `validateHeatpumpHeatingCurve`, `validateHeatpumpTimeProgram` or `validateHeatpumpAdvancedMetadata` (or their `assertValid*` counterparts). Each returns `{ ok, errors, warnings }`.

**SG Ready relays.** You can declare 0–n SG Ready inputs in `metadata.heatpump.sgReadyRelays`. Each one has a
`function` that says what it acts on: `heating` (a heating circuit), `buffer-tank` (a heating buffer tank),
`dhw-heatpump` (DHW heated by the compressor) or `dhw-heating-rod` (DHW heated by the heating rod). `zoneIndex` names
the heating circuit, buffer tank or DHW zone; omit it for the first one. If only some of the four states (`blocked`,
`normal`, `recommended`, `forced`) are wired, list them in `supportedStates`. `activeState` reports the current state. This works independently of `connectionType`.

The function `power-reduction` is the §14a EnWG dimming input, not an SG Ready input: while it is active the heat
pump draws at most `limitKw`. It mirrors the wallbox's `contactRelays` entry of the same name. `limitKw` is required
there and not allowed on other functions, `zoneIndex` and `supportedStates` are not allowed, and
`activeWhenOpen: true` marks a normally closed input. A heat pump app that switches the input itself reports
`active: true | false`, not `activeState`. A relay linked to a dry contact omits both, because its state is read
from the dry contact.

```typescript
sgReadyRelays: [
    { index: 0, function: EnyoHeatpumpSgReadyFunctionEnum.Heating, zoneIndex: 0, name: 'K1/K2' },
    { index: 1, function: EnyoHeatpumpSgReadyFunctionEnum.DhwHeatpump, name: 'K3/K4' },
    { index: 2, function: EnyoHeatpumpSgReadyFunctionEnum.DhwHeatingRod,
      supportedStates: [EnyoHeatpumpSgReadyStateEnum.Normal, EnyoHeatpumpSgReadyStateEnum.Forced] },
    { index: 3, function: EnyoHeatpumpSgReadyFunctionEnum.PowerReduction, limitKw: 4.2, name: 'EVU' },
]
```

**Relays owned by another app.** A relay can be an appliance of another energy app — e.g. a Shelly SG Ready
contact on the hot water input of a heat pump integrated through the vendor cloud. That app adds the relay entry to
the heat pump with `applianceId` set to its own appliance. The energy manager then switches that appliance with
`SetSmartPlugSwitchV1` and reads the relay state from it. Every relay in the list is its own entry with its own
`applianceId`:

```typescript
sgReadyRelays: [
    { index: 0, function: EnyoHeatpumpSgReadyFunctionEnum.DhwHeatpump, applianceId: 'shelly-sg-ready-dhw',
      supportedStates: [EnyoHeatpumpSgReadyStateEnum.Normal, EnyoHeatpumpSgReadyStateEnum.Recommended] },
    { index: 1, function: EnyoHeatpumpSgReadyFunctionEnum.Heating, applianceId: 'shelly-sg-ready-7',
      supportedStates: [EnyoHeatpumpSgReadyStateEnum.Normal, EnyoHeatpumpSgReadyStateEnum.Recommended] },
]
```

Only the app owning the relay appliance adds, changes and removes such an entry, by saving the heat pump with
`useAppliances().save()`. The platform keeps it when the heat pump's own app saves its relays again.

`validateHeatpumpAdvancedMetadata` checks the relays too. It rejects duplicate indexes, unknown functions or
states on the SG Ready functions, an `activeState` that is not in `supportedStates`, a `power-reduction` relay
without a positive `limitKw` or with `zoneIndex` / `supportedStates` / `activeState`, and `limitKw` or `active` on
any other function. It warns about unknown zones, two relays with the
same function on one zone, a relay without `normal`, and a `dhw-heating-rod` relay when `additionalDevices` has
no `HeatingRod`.

**Steering through a dry contact.** An app that switches the inputs with an external potential-free relay (e.g. a
Shelly) instead of talking to the device uses the package category `EnergyAppPackageCategory.DryContact` and the
connection type `EnergyAppPackageConnectionTypeEnum.DryContact`. Its compatibility list names the relay, not the
steered device, because the app works with any SG Ready heat pump. Each relay model declares the features of the
inputs it can switch: `HeatpumpSgReady`, plus `HeatpumpDhwBoost`, `HeatpumpBufferTankOverheating` or
`HeatpumpRoomOverheating` for relays on the hot water, buffer tank or heating circuit, and
`GridOperatorConsumptionLimitation` when the app blocks the heat pump for the grid operator. The same category
covers relays on a wallbox's enable or power reduction input (`ChargingStartStop`,
`GridOperatorConsumptionLimitation`). Heat pumps and wallboxes are the only appliances with such inputs.

```typescript
categories: [EnergyAppPackageCategory.DryContact],
connectionTypes: [{type: EnergyAppPackageConnectionTypeEnum.DryContact}],
compatibility: [{vendorName: 'Shelly', models: [
    {modelName: 'Shelly Pro 2', features: [F.HeatpumpSgReady, F.HeatpumpDhwBoost, F.GridOperatorConsumptionLimitation]},
]}],
```

Such an app runs in one of two ways:

1. **Linked to another app's appliance** (the usual case).
   1. The app creates one `SmartPlug` appliance per relay channel.
   2. An `appliance-select` onboarding block lets the installer pick the heat pump or wallbox. The host hands the
      pick to the app's appliance-select handler, so the app needs no `listAll()` permission.
   3. The app asks how each channel is wired, then saves the picked appliance with an entry that links its plugs:
      an `sgReadyRelays` entry on a heat pump or a `contactRelays` entry on a wallbox (see
      [WallboxIntegrationEnergyApp](#wallboxintegrationenergyapp)), each with its `applianceId`.
   4. The energy manager switches the plugs. To unlink, the app removes its entry again.
2. **Standalone**, when no app owns the steered device. The app creates the appliance itself — a `Heatpump` with
   `connectionType: EnyoHeatpumpApplianceConnectionTypeEnum.SgReady` and its `sgReadyRelays`, or a `Charger` with
   its `contactRelays` — and turns the energy manager's commands into relay states.

### WallboxIntegrationEnergyApp

Drives an EV wallbox / charger. Has the richest command surface of all integrations.

- **Subscribed commands:** `StartChargeV1`, `StopChargeV1`, `PauseChargingV1`, `ResumeChargingV1`, `ChangeChargingPowerV1`, `SetChargingScheduleV1`, `ResetChargerV1`, `RebootChargerV1`, `RequestChargerLogsV1`, `ClearChargingProfilesV1`, `GridOperatorPowerLimitationV1` (broadcast)
- **Implement:** one `handle*` method per command listed above plus `handleGridOperatorPowerLimitation`.
- **Publish helpers:**
  - `publishChargingStarted(applianceId, data)` / `publishChargingStopped(applianceId, data)`
  - `publishChargingMeterValues(applianceId, data)` — periodic meter values during a session.
    Report the per-phase currents in `currentL1`–`currentL3` (amperes) whenever the charger
    measures them; omit a phase the charger does not measure rather than sending `0`.
  - `publishMaxChargingPowerChanged(applianceId, maxChargingPowerKw)` — e.g. on thermal derating.
  - `publishChargerStatusChanged(applianceId, data)` — OCPP-style status changes.
  - `publishEnergyManagementChargingState(applianceId, data)` — the app's own continuously
    updated state for the energy manager. Facts only: `activePhases` (the phase count in
    force), `drawingPhases` (optional: how many phases actually carry current — `1`, `2` or `3`;
    a phase counts above 0.5 A, the sample only when its strongest phase reaches 5 A, otherwise
    omitted; a 2-phase car on a 3-phase box is `2`), `phaseSwitching` (`supported` / `available` right now, `availableFromIso` when
    it is barred until a known time, `inProgress`), `appliedCurrentLimitA` and the
    `appliedPowerW` it implies, `lastLimitRequest` (`accepted` \| `clamped` \| `rejected`,
    with what was requested), and `measuredAtIso` — when the reading was taken, as opposed
    to when the message was sent. No recommended minimum power, no suggested setpoint,
    nothing derived from the manager's own plan; static nameplate data stays in the
    appliance metadata. Republish the **complete** payload on every change and periodically
    as a heartbeat — an omitted field means "unknown", never "unchanged".

```typescript
class MyWallbox extends WallboxIntegrationEnergyApp {
    constructor(applianceManager: ApplianceManager) {
        super({ source: EnyoSourceEnum.Device, applianceManager });
    }

    protected async handleStartCharge(message) {
        const txId = await this.driver.start(message.data);
        this.publishChargingStarted(message.applianceId, { transactionId: txId });
        return { answer: EnyoCommandAcknowledgeAnswerEnum.Accepted };
    }
    // ... other handlers
}
```


**Contact relays.** A wallbox can declare its potential-free control inputs in `metadata.charger.contactRelays`.
This is the wallbox counterpart of the heat pump's `sgReadyRelays`. Each relay has a `function`:

- `charging-enable`: the enable (release) input. While it is active the wallbox may charge.
- `power-reduction`: while it is active the wallbox charges with at most `limitKw`, e.g. for §14a EnWG.

`activeWhenOpen: true` marks a normally closed input. The wallbox's own app reports `active`. A smart plug of another
app links itself with `applianceId`, e.g. a Shelly on a wallbox without a network interface. The energy manager
switches the plug with `SetSmartPlugSwitchV1` (plug on closes the contact) and reads the state from it. Ownership
works as for SG Ready relays owned by another app.

```typescript
contactRelays: [
    { index: 0, function: EnyoChargerContactRelayFunctionEnum.ChargingEnable, name: 'EN', applianceId: 'shelly-ch-0' },
    { index: 1, function: EnyoChargerContactRelayFunctionEnum.PowerReduction, limitKw: 4.2, applianceId: 'shelly-ch-1' },
]
```

`validateChargerContactRelays()` (or `assertValidChargerContactRelays`) checks the relays:

- **Errors:** an invalid or duplicate `index`, an unknown `function`, `limitKw` missing on `power-reduction` or set
  on `charging-enable`, an empty `applianceId`, or one plug linked twice.
- **Warnings:** two relays with the same function, and `active` on a relay linked to a plug.

### StorageIntegrationEnergyApp

Drives a battery / storage system. Controls grid-charging windows and discharge limits.

- **Subscribed commands:** `StartStorageGridChargeV1`, `StopStorageGridChargeV1`, `SetStorageDischargeLimitV1`, `GridOperatorPowerLimitationV1` (broadcast)
- **Implement:** `handleStartStorageGridCharge`, `handleStopStorageGridCharge`, `handleSetStorageDischargeLimit`, `handleGridOperatorPowerLimitation`.
- **Publish helpers:**
  - `publishBatteryValuesUpdate(applianceId, data)` — state, power, SoC.
  - `publishMaxDischargePowerChanged(applianceId, maxDischargePowerKw)` — discharge-limit changes.
- **Battery care:** when the battery runs a maintenance cycle it controls itself (e.g. sonnen "battery care", a full charge for cell balancing), set the appliance's `battery.storageMode` to `EnyoBatteryStorageMode.BATTERY_CARE` and describe the cycle in `battery.maintenance` (`kind`, optional `sinceIso`, `expectedEndIso`, `acceptsCharge`, `acceptsDischarge`, `vendorReason`). When the cycle ends, report the normal mode again and pass `maintenance: undefined` explicitly: `ApplianceManager` merges `battery` shallowly, so omitting the key keeps the old value. Do not report it as `HOLDING`: that means the energy manager asked for the hold. An energy manager plans no discharge of the battery, sends no discharge or hold commands (a charge only with `acceptsCharge: true`), and raises no incident during battery care.

### InverterIntegrationEnergyApp

Drives a PV inverter. Controls grid feed-in limits and publishes electrical metrics.

- **Subscribed commands:** `SetInverterFeedInLimitV1`, `GridOperatorPowerLimitationV1` (broadcast)
- **Implement:** `handleSetInverterFeedInLimit` (`data.feedInLimitW: null` restores the device's own default limit, e.g. 60 % or 70 % — not "unlimited"), `handleGridOperatorPowerLimitation`. Answer `Accepted` only once the limit is written to the device, `NotSupported` otherwise, and report the limit in force in `activeProductionLimitationW`.
- **Declare what the limit acts on — exactly one of two.** `FeedInLimitation` means `feedInLimitW` caps the export at the grid connection point (`0` blocks feed-in, PV still covers the house). `PowerLimitation` means it caps the inverter's own output (e.g. SunSpec `WMaxLimPct`); a sender then follows the meter itself and never sends a flat `0`. If in doubt, declare `PowerLimitation`. Also declare the appliance feature `LimitPowerProduction` — energy managers only steer inverters that have it. The base class checks this on the first `SetInverterFeedInLimitV1` per appliance and logs a warning when it is not met (`checkInverterFeedInLimitContract(appliance)` runs the same check).
- **Publish helpers:**
  - `publishInverterValuesUpdate(applianceId, data)` — DC strings, AC voltages, total PV power, operating state.
  - `publishGridStatusUpdate(applianceId, data)` — grid outage detection: reports `EnyoGridStatusEnum.OnGrid` / `OffGrid` (plus optional `sinceIso` and `backupPowerActive`) as a `GridStatusUpdateV1` message. Only for inverters declaring `EnyoInverterApplianceAvailableFeaturesEnum.GridOutageDetection`; publish on every status change and once on startup.

### AirConditioningIntegrationEnergyApp

Drives an air-conditioning unit. Starts and stops heating or cooling modes.

- **Subscribed commands:** `StartAirConditioningV1`, `StopAirConditioningV1`, `SetAirConditioningTargetTemperatureV1`, `GridOperatorPowerLimitationV1` (broadcast)
- **Implement:** `handleStartAirConditioning` (mode is `Heating` or `Cooling`), `handleStopAirConditioning`, `handleGridOperatorPowerLimitation`. Start and stop may carry a `roomIndex` for a unit serving several rooms; absent means the whole unit.
- **Override** `handleSetAirConditioningTargetTemperature` **and** declare the appliance feature `TemperatureControllable` when the unit can take a setpoint — the feature is how the energy manager learns it may send `SetAirConditioningTargetTemperatureV1`, which is how it boosts (pre-heats / pre-cools) and restores the customer's setpoint. Without the feature the energy manager only starts and stops the unit. The default handler answers `NotSupported`.
- **Publish helpers:**
  - `publishAirConditioningValues(applianceId, values)` — current operation mode and electrical consumption.
  - `publishAirConditioningTemperatures(applianceId, data)` — current and target temperatures per room.

### EnergyManagerEnergyApp

`EnergyManagerEnergyApp` is the **counterpart** to the device integrations: instead of receiving commands, it produces forecasts. It is the recommended entry point when your app needs **multiple forecasters** wired together — it lazily creates each forecaster on first request, caches it, and disposes them all on shutdown.

**Constructor**

```typescript
new EnergyManagerEnergyApp({
    source: EnyoSourceEnum.Device,
    forecastConfig?: ForecastConfig,   // applied to every forecaster unless overridden per call
    autoStopOnShutdown?: boolean,      // default true
});
```

**Lazy forecaster factories** — each returns a ready-to-use forecaster (history loaded, live listeners attached):

- `getPvProductionForecast(applianceId, config?)`
- `getBatteryForecast(applianceId, config?)`
- `getHomeConsumptionForecast(config?)` — system-wide, no appliance ID
- `getEvChargingForecast(applianceId, config?)`
- `getHeatpumpConsumptionForecast(applianceId, config?)`
- `getHeatpumpDhwTemperatureForecast(applianceId, config?)`
- `getAirConditioningConsumptionForecast(applianceId, config?)`
- `getAirConditioningRoomTemperatureForecast(applianceId, config?)`

**Lifecycle**

- `stop(): void` — disposes every cached forecaster.

```typescript
const manager = new EnergyManagerEnergyApp({ source: EnyoSourceEnum.Device });

const pv = await manager.getPvProductionForecast('inverter-1');
const battery = await manager.getBatteryForecast('battery-1');

const pvForecast = pv.getForecast();
const batteryForecast = battery.getForecast();
```

## Forecasting

The forecasting module provides 24-hour predictions across the energy domains the SDK already understands (PV, battery, home consumption, EV charging, heatpump consumption, DHW temperature, air conditioning consumption, air conditioning room temperature). Every forecaster follows the same lifecycle and shares the same configuration shape, so once you've used one you've used them all.

### ✨ Common pattern

1. Construct the forecaster with the SDK app, the appliance ID (where applicable), and an optional `ForecastConfig`.
2. `await initialize()` — pulls historical timeseries and subscribes to live data-bus updates.
3. Call `getForecast()` whenever you need a fresh prediction (cheap; uses in-memory state).
4. Optionally call `publishForecast()` to manually push to the data bus (or rely on auto-publish).
5. `dispose()` to release listeners on shutdown.

All forecasters compute **same-weekday recency-weighted averages** at 15-minute resolution and optionally smooth the first ~2 hours toward recent actuals. `PvProductionForecast` is the exception — sun position is weekday-independent, so it weights all days equally.

### ForecastConfig

The shared configuration applied to every forecaster.

| Field | Type | Default | Purpose |
|---|---|---|---|
| `historyDays` | `number` | `7` | Lookback window for historical timeseries. |
| `resolution` | `'1m' \| '15m'` | `'15m'` | Slot granularity for both history and forecast. |
| `horizonHours` | `number` | `24` | How far ahead to forecast. |
| `alignToRecentActuals` | `boolean` | `true` | Smoothly join the first ~2 forecast hours to recent observations. |
| `publishToBus` | `boolean` | `true` | Auto-publish to the data bus on every refresh. |

> **Per-forecaster overrides:** `PvProductionForecast` defaults to **4 days** (sun-driven, recency matters most). `BatteryForecast`, `EvChargingForecast`, and `HomeConsumptionForecast` default to **14 days** (strongly weekday-cyclic).

All forecasters return a `BaseForecast<D>`-shaped object:

```typescript
{
    generatedAtIso: string;      // ISO timestamp of computation
    data: {
        resolution: '1m' | '15m';
        entries: Array<{ startIso: string; /* per-class fields */ }>;
    };
}
```

### PvProductionForecast

Forecasts the AC power output of a single PV inverter.

```typescript
new PvProductionForecast(app, applianceId, { source: EnyoSourceEnum.Device, config? });
```

- **Output per slot:** `{ powerW: number; powerWh: number }`
- **History default:** 4 days, all-day weighting.
- **Live source:** `InverterValuesUpdateV1`.

### BatteryForecast

Forecasts state-of-charge (and derived stored energy) for a single battery.

```typescript
new BatteryForecast(app, applianceId, {
    source: EnyoSourceEnum.Device,
    config?: { ratedCapacityWh?: number, ...ForecastConfig }
});
```

- **Output per slot:** `{ socPercent: number; capacityWh: number }` (SoC clamped to `[0, 100]`).
- **History default:** 14 days.
- **Notable config:** `ratedCapacityWh` is auto-loaded from the appliance metadata if omitted.
- **Live source:** `BatteryValuesUpdateV1`.

### HomeConsumptionForecast

Forecasts total household electrical consumption — system-wide, no appliance ID.

```typescript
new HomeConsumptionForecast(app, { source: EnyoSourceEnum.Device, config? });
```

- **Output per slot:** `{ powerW: number; powerWh: number }`
- **History default:** 14 days (household routines are strongly weekday-cyclic).
- **Live source:** `AggregatedStateUpdateV1`.

### EvChargingForecast

Forecasts EV charging power for a single charger.

```typescript
new EvChargingForecast(app, applianceId, { source: EnyoSourceEnum.Device, config? });
```

- **Output per slot:** `{ powerW: number; powerWh: number }`
- **History default:** 14 days.
- **Live source:** `ChargingMeterValuesUpdateV1`.

### HeatpumpConsumptionForecast

Forecasts the electrical consumption of a heatpump (heating + cooling combined).

```typescript
new HeatpumpConsumptionForecast(app, applianceId, { source: EnyoSourceEnum.Device, config? });
```

- **Output per slot:** `{ powerW: number; powerWh: number }`
- **History default:** 7 days.
- **Live source:** `HeatpumpValuesUpdateV1`.
- **Note:** does not adjust for forecasted weather; layer COP-based correction on top if you need that.

### HeatpumpDhwTemperatureForecast

Forecasts the temperature of a heatpump's domestic-hot-water tank.

```typescript
new HeatpumpDhwTemperatureForecast(app, applianceId, {
    source: EnyoSourceEnum.Device,
    config?: { dhwTankIndex?: number, ...ForecastConfig }
});
```

- **Output per slot:** `{ temperatureC: number }` (rounded to 0.1 °C).
- **History default:** 7 days.
- **Notable config:** `dhwTankIndex` selects a specific tank (zero-based); omit to average across all tanks.
- **Live source:** heatpump temperature timeseries / live updates.

### AirConditioningConsumptionForecast

Forecasts the electrical consumption of an air conditioning appliance (cooling + heating combined).

```typescript
new AirConditioningConsumptionForecast(app, applianceId, { source: EnyoSourceEnum.Device, config? });
```

- **Output per slot:** `{ powerW: number; powerWh: number }`
- **History default:** 14 days — AC load is weather-driven and bursty, so a wider window than the heatpump's 7 days gives a more stable per-slot profile.
- **Live source:** `AirConditioningValuesUpdateV1`.
- **Note:** `powerW` is optional on that message; updates without a power reading are ignored rather than counted as `0 W`, so an appliance that only reports its operation mode does not drag the forecast towards zero.
- **Note:** like the heatpump forecaster, it does not adjust for forecasted weather; layer a correction on top if you need that.

### AirConditioningRoomTemperatureForecast

Forecasts the room temperature served by an air conditioning appliance — the input you need to plan pre-cooling on forecasted PV surplus.

```typescript
new AirConditioningRoomTemperatureForecast(app, applianceId, {
    source: EnyoSourceEnum.Device,
    config?: { roomIndex?: number, ...ForecastConfig }
});
```

- **Output per slot:** `{ temperatureC: number }` (rounded to 0.1 °C).
- **History default:** 7 days.
- **Notable config:** `roomIndex` selects a specific room (zero-based); omit to average across all rooms. When set, it is echoed back on the published message's `data.roomIndex`.
- **Live source:** `AirConditioningTemperaturesUpdateV1`.

### 🚀 Common usage example

```typescript
import {
    PvProductionForecast,
    BatteryForecast,
    EnyoSourceEnum,
} from '@enyo-energy/energy-app-sdk';

const pv = new PvProductionForecast(energyApp, 'inverter-1', {
    source: EnyoSourceEnum.Device,
});
const battery = new BatteryForecast(energyApp, 'battery-1', {
    source: EnyoSourceEnum.Device,
    config: { ratedCapacityWh: 10_000 },
});

await Promise.all([pv.initialize(), battery.initialize()]);

energyApp.useInterval().createInterval('5m', () => {
    const pvNext24h = pv.getForecast();
    const batteryNext24h = battery.getForecast();
    runDispatch(pvNext24h, batteryNext24h);
});

energyApp.onShutdown(async () => {
    pv.dispose();
    battery.dispose();
});
```

> **Tip:** if your app needs more than one forecaster, prefer [`EnergyManagerEnergyApp`](#energymanagerenergyapp) — it manages construction, caching, and disposal for you.

## Appliance Energy-Manager Forecast

The [Forecasting](#forecasting) module above predicts what an appliance will **do** based on history. The Appliance Energy-Manager Forecast package goes the other way: it lets an energy-manager app declare what it **intends to command** each appliance to do over the upcoming horizon, plus the temperature trajectories its commands are expected to produce. Six appliance families are supported today — chargers, batteries, heatpumps, heating rods, smart plugs, and air conditioning units — and the heatpump payload can carry any combination of DHW boost, room pre-heating, buffer-tank boost, and a relative power-announcement schedule in one call.

How the runtime fans these forecasts out to subscribers (data bus, RPC, …) is an internal implementation detail of the SDK runtime — apps just call `publish*` and the SDK takes care of the rest.

**Required permission:** `EnergyManager`.

### `useApplianceEnergyManagerForecast(): EnergyAppApplianceEnergyManagerForecast`

```typescript
const forecasts = energyApp.useApplianceEnergyManagerForecast();
```

| Method | Purpose |
|---|---|
| `publishChargerForecast(applianceId, forecast: ChargerForecast)` | Publish the planned phase / power schedule for a charger. |
| `publishBatteryForecast(applianceId, forecast: BatteryCommandForecast)` | Publish the planned charge / discharge / auto cadence for a battery. |
| `publishHeatpumpForecast(applianceId, forecast: HeatpumpForecast)` | Publish any combination of DHW boost / room pre-heating / buffer-tank boost / power-announcement schedule for a heatpump. |
| `publishHeatingRodForecast(applianceId, forecast: HeatingRodForecast)` | Publish the planned target temperature / heating / available-power schedule for a heating rod. |
| `publishSmartPlugForecast(applianceId, forecast: SmartPlugForecast)` | Publish the planned on/off schedule for a smart plug, including the trigger type behind each slot. |
| `publishAirConditioningForecast(applianceId, forecast: AirConditioningForecast)` | Publish the planned mode / target-temperature / available-power schedule for an air conditioning unit. |

Every call validates the payload first and rejects with `ApplianceCommandForecastValidationError` if any invariant is broken — `publish*` never goes through the runtime with malformed data.

Every forecast also accepts shared optional metadata via [`ApplianceForecastMetadata`](#validators):

- `generatedAtIso?: string` — ISO 8601 generation timestamp. Stamped by the runtime when omitted.
- `reason?: string` — free-form note (e.g. `"follow PV peak"`, `"§14a DR event"`).
- `estimatedSavings?: ApplianceForecastEstimatedSavings` — see below.

```typescript
interface ApplianceForecastEstimatedSavings {
    costSavings: number;            // positive = savings, negative = extra cost (in `currency`)
    currency: string;               // ISO 4217 code
    co2SavingsGrams?: number;
    selfConsumptionGainWh?: number;
    note?: string;                  // e.g. "vs. flat-tariff baseline"
}
```

### ChargerForecast

Relative phase / power schedule that mirrors an OCPP TxProfile but adds explicit `numberOfPhases` (1 / 2 / 3).

```typescript
import { ChargerForecast } from '@enyo-energy/energy-app-sdk';

const forecast: ChargerForecast = {
    relativeSchedule: [
        // Right now: 11 kW across three phases
        { seconds: 0,    powerW: 11_000, numberOfPhases: 3 },
        // In 30 minutes: derate to 3.7 kW on one phase
        { seconds: 1800, powerW:  3_700, numberOfPhases: 1 },
        // In one hour: pause
        { seconds: 3600, powerW:  0                       },
    ],
    estimatedSavings: { costSavings: 0.42, currency: 'EUR', co2SavingsGrams: 120 },
    reason: 'follow PV peak',
};

await forecasts.publishChargerForecast('charger-1', forecast);
```

Per-entry invariants:

- `seconds`: finite, non-negative; first entry `= 0`; subsequent entries strictly increasing.
- `powerW`: finite, non-negative (`0` means "pause").
- `numberOfPhases`: optional; if set, must be `1`, `2`, or `3`.
- `priceCtPerKwh`: optional; finite — **may be negative**, since a negative-price hour is exactly when a plan wants to charge. It is the expected grid price for that slot, so each planned window can explain itself („02:00 – 03:40 · 14 ct") instead of a consumer re-joining the schedule against a price stream and rounding the boundaries differently. `estimatedSavings` stays what it was: one figure for the plan as a whole.

Two charger facts belong on the appliance rather than on a forecast, and `EnyoChargerApplianceMetadata` now states them alongside `maxChargingPowerKw`:

- `minChargingPowerKw` — the lowest power a session can be held at (typically ≈ 1.4 kW at 6 A on one phase). Below it a plan can only pause, not trickle; the EMS must not issue a non-zero setpoint under it.
- `phaseSwitchThresholdKw` — the surplus at which the EMS switches this charger to three phases (typically ≈ 4.1 kW). Absent on chargers that cannot switch.

Both are for marking on the same power scale a consumer already draws from `maxChargingPowerKw`, instead of hard-coding thresholds only the EMS knows.

**DC chargers.** A DC charger (CCS, CHAdeMO) declares the `DcCharging` feature in `availableFeatures`. The EMS
controls it by power in watts, not by current per phase. These fields apply:
- `minChargingPowerKw`: the DC minimum, often several kW.
- `maxChargingPowerKw`: the maximum power.
- `powerStepW`: the granularity of power setpoints, e.g. `500` for 0.5 kW steps. Omit it when the charger accepts
  any watt value.

The current- and phase-based fields (`minChargingCurrentAmpere`, `ampereStep`, `availablePhases`, phase switching)
do not apply to DC chargers.

```typescript
charger: {
    availableFeatures: [EnyoChargerApplianceAvailableFeaturesEnum.DcCharging, EnyoChargerApplianceAvailableFeaturesEnum.PowerLimitation],
    minChargingPowerKw: 5,
    maxChargingPowerKw: 22,
    powerStepW: 500,
    // status, authorizationMode, ...
}
```

### BatteryCommandForecast

A discriminated union on `mode`:

- `mode: 'auto'` — hand the battery back to its own logic over the horizon; no schedule. May carry an optional `reason` (`EnyoDataBusCommandReason`) saying **why** nothing is prescribed — e.g. `PriceSpreadTooSmall` when trading would not pay. Set it only when every Auto slot of the horizon shares the same reason; when they differ, leave it out rather than guess. Without it, an empty Auto forecast tends to read as "no forecast".
- `mode: 'schedule'` — follow `relativeSchedule`, a list of `{seconds, direction, powerW}` setpoints, where `direction` is `charge`, `discharge` or `idle`.

The type is named `BatteryCommandForecast` to make the distinction with the existing [`BatteryForecast`](#batteryforecast) class (which forecasts state-of-charge from history) explicit.

```typescript
import {
    ApplianceForecastResolutionEnum,
    BatteryCommandForecast,
    BatteryCommandForecastDirectionEnum,
    BatteryCommandForecastModeEnum,
    EnyoCurrencyEnum,
    EnyoDataBusCommandReasonCategoryEnum,
    EnyoDataBusCommandReasonTypeEnum,
} from '@enyo-energy/energy-app-sdk';

// A planned cadence:
const scheduled: BatteryCommandForecast = {
    resolution: ApplianceForecastResolutionEnum.FifteenMinutes,
    mode: BatteryCommandForecastModeEnum.Schedule,
    relativeSchedule: [
        { seconds: 0,    direction: BatteryCommandForecastDirectionEnum.Charge,    powerW: 3000 },
        { seconds: 1800, direction: BatteryCommandForecastDirectionEnum.Discharge, powerW: 2500 },
        { seconds: 3600, direction: BatteryCommandForecastDirectionEnum.Idle,      powerW: 0    },
    ],
    estimatedSavings: { costSavings: 0.18, currency: 'EUR' },
};
await forecasts.publishBatteryForecast('battery-1', scheduled);

// Nothing planned, and why:
const auto: BatteryCommandForecast = {
    resolution: ApplianceForecastResolutionEnum.FifteenMinutes,
    mode: BatteryCommandForecastModeEnum.Auto,
    reason: {
        type: EnyoDataBusCommandReasonTypeEnum.PriceSpreadTooSmall,
        category: EnyoDataBusCommandReasonCategoryEnum.EnergyPrice,
        electricityPricePerKwh: 0.352,
        currency: EnyoCurrencyEnum.EUR,
        context: { arbitrage: { buyPricePerKwh: 0.352, breakEvenPricePerKwh: 0.527, sellPricePerKwh: 0.429, roundTripEfficiency: 0.757 } },
    },
};
await forecasts.publishBatteryForecast('battery-1', auto);
```

Invariants:

- `mode: 'auto'` must not carry a `relativeSchedule`. A `reason` must have a valid `type`; its `context.arbitrage` prices must be EUR/kWh within a plausible band (a ct value such as `35.2` is rejected), `roundTripEfficiency` must lie in (0, 1], and each window's start must lie before its end.
- `seconds`: finite, non-negative; first entry `= 0`; strictly increasing; a multiple of the `resolution` step.
- `direction`: one of `charge` / `discharge` / `idle`. `idle` hands the slot to the battery's own logic — to block charging or discharging, use that direction with `powerW = 0` instead.
- `powerW`: finite, non-negative. **MUST be `0` when `direction === 'idle'`.**

### HeatpumpForecast

The heatpump payload can carry any combination of the four supported command families in one call — at least one must be present and non-empty. Each command family also accepts its own forecasted temperature trajectory so subscribers can reason about the plan and its expected outcome together.

```typescript
import { HeatpumpForecast } from '@enyo-energy/energy-app-sdk';

const forecast: HeatpumpForecast = {
    // ----- DHW boost -----
    dhwBoosts: [
        { startIso: '2026-06-10T13:00:00.000Z', endIso: '2026-06-10T15:00:00.000Z', targetTemperatureC: 60 },
    ],
    dhwTemperatureForecast: [
        { timestampIso: '2026-06-10T12:00:00.000Z', temperatureC: 48 },
        { timestampIso: '2026-06-10T13:00:00.000Z', temperatureC: 52 },
        { timestampIso: '2026-06-10T15:00:00.000Z', temperatureC: 60 },
    ],

    // ----- Room pre-heating (per heating circuit) -----
    roomPreHeatings: [
        { startIso: '2026-06-10T05:00:00.000Z', endIso: '2026-06-10T07:00:00.000Z', targetTemperatureC: 22, circuitIndex: 0 },
    ],
    roomTemperatureForecast: [
        { timestampIso: '2026-06-10T05:00:00.000Z', temperatureC: 19 },
        { timestampIso: '2026-06-10T07:00:00.000Z', temperatureC: 22 },
    ],

    // ----- Buffer-tank boost -----
    bufferTankBoosts: [
        { startIso: '2026-06-10T13:00:00.000Z', endIso: '2026-06-10T14:00:00.000Z', targetTemperatureC: 55 },
    ],
    bufferTankTemperatureForecast: [
        { timestampIso: '2026-06-10T13:00:00.000Z', temperatureC: 45 },
        { timestampIso: '2026-06-10T14:00:00.000Z', temperatureC: 55 },
    ],

    // ----- Power-announcement schedule (relative) -----
    powerAnnouncementSchedule: [
        { seconds: 0,    powerW: 1500 },
        { seconds: 1800, powerW: 3000 },
        { seconds: 3600, powerW: 0    },
    ],

    estimatedSavings: { costSavings: 1.05, currency: 'EUR', co2SavingsGrams: 320 },
    reason: 'soak PV during 13–15h window',
};

await forecasts.publishHeatpumpForecast('heatpump-1', forecast);
```

Per-family invariants:

- **`dhwBoosts` / `bufferTankBoosts`** — each window must satisfy `startIso < endIso`, sorted ascending and non-overlapping, `targetTemperatureC ∈ [0, 100]`.
- **`roomPreHeatings`** — same shape as the boost windows but `targetTemperatureC ∈ [0, 40]`. Non-overlap is enforced **per `circuitIndex`** so different heating circuits can pre-heat in parallel.
- **`powerAnnouncementSchedule`** — relative schedule (seconds-since-effective), first entry at `seconds = 0`, strictly increasing thereafter; per-entry `powerW` finite and non-negative.
- **Temperature trajectories** — strictly increasing `timestampIso`; `temperatureC ∈ [−50, 150]`.

### HeatingRodForecast

A **single** relative schedule whose entries pack every per-slot decision at once: the forecasted target temperature, whether the rod is planned to heat, and the announced available power. One entry per slot keeps the temperature trajectory and the heating decisions aligned by construction.

```typescript
import {
    ApplianceForecastResolutionEnum,
    HeatingRodForecast,
} from '@enyo-energy/energy-app-sdk';

const forecast: HeatingRodForecast = {
    resolution: ApplianceForecastResolutionEnum.FifteenMinutes,
    relativeSchedule: [
        { seconds: 0,    powerW: 2000, temperatureC: 48, heatingActive: true,  availablePowerActive: true  },
        { seconds: 900,  powerW: 3000, temperatureC: 55, heatingActive: true,  availablePowerActive: true  },
        { seconds: 1800, powerW: 0,    temperatureC: 60, heatingActive: false                              },
    ],
    estimatedSavings: { costSavings: 0.27, currency: 'EUR' },
};

await forecasts.publishHeatingRodForecast('heating-rod-1', forecast);
```

Per-entry invariants:

- `seconds`: finite, non-negative; first entry `= 0`; consecutive entries spaced by exactly `resolution` (60s / 900s).
- `powerW`: optional; finite and non-negative when present. It is the power the energy manager makes **available** — the rod may consume less.
- `temperatureC`: optional; `∈ [−50, 150]`.
- `heatingActive` / `availablePowerActive`: optional and independent of each other — both may be `true` for the same slot.

### SmartPlugForecast

A smart plug is a pure on/off load, so its forecast is a **single** relative schedule of planned switching slots. Every entry carries the planned relay `state` **plus the trigger that motivates it** — the same trigger vocabulary the user composes automations from ([`EnyoAutomationTriggerTypeEnum`](#-the-model)) — and the id of the automation the decision came from. A consumer can therefore render *"off until 13:00, then on for two hours because PV surplus is above 2000 W"* without re-deriving the reasoning.

```typescript
import {
    ApplianceForecastResolutionEnum,
    EnyoAutomationTriggerTypeEnum,
    EnyoSmartPlugApplianceStateEnum,
    SmartPlugForecast,
} from '@enyo-energy/energy-app-sdk';

const forecast: SmartPlugForecast = {
    resolution: ApplianceForecastResolutionEnum.FifteenMinutes,
    // Optional: which socket of a multi-channel plug this plan is for.
    channelIndex: 0,
    relativeSchedule: [
        // Right now: off — surplus is still below the user's threshold.
        { seconds: 0,    state: EnyoSmartPlugApplianceStateEnum.Off },
        // In 15 minutes: on, because PV surplus is forecasted above the threshold.
        {
            seconds: 900,
            state: EnyoSmartPlugApplianceStateEnum.On,
            triggerType: EnyoAutomationTriggerTypeEnum.PvSurplusThreshold,
            automationId: 'pool-pump-on-surplus',
            powerW: 1200,
        },
        // In 30 minutes: still on — only to honour the 10-minute minimum runtime.
        {
            seconds: 1800,
            state: EnyoSmartPlugApplianceStateEnum.On,
            triggerType: EnyoAutomationTriggerTypeEnum.PvSurplusThreshold,
            automationId: 'pool-pump-on-surplus',
            powerW: 1200,
            minDurationHold: true,
        },
    ],
    estimatedSavings: { costSavings: 0.12, currency: 'EUR' },
};

await forecasts.publishSmartPlugForecast('smart-plug-1', forecast);
```

Per-entry invariants:

- `seconds`: finite, non-negative; first entry `= 0`; consecutive entries spaced by exactly `resolution` (60s / 900s).
- `state`: **required** on every entry — `On` or `Off`. Unlike the modulating appliances there is no "carry the previous value" fallback for the relay itself.
- `triggerType`: optional; must be a member of `EnyoAutomationTriggerTypeEnum` (`pv-surplus-threshold`, `pv-surplus-below-threshold`, `below-price-limit`, `cheapest-share-of-day`, `schedule`). Explanatory metadata only — the authoritative command for the slot is `state`.
- `automationId`: optional non-empty string — *which* configured rule produced the slot (`triggerType` says what *kind* of condition drives it).
- `powerW`: optional; finite and non-negative — the expected draw of the connected load while `On`. Omit it rather than sending `0` for an `On` slot whose consumption is unknown.
- `minDurationHold`: optional boolean — `true` marks a "tail" slot kept on only to honour the automation's `minDurationMinutes`.

Forecast-level `channelIndex` is optional and must be a non-negative integer.

### AirConditioningForecast

A **single** relative schedule whose entries pack the planned operating mode, the optimization mode the plan was built for, the target and forecasted room temperatures, and the available-power announcement. Multi-split units are forecasted **one room at a time** — set `roomIndex` to the room index reported on the appliance metadata and publish one forecast per room.

```typescript
import {
    AirConditioningForecast,
    ApplianceForecastResolutionEnum,
    EnyoAirConditioningApplianceModeEnum,
    EnyoAirConditioningOptimizationModeEnum,
} from '@enyo-energy/energy-app-sdk';

const forecast: AirConditioningForecast = {
    resolution: ApplianceForecastResolutionEnum.FifteenMinutes,
    roomIndex: 0,
    relativeSchedule: [
        // Right now: pre-cool the living room on PV surplus.
        {
            seconds: 0,
            powerW: 1500,
            mode: EnyoAirConditioningApplianceModeEnum.Cooling,
            optimizationMode: EnyoAirConditioningOptimizationModeEnum.PvSurplus,
            targetTemperatureC: 22,
            roomTemperatureC: 26,
            availablePowerActive: true,
        },
        // In 15 minutes: target reached, coast.
        {
            seconds: 900,
            powerW: 0,
            mode: EnyoAirConditioningApplianceModeEnum.Idle,
            roomTemperatureC: 22,
        },
    ],
    estimatedSavings: { costSavings: 0.48, currency: 'EUR', co2SavingsGrams: 140 },
};

await forecasts.publishAirConditioningForecast('air-conditioning-1', forecast);
```

Per-entry invariants:

- `seconds`: finite, non-negative; first entry `= 0`; consecutive entries spaced by exactly `resolution` (60s / 900s).
- `powerW`: optional; finite and non-negative — the power the energy manager makes **available**; the unit may consume less.
- `mode`: optional; `Idle` / `Cooling` / `Heating`.
- `optimizationMode`: optional; `PvSurplus` / `Boost`. Independent of `mode`.
- `targetTemperatureC` / `roomTemperatureC`: optional; `∈ [−50, 150]`.
- `availablePowerActive`: optional boolean; independent of `mode`.

Forecast-level `roomIndex` is optional and must be a non-negative integer.

### Validators

The validators that `publish*` runs internally are exported as standalone pure functions so apps can validate forecasts while building them — for instance, to surface user-facing errors in a planning UI before holding the forecast in state.

```typescript
import {
    validateChargerForecast,
    validateBatteryCommandForecast,
    validateHeatpumpForecast,
    validateHeatingRodForecast,
    validateSmartPlugForecast,
    validateAirConditioningForecast,
    ApplianceCommandForecastValidationError,
} from '@enyo-energy/energy-app-sdk';

try {
    validateHeatpumpForecast(forecast);
} catch (error) {
    if (error instanceof ApplianceCommandForecastValidationError) {
        // surface error.message — it names the offending field / index
    }
}
```

Granular helpers are exported alongside the top-level validators: `validateChargerSchedule`, `validateBatterySchedule`, `validateDhwBoostWindows`, `validateRoomPreHeatingWindows`, `validateBufferTankBoostWindows`, `validatePowerAnnouncementSchedule`, `validateTemperatureForecast`, `validateHeatingRodSchedule`, `validateHeatingRodScheduleEntry`, `validateSmartPlugSchedule`, `validateSmartPlugScheduleEntry`, `validateAirConditioningSchedule`, `validateAirConditioningScheduleEntry`.

## Automations

Automations let the end-user wire up simple **"when a trigger is active, do one or more actions"** rules — for example *"when PV surplus is above 2000 W, switch my pool pump for at least 10 minutes."* They are composed by the user in the platform UI from building blocks that energy apps contribute:

- An **Energy Manager app** *registers the trigger types* it can evaluate and publishes the live trigger state (and, optionally, a forecast).
- A **regular energy app** (e.g. a Shelly smart-plug integration) *declares which of its appliances can be an action target* and *executes the switching* when the trigger fires.
- The **user** creates the concrete automation in the app; energy apps only **read and observe** automations through the SDK — there is no `create()` on the SDK (authoring lives in the platform).

Access the API via `useAutomations()`:

```typescript
const automations = sdk.useAutomations();
```

### 🧩 The model

An `EnyoAutomation` is `{ id, name, enabled, trigger, actions[] }`. The pieces:

| Concept | Type | Values / fields |
| --- | --- | --- |
| **Trigger — PV surplus above** | `EnyoAutomationTriggerTypeEnum.PvSurplusThreshold` | `{ thresholdW }` (activate above, deactivate below) |
| **Trigger — PV surplus below** | `EnyoAutomationTriggerTypeEnum.PvSurplusBelowThreshold` | `{ thresholdW }` — the inverse: active while surplus stays below, deactivates (turns the target **off**) as soon as `surplusW >= thresholdW` |
| **Trigger — below price limit** | `EnyoAutomationTriggerTypeEnum.BelowPriceLimit` | `{ limitPerKwh, currency? }` — active while the current **full gross** price per kWh (incl. taxes, grid fees and all other components) is strictly below the limit; negative limits are allowed |
| **Trigger — cheapest share of day** | `EnyoAutomationTriggerTypeEnum.CheapestShareOfDay` | `{ sharePercent }` — active during the cheapest `sharePercent` % of the day's price intervals (e.g. `25` for the cheapest 25 %); integer `1…100` |
| **Trigger — schedule ("Zeitplan")** | `EnyoAutomationTriggerTypeEnum.Schedule` | `{ windows[], timezone? }` — each window is `{ startTimeOfDay, endTimeOfDay, daysOfWeek? }` in local `HH:mm` (`0` = Sunday … `6` = Saturday, omit for every day); windows may wrap past midnight and may overlap — the trigger is active while **any** window covers the current time |
| **Action — smart plug** | `EnyoAutomationActionTypeEnum.SmartPlugSwitch` | `{ applianceId, minDurationMinutes }` — `minDurationMinutes` is `1…360`: whole minutes up to `5` (so a **1-minute** runtime is supported), multiples of `5` above that |
| **Action — MQTT** | `EnyoAutomationActionTypeEnum.Mqtt` | `{ topic, payloadTemplate, updateChargingPvSurplus, publishOptions? }` |
| **Scheduling** | `EnyoAutomationSchedulingModeEnum` | `Mandatory` (run exactly while active) or `Flexible` (Energy Manager may choose whether/when within the active window) |
| **Target kind** | `EnyoAutomationTargetKindEnum` | `Load` (consumes power — counts in the energy balance) or `Signal` (control signal only) |

The **MQTT** `payloadTemplate` is JSON that may embed the placeholders in `EnyoAutomationMqttPlaceholderEnum` — `{{state}}` (`on`/`off`), `{{surplusW}}`, `{{pricePerKwh}}`, `{{timestampIso}}`, `{{automationId}}` — which the platform substitutes before publishing.

Two things travel over the **data bus** vs. the **API**:

- **Trigger state** is the data-bus message `AutomationTriggerV1` (`EnyoDataBusAutomationTriggerV1`): `{ automationId, data: { active, trigger } }`, where `trigger` is the per-type `EnyoAutomationTriggerData` (PV surplus: `{ triggerType, surplusW, thresholdW }`; below-price-limit: `{ triggerType, pricePerKwh, limitPerKwh, currency }`; cheapest-share-of-day: `{ triggerType, pricePerKwh, sharePercent, thresholdPricePerKwh, currency }`; schedule: `{ triggerType, windowIndex?, windowStartIso?, windowEndIso? }`).
- The **forecast** is a method — `publishAutomationForecast()` — not a data-bus message.

### ⚡ Guide: Energy Manager apps

Requires the **`EnergyManager`** permission (to register triggers / publish forecasts) and **`SendDataBusValues`** (to emit the trigger message).

**1. Register the trigger type once, at startup.** Registration is by enum value only — all user-facing wording is handled by the UI.

```typescript
import {EnergyApp, EnyoAutomationTriggerTypeEnum} from '@enyo-energy/energy-app-sdk';

const sdk = new EnergyApp();
const automations = sdk.useAutomations();

sdk.register(async () => {
    await automations.registerTrigger(EnyoAutomationTriggerTypeEnum.PvSurplusThreshold);
});
```

**2. Evaluate the condition and publish trigger state.** Watch the aggregated PV surplus and, for every automation that uses your trigger, publish an `AutomationTriggerV1` message whenever it crosses the user-configured `thresholdW`.

Message-type identifiers are the `EnyoDataBusMessageEnum` values passed as strings, the same convention used everywhere else in the data-bus API.

```typescript
import {EnyoAutomationTriggerTypeEnum} from '@enyo-energy/energy-app-sdk';

const dataBus = sdk.useDataBus();

dataBus.listenForMessages(['AggregatedStateUpdateV1'], (message: any) => {
    // gridFeedInW is the surplus fed to the grid (or derive from -gridPowerW when negative)
    const surplusW = message.data?.gridFeedInW ?? 0;

    for (const automation of currentAutomations) {
        if (automation.trigger.type !== EnyoAutomationTriggerTypeEnum.PvSurplusThreshold) continue;
        const thresholdW = automation.trigger.thresholdW;
        const active = surplusW > thresholdW;

        dataBus.sendMessage([{
            type: 'message',
            message: 'AutomationTriggerV1',
            automationId: automation.id,
            data: {
                active,
                trigger: {
                    triggerType: EnyoAutomationTriggerTypeEnum.PvSurplusThreshold,
                    surplusW,
                    thresholdW,
                },
            },
        }]);
    }
});
```

> Debounce/hysteresis (e.g. only emit on a real transition, add a deactivate margin) is the Energy Manager's responsibility — send a message when the `active` state actually changes, not on every tick.

**3. (Optional) Publish a forecast.** Combine your PV-surplus forecast with each automation's threshold to predict the windows where the trigger will be active, so the system can plan ahead. The forecast marks occupied windows only (no watts).

```typescript
await automations.publishAutomationForecast({
    automationId: 'pool-pump',
    resolution: '15m',
    entries: [
        { timestampIso: '2026-07-04T10:00:00.000Z', active: true, mandatory: false, hasLoad: true },
        { timestampIso: '2026-07-04T10:15:00.000Z', active: true, mandatory: false, hasLoad: true },
        { timestampIso: '2026-07-04T10:30:00.000Z', active: false },
    ],
});
```

### 🔌 Guide: regular energy apps (smart plugs like Shelly)

Requires the **`Automation`** permission (to read/observe automations) plus whatever your device needs to switch (e.g. network device access, Modbus, or `RestrictedInternetAccess` for a Shelly HTTP call).

**1. Advertise which appliances can be an action target.** When you register (or update) an appliance, set `supportedAutomationActions`. The automation UI then offers this appliance only for the action types it lists. A three-channel Shelly registers three `SmartPlug` appliances, one per channel.

```typescript
import {EnyoApplianceTypeEnum, EnyoAutomationActionTypeEnum} from '@enyo-energy/energy-app-sdk';

await sdk.useAppliances().save(
    {
        name: [{language: 'en', name: 'Pool pump'}],
        type: EnyoApplianceTypeEnum.SmartPlug,
        networkDeviceIds: [shellyDeviceId],
        supportedAutomationActions: [EnyoAutomationActionTypeEnum.SmartPlugSwitch],
    },
    'shelly-pool-ch0',
);
```

**2. Learn which automations target your appliances.** Fetch on startup and keep in sync with the listeners. Each listener returns an id you can pass to `removeListener()`.

```typescript
const automations = sdk.useAutomations();

let mine = (await automations.list()).filter(hasSmartPlugActionForMyAppliances);

automations.listenForAutomationCreated((a) => { /* add if it targets my appliance */ });
automations.listenForAutomationUpdated((a) => { /* replace */ });
automations.listenForAutomationRemoved((automationId) => { /* drop + switch off */ });
```

**3. Switch on the trigger message.** Subscribe to `AutomationTriggerV1`, resolve the automation's `SmartPlugSwitch` action to one of your appliances, and drive the relay. Honor `minDurationMinutes` locally (keep it on for at least that long after switching on).

```typescript
import {EnyoAutomationActionTypeEnum} from '@enyo-energy/energy-app-sdk';

sdk.useDataBus().listenForMessages(['AutomationTriggerV1'], async (message: any) => {
    const {automationId, data} = message; // data: { active, trigger }
    const automation = mine.find((a) => a.id === automationId);
    if (!automation) return;

    for (const action of automation.actions) {
        if (action.type !== EnyoAutomationActionTypeEnum.SmartPlugSwitch) continue;
        if (data.active) {
            await switchOn(action.applianceId);
            scheduleMinRuntimeGuard(action.applianceId, action.minDurationMinutes);
        } else if (minRuntimeElapsed(action.applianceId)) {
            await switchOff(action.applianceId);
        }
    }
});
```

### 🅿️ End-to-end: pool pump on solar

The user's automation object (authored in the app) for *"when PV surplus > 2000 W, run the pool pump for at least 10 minutes, Energy Manager may choose the timing":*

```typescript
const automation = {
    id: 'pool-pump',
    name: 'Pool pump on solar',
    enabled: true,
    trigger: {type: EnyoAutomationTriggerTypeEnum.PvSurplusThreshold, thresholdW: 2000},
    actions: [{
        id: 'switch-pump',
        type: EnyoAutomationActionTypeEnum.SmartPlugSwitch,
        applianceId: 'shelly-pool-ch0',
        minDurationMinutes: 10,
        schedulingMode: EnyoAutomationSchedulingModeEnum.Flexible,
        targetKind: EnyoAutomationTargetKindEnum.Load,
    }],
};
```

The **Energy Manager** publishes `AutomationTriggerV1` as the surplus crosses 2000 W; the **Shelly app** receives it and switches `shelly-pool-ch0`, keeping it on for ≥ 10 minutes.

### ⏳ Mandatory vs Flexible (current limitation)

- **`Mandatory`** works fully today: the device app reacts directly to the `AutomationTriggerV1` `active` flag (on when `true`, off when `false` once the minimum runtime has elapsed).
- **`Flexible`** lets the Energy Manager decide *whether and when* to actually run the action inside the active window. That decision does **not yet** have a dedicated Energy-Manager→device dispatch message — `AutomationTriggerV1` only reports that the *condition* holds. Until a dispatch message (planned: `AutomationActionCommandV1`, carrying `automationId`, `actionId`, `command`, and a run duration) is added, a device app treats `Flexible` like `Mandatory` and self-enforces `minDurationMinutes`.

### 🔐 Permissions

| Capability | Permission |
| --- | --- |
| `list` / `getById` / `listenFor*` automations | `Automation` |
| `registerTrigger` / `deregisterTrigger` / `publishAutomationForecast` | `EnergyManager` |
| Emit the `AutomationTriggerV1` data-bus message | `SendDataBusValues` |

### ✅ Validators

`validateAutomation`, `validateAutomationTriggerData`, and `validateAutomationForecast` are exported as pure functions (throwing `AutomationValidationError`, whose message names the offending field) so you can validate before persisting or publishing.

```typescript
import {validateAutomation, AutomationValidationError} from '@enyo-energy/energy-app-sdk';

try {
    validateAutomation(automation, knownSmartPlugApplianceIds);
} catch (error) {
    if (error instanceof AutomationValidationError) {
        // surface error.message
    }
}
```

## Energy Distribution Snapshot

Answers the question an owner actually asks in front of the cockpit: **who is getting the power right now, in what order, how far along are they, and why?**

An energy manager publishes one snapshot per allocation cycle (and on every slot boundary). Each row is a participant: the appliances it steers, plus the household draw and the feed-in that no plan owns. Every row carries a signed power, a reason ready to render in the user's language, and — where the participant has a goal — how far toward that goal it is.

**Required permission:** `EnergyManager` (to publish). Reading is open to any app.

### What the snapshot states

The model has one rule, and everything else follows from it: **every number is stated by whoever owns it, and carried through verbatim.**

| Fact | Owned by | Never |
|---|---|---|
| `rank` — who was served first | the component that ordered the allocation | re-derived from a category precedence the consumer knows |
| `progress` — the goal and where the run stands | the appliance manager that owns the goal | back-computed from granted watts, or from a remaining-energy figure |
| `state: Complete` | a stated `SessionComplete` reason | inferred from `percent >= 100` |
| `reason` + its translation | whoever took the decision | invented per consumer |

The two that bite hardest:

**A remaining energy is not a goal.** An announcement states what is *still needed*, and that shrinks every cycle as the appliance fills. A required energy falling from 20 kWh to 2 kWh looks exactly like a target that was always 2 kWh — so a bar built on it stays flat for a session that is nearly done. That is why the goal is stated separately, on the announcement, by the manager that knows it.

**A full bar is not a finished run.** A measured delivery overshoots a target that was revised mid-session, and a session can be complete while its last meter reading still lags. `Complete` comes from the stated `SessionComplete` cause, and `validateEnergyDistributionSnapshot()` rejects a snapshot that claims otherwise.

Rows with **no** goal — household draw, feed-in, a charger with no car plugged in — simply carry no `progress`. That is an answer, not missing data: the card renders them without a bar.

### Stating the goal on an announcement

Managers put the goal on their flexibility announcement, in the unit the owner sees:

```typescript
// Charger: 8.4 kWh delivered of the 22 kWh this session needs.
context: {
    progress: {
        unit: EnyoDistributionProgressUnitEnum.Energy,
        start: 0,
        current: session.deliveredWh,
        target: session.requiredWh,
    },
},

// Battery: 58 % now, heading for the 70 % ceiling the owner set, from 52 % at the start.
context: {
    progress: {
        unit: EnyoDistributionProgressUnitEnum.StateOfCharge,
        start: 52,
        current: 58,
        target: 70,
    },
},

// Heat pump: a DHW tank at 31 °C that started at 20 °C and is heading for 48 °C.
context: {
    progress: {
        unit: EnyoDistributionProgressUnitEnum.Temperature,
        start: 20,
        current: 31,
        target: 48,
    },
},
```

`start` is the bar's zero, and it matters everywhere except energy: without it, a cold tank at 20 °C heading for 48 °C draws a 42 % bar before anything has happened.

### What a row states for the waterfall view

The „Wasserfall" screen draws one row per participant with a time track and a detail box under it. Six optional fields carry the facts only the energy manager holds — each one replaces something a consumer would otherwise have to guess:

| Field | On | What it makes exact |
|---|---|---|
| `plannedStartIso` | any row | „wartet · ab 11:05", and the card's „Als Nächstes" header — which is simply the earliest `plannedStartIso` among the rows that are not running. Absent = not planned again today. |
| `waitingForRank` | any row | „wartet auf Speicher" — the `rank` of the row this one is queued behind, instead of parsing it out of the reason sentence. |
| `offerEndsAtIso` | `Offered` rows | when a released offer lapses. |
| `progress.targetReachedAtIso` | rows with a goal | „erreicht ca. 11:05" / „fertig ca. 12:40". The remaining distance can be subtracted from the triple; the *time* follows from the planned power over the coming slots, which is the planner's own arithmetic. |
| `pvPowerW` / `gridPowerW` | drawing rows | „4,8 kW Sonne · 6,2 kW Netz". Unsolvable from the totals: one signed `powerW` per row plus a single site-level `GridImport` row cannot be split back out when two appliances draw while the site imports. |

`plannedStartIso` is stated on the **participant**, not on the appliance's command forecast, precisely so the rows that have no forecast can use it — a `FeedIn` row that expects to export from 17:40 says so there.

Two states join the enum, and both are stated rather than derived:

| State | Means | Why it cannot be derived |
|---|---|---|
| `DrawingOutsidePlan` | Drawing power the plan did not allocate — a defrost cycle, a manual start, the appliance's own comfort logic. The manager re-plans around it and the rows below get less until it stops. | Comparing measured power against a command forecast is guesswork twice over: an appliance whose app publishes no forecast could never be shown as off-plan, and a forecast one cycle stale paints a perfectly planned run as a deviation. |
| `Offered` | Power was released for it to use at its own discretion, and it is not using it yet — „freigegeben, sie entscheidet selbst, wann". A good state, not a warning. | It used to be `NotAsking` plus a sentence, with the *window* recovered from `HeatpumpForecast.availablePowerActive` — so only a heatpump could ever show one. Now a heating rod, a smart plug or a charger can. |

`DrawingOutsidePlan` carries positive power like `Drawing`; `Offered` carries `powerW = 0` (an offer is not a draw) and may carry `offerEndsAtIso`. Both are mutually exclusive with `Drawing` on purpose: a row is either following the allocation or it is not, so a consumer needs no second rule to tell them apart.

Each new state needs its **sentence** like every other: enrich `reason.translation` per language before publishing. Two reason types exist for them — `ApplianceInitiatedDraw` (set `reason.powerW` to the draw being planned around) and `PowerOffered` (set `reason.powerW` to the power on offer).

`NotFollowing` is a third stated state: the appliance was sent a command and is not carrying it out. Only the manager that sent the command holds the command and the measurement side by side, so only it can state this. The reason must be `ApplianceRejectedCommand` (it said no) or `ApplianceDidNotRespond` (no answer, or no measurable change after waiting) — the validator rejects anything else — with `context.outcome` = `{commandedAtIso, requestedPowerW | requestedTemperatureC, measuredPowerW, waitedMinutes}`. `powerW` is what the appliance measurably does, of either sign. It differs from `DrawingOutsidePlan`, where the appliance draws on its own initiative without having been told otherwise. The device's raw error message goes in `reason.technicalNote`, never in `translation`.

```typescript
const snapshot = new EnergyDistributionSnapshotBuilder()
    .addAppliance({
        rank: 0,
        applianceId: 'heatpump-1',
        applianceType: EnyoApplianceTypeEnum.Heatpump,
        name: 'Wärmepumpe',
        state: EnyoDistributionParticipantStateEnum.DrawingOutsidePlan,
        powerW: 1800,
        reason: enrich({
            type: EnyoDataBusCommandReasonTypeEnum.ApplianceInitiatedDraw,
            powerW: 1800,
        }),
        pvPowerW: 1800,
        gridPowerW: 0,
    })
    .addAppliance({
        rank: 1,
        applianceId: 'heating-rod-1',
        applianceType: EnyoApplianceTypeEnum.HeatingRod,
        name: 'Heizstab',
        state: EnyoDistributionParticipantStateEnum.Offered,
        powerW: 0,                                   // an offer is not a draw
        reason: enrich({type: EnyoDataBusCommandReasonTypeEnum.PowerOffered, powerW: 2000}),
        offerEndsAtIso: '2026-09-20T14:00:00.000Z',
    })
    .addAppliance({
        rank: 2,
        applianceId: 'charger-1',
        applianceType: EnyoApplianceTypeEnum.Charger,
        name: 'Wallbox Garage',
        state: EnyoDistributionParticipantStateEnum.NotAsking,
        powerW: 0,
        reason: enrich({type: EnyoDataBusCommandReasonTypeEnum.OtherApplianceTurn}),
        plannedStartIso: '2026-09-20T11:05:00.000Z',  // "wartet · ab 11:05"
        waitingForRank: 1,                            // "wartet auf Heizstab"
    })
    .addFeedIn({
        powerW: 0,
        name: 'Einspeisung',
        plannedStartIso: '2026-09-20T17:40:00.000Z',  // "kurz ab 17:40"
    })
    .build({slotStartMs: slotStart});
```

The validator holds these to the same standard as the rest: `plannedStartIso` may not predate the slot it is stated in (a stale plan rendered as an imminent one), `waitingForRank` must name another row of the same snapshot and never itself, `offerEndsAtIso` only appears on an `Offered` row, and a stated PV / grid split must add up to the row's own `powerW` — state one half alone if the other is unknown, because an unknown share is not zero.

### Publishing a snapshot

```typescript
const em = energyApp.useEnergyManager();
em.registerFeatures([EnergyManagerFeatureEnum.EnergyDistributionView]);

const snapshot = new EnergyDistributionSnapshotBuilder()
    .addAppliance({
        rank: 0,                                  // the order the allocation actually used
        applianceId: 'charger-1',
        applianceType: EnyoApplianceTypeEnum.Charger,
        name: 'Wallbox Garage',
        state: EnyoDistributionParticipantStateEnum.Drawing,
        powerW: 7400,
        reason: enrichedPvSurplusReason,
        progress: makeProgress({
            unit: EnyoDistributionProgressUnitEnum.Energy,
            current: 8400,
            target: 22000,
        }),
    })
    .addAppliance({
        rank: 1,
        applianceId: 'charger-2',
        applianceType: EnyoApplianceTypeEnum.Charger,
        name: 'Wallbox Hof',
        state: EnyoDistributionParticipantStateEnum.NotAsking,
        powerW: 0,
        reason: enrich({type: EnyoDataBusCommandReasonTypeEnum.NothingConnected}),
        // no car, so no goal, so no bar
    })
    .addHousehold({powerW: 620, name: 'Haushalt'})
    .addFeedIn({powerW: -1300, name: 'Einspeisung'})
    .build({slotStartMs: slotStart});

em.publishEnergyDistribution(snapshot);
```

Include **every** appliance the energy manager knows about, including the ones that asked for nothing — with `NotAsking` or `Skipped` and a reason. A row that silently disappears reads, to an owner, as an appliance that stopped existing.

The publisher validates before sending, so an invalid snapshot throws rather than going out half-true.

### Consuming a snapshot

Read once for the cold start, then follow:

```typescript
const em = energyApp.useEnergyManager();

const current = await em.getEnergyDistribution();   // null: none configured, or none published yet
if (current) render(current);

const id = em.listenForEnergyDistribution(render);
energyApp.onShutdown(() => em.unsubscribeEnergyDistribution(id));
```

Each event carries the **complete** picture of the slot — render it as it arrives rather than merging it into what you had. To tell "will never come" apart from "not yet", check `EnergyManagerInfo.features` for `EnergyDistributionView`.

### Helpers and validation

| Helper | What it does |
|---|---|
| `makeProgress({unit, start?, current, target, targetReachedAtIso?})` | Builds an `EnyoDistributionProgress` with `percent` computed — `(current − start) / (target − start)`, clamped to 0–100. The single definition of how full a bar is, so no two consumers disagree by a rounding rule. |
| `progressPercent(input)` | The same arithmetic on its own, for a caller that already holds a stated triple. |
| `progressFromAnnouncement(stated)` | Turns a manager's announced goal into a participant's progress, adding nothing but the percentage. |
| `EnergyDistributionSnapshotBuilder` | Assembles the snapshot: orders rows by stated rank, stamps the timestamps, and keeps the measured rows structurally free of a bar. |
| `validateEnergyDistributionSnapshot(snapshot)` | Throws `EnergyDistributionValidationError` on the first violated invariant — duplicate ranks, a bar on a household row, a `Complete` without a stated `SessionComplete`, a percentage that does not follow from its own numbers, a "skipped" row still drawing power, a next start in the past, a dependency on a rank nobody holds, a PV / grid split that does not add up. |

New reason types came with this surface, so a skipped row can say *why* instead of falling back to a generic "scheduled optimization": `SessionComplete`, `AppliancePaused`, `NothingConnected`, `DeadlinePassed`, `WaitingForCheaperSlot`, `AboveOwnPriceLimit`, `BelowMinPower`, `OtherApplianceTurn`, `SupplyExhausted`, `OutsideSchedule` — grouped by the new `SessionState` and `Contention` reason categories. `ApplianceInitiatedDraw` and `PowerOffered` came with the waterfall states above.

**Battery vs. charging car.** While a car charges, the house battery is either held out of it or allowed to help, according to the owner's `batteryEvDischargeMode`. Two reason types (category `BatteryState`) say which: `BatteryReservedFromEv` for the hold (`Discharge 0`) and `BatterySupportsEvCharging` for the release (`mode=Auto`). Both carry `context.batteryToEv` (`EnyoDataBusCommandReasonBatteryToEvContext`) with the owner's `mode`, the hold `trigger` (`EnyoBatteryToEvHoldTriggerEnum`: `OwnerBlocked`, `SocLimitReached`, `AllowanceSpent`, `NoMeasurement`, `NightReserve`), `socLimitPercent`, `allowanceWh`, `nightReserveWh` and `remainingWh`. Under `Intelligent`, `NightReserve` says the battery is held because only the night reserve is left — the house's load from dusk until PV covers it again — with `nightReserveWh` the energy kept, e.g. "The rest of the home battery (8.3 kWh) is kept for the house tonight, until the sun is back." The energy manager re-checks a hold periodically by briefly releasing the battery; that re-check sets `batteryToEv.probe: true` and should not be listed as its own entry in a command history. The car's side of the same decision is stated on the charger's command with `EvChargingFromHomeBattery` (also category `BatteryState`): `powerW` is the battery's share of the charging setpoint (never the whole setpoint), `socPercent` the battery fleet's SoC, `context.batteryToEv` the owner's mode and the session's `socLimitPercent` / `allowanceWh` / `remainingWh` (never `trigger` or `probe`), and, under `Intelligent` only, `electricityPricePerKwh` is what the stored energy costs.

**Battery first on PV surplus.** When a surplus consumer (EV on PV, heating rod, heat pump boost, surplus automation) is held back or reduced because the battery is charged first up to the owner's `batteryPvPriorityTargetSocPercent`, the energy manager states `BatteryPvPriority` (category `PvSurplus`) on that consumer: `context.batteryPvPriority.targetSocPercent` for the target, `socPercent` for the pack's current SoC and `powerW` for the surplus the battery is taking — e.g. "The battery charges to 40 % first (now 28 %)."

**Battery trading: why or why not.** The `arbitrage` context (`EnyoDataBusCommandReasonArbitrageContext`) carries the trough-against-peak arithmetic behind a battery buy: `buyPricePerKwh` / `buyStartIso` / `buyEndIso`, `sellPricePerKwh` / `sellStartIso` / `sellEndIso`, `breakEvenPricePerKwh` (losses, wear and margin included) and `roundTripEfficiency` (a fraction, `0.757`). Prices are **EUR/kWh like every machine-readable price in the SDK** — `0.336`, not `33.6`. Three uses:

- `PriceSpreadTooSmall` (category `EnergyPrice`) — the battery stays on Auto because buying in the trough and using the energy at the peak would not pay back: "Charging at 35.2 ct/kWh only pays off from 52.7 ct/kWh, but the peak averages 42.9 ct/kWh." Set `electricityPricePerKwh` to the buy price and all the figures; on a flat horizon send it without `arbitrage`. The trough is not "too expensive" — the gap is too small — so this is not `ElectricityPriceAboveThreshold`. Where PV makes Auto mean self-consumption, `SelfConsumptionOptimization` stays the right type.
- `ElectricityPriceBelowThreshold` on a grid charge — the buy and the peak it is for: "Charging at 33.6 ct for the 17:00 peak at 43.7 ct."
- `ScheduledOptimization` on a price hold (`Discharge 0`) — `sellStartIso` / `sellPricePerKwh`: "Stored energy kept for 17:00 (43.7 ct)." Not `ElectricityPriceBelowThreshold`, which would say power is cheap for a command that stops the battery.

**Not enough power to start.** `BelowMinPower` (category `Contention`) carries `powerW` for the power that was available and `minPowerW` for the minimum the appliance needs to start — e.g. "Only 4.1 kW left — needs at least 4.2 kW to start."

**Batteries charging each other.** On a site with several house batteries, the energy manager keeps one pack from discharging into another and states `BatteryTransferPrevented` (category `BatteryState`) on each battery's command. `powerW` is this pack's share: the even split of PV surplus while charging ("To keep the batteries from charging each other, each charges 750 W from solar."), or `0` — when there is no surplus to divide (`Charge 0`) or when this pack is held from feeding another (`Discharge 0`). Set `context.batteryTransfer` (`EnyoDataBusCommandReasonBatteryTransferContext`) with `direction` (`EnyoStorageControlDirectionEnum.Charge` or `Discharge`) — the only way to tell the two zero cases apart; without it a `0` reads as `Discharge 0` — and optionally `transferW`, the power that was moving between the packs before the energy manager stepped in.

**Owner text stays owner text.** `reason.translation` is shown to the owner as is: no API names, no field or enum names, no raw device errors, and no English inside a non-English entry. Developer caveats — API limits, the device's error message, a vendor status code — go in `reason.technicalNote`, which is never shown to the owner.

**Cannot be steered.** When an appliance's cycle-diagnostics steering `state` is `Blocked` or `SwitchedOff`, set `reasonCodeEnum` (`EnyoApplianceSteeringReasonCodeEnum`: `ControlSwitchedOffByOwner`, `MonitorOnly`, `NoControllableFeature`, `ApplianceStatesZeroPower`, `SgReadyBlocked`, `InterfaceLimitation`) — with the same string in `reasonCode` — and `ownerReason`, an `ApplianceNotSteerable` reason with `context.steering` = `{code, vendorName?}`. `vendorName` lets the text name the vendor whose interface is the cause — e.g. "Kann nicht gesteuert werden — liegt an der Schnittstelle von Daikin." The English `reason` stays for diagnostics only. Told apart from `SelfManaged`: there the manager could steer and chose not to.

**The owner's device settings.** Any command that writes a setting the owner can also change in the vendor's app (`EnyoDeviceSettingEnum`: `DhwSetpoint`, `HygieneProgramStart`, `ProgramMode`, `HeatingCurveOffset`, `RoomSetpoint`) carries `context.deviceSetting` = `{setting, ownerValue, appliedValue, untilIso?}` next to its normal reason type — e.g. `PvSurplusAvailable` for "Legionellenschutz von 03:00 auf 12:00 verlegt, weil Sonne erwartet wird." Values are in the setting's own unit: °C, ISO 8601 for a time, the enum string for a mode. Putting the owner's value back has its own type, `OwnerSettingRestored` (category `UserRequest`), with `deviceSetting.restored: true`.

**Left to its own control.** When the energy manager deliberately does not steer an appliance — e.g. a heat pump left alone at night on a static tariff — it states `SelfManaged` (category `Other`). This is the manager's choice not to steer, not the appliance overriding a plan (`ApplianceInitiatedDraw`) or declining power (`AppliancePaused`).

**Installation limits.** Power capped by a limit the owner or installer set — not the grid operator — carries `InstallationLimit` (category `Contention`) with `powerW` set to the ceiling and `context.installationLimit` = `{source, limitW}`, where `source` is `EnyoInstallationLimitSourceEnum.DesiredGridLimit` (`desiredKwLimit`) or `ChargerLimit` (`chargerLimitW`). `limitW` is in **W** even for the desired limit, which is configured in kW. `GridOperatorPowerLimitationActive` stays reserved for limits the grid operator imposed.

**Immediate reserve.** While a car charges at full power because the vehicle's immediate reserve (`immediateReserveKwh`) is not yet delivered, the charger's command carries `ImmediateReserve` (category `UserRequest`) with `context.immediateReserve` (`EnyoDataBusCommandReasonImmediateReserveContext`) = `{reserveWh, deliveredWh}` — both in **Wh**, although the reserve is configured in kWh. The text can then say how much is left, e.g. "Charging at full power: immediate reserve 10 kWh, 6 kWh to go." The reserve runs ahead of every charge mode, so this reason replaces the mode's own reason until the reserve is in. It is not `UserRequest`: the driver did not ask for anything in this session.

**Grid-optimised charging.** A cost-optimised session placed in, or waiting for, a low-load hour because of `gridOptimizedEvCharging` carries `GridLoadOptimized` (category `Schedule`) with `context.placement` (chosen window and deadline) and `context.gridLoad` (`epexPricePerKwh`, `currency`). The EPEX price is a grid-load proxy, not what the customer pays, so the text must not promise a saving — e.g. "Charging from 02:00, when the grid is less busy — ready by 07:00."

**Battery vs. heating rod.** When the owner set `heatingRodBatteryDischargeSocLimitPercent`, two reason types (category `BatteryState`) say whether the battery feeds the rod: `BatterySupportsHeatingRod` while it may (with `powerW` for its contribution), `BatteryReservedFromHeatingRod` once it reaches the floor. Both carry `context.batteryToHeatingRod.socLimitPercent` and `socPercent` — e.g. "Heating rod no longer runs from the battery — it is at your 80 % limit."

**Battery vs. smart plugs.** When the owner selected smart plugs in `batteryDischargeBlockedSmartPlugApplianceIds`, the battery's command carries `BatteryReservedFromSmartPlug` (category `BatteryState`) while one of them draws power, with `context.batteryToSmartPlug.applianceIds` naming the plugs and `powerW` their combined draw — e.g. "Battery does not supply the garage freezer (120 W) — as you chose."

**Short-cycling protection.** When an appliance is kept running (or kept off) to honour its minimum on/off time, state `DeviceProtection` with `context.switching` (`EnyoDataBusCommandReasonSwitchingContext`): `hold` (`EnyoSwitchingProtectionHoldEnum.KeptOn` / `KeptOff`), `minOnSeconds`, `minOffSeconds` and `untilIso`. The text can then say "Kept running for another 4 minutes to protect the compressor" instead of a generic "Protecting the device".

A hold that keeps an appliance **off** after a stop has its own type, `RestartDelay` (category `DeviceProtection`): set `context.switching` with `hold: KeptOff`, `minOffSeconds` and `untilIso` (when it may restart), and `powerW` to the power waiting for it — e.g. "Short pause after switching off — charging resumes at 13:15 so the car isn't switched on and off too often."

A session kept running because it **must not be paused** at all — the charger's or the car's `cannotBePaused` is `true` — has its own type, `CannotBePaused` (category `DeviceProtection`), with `powerW` set to the minimum it is held at and no `context.switching` — e.g. "Kept charging at the minimum of 1.4 kW — this car cannot pause charging." Do not send it as `DeviceProtection` / `KeptOn`: that reads "Kept running for its minimum run time", which is untrue for a hold that lasts until the session is complete.

**Fluctuating PV surplus.** When the surplus jumps around (clouds passing) and the energy manager holds an appliance's power steady instead of following every dip, state `PvSurplusFluctuating` (category `PvSurplus`) with `powerW` set to the power being held — e.g. "Charging power held steady while clouds pass." / "Ladeleistung wird gehalten, solange Wolken durchziehen." It is a smoothing decision, told apart from `PvSurplusAvailable` / `PvSurplusUnavailable`.

## Battery Charge Now

A one-time user request to charge a home battery to full — or to a target SoC — right now. The request is a data bus message **addressed to the battery appliance** but **handled by the energy manager**. The battery integration ignores it, and the energy manager charges the battery with its regular storage commands. If the request went to the battery integration directly, the energy manager's next optimization cycle would override it.

```
App ──RequestBatteryChargeNowV1 (applianceId = battery)──▶ Energy manager ──SetStorageControlV2 (Charge, reason UserRequest)──▶ Battery integration
 ▲                                                              │
 └──────────────BatteryChargeNowStatusV1 (accepted → running → completed / cancelled / aborted / rejected)
```

| Message | Sent by | Purpose |
|---|---|---|
| `RequestBatteryChargeNowV1` | app / core | Start: optional `targetSocPercent` (default 100), `allowGridCharging` (default: allowed), `maxDurationMinutes` (safety stop) |
| `CancelBatteryChargeNowV1` | app / core | Stop early. Optional `requestMessageId` to cancel only that request. Idempotent |
| `BatteryChargeNowStatusV1` | energy manager | Progress for the request's `id`: `state`, `stopReason`, `effectiveTargetSocPercent`, `currentSocPercent`, `chargingPowerW`, `estimatedCompletionIso` |

**Offer the button only when someone will act on it.** The app shows "charge battery full now" only if the active energy manager declares `EnergyManagerFeatureEnum.BatteryChargeNow` (check `EnergyManagerInfo.features`) and the battery allows control (`controlAllowed` is not `false`, and its `features` include `ManualCharge`, `GridCharging` or `GridChargeFullPowerOnly` when the list is given, see `BATTERY_CHARGE_NOW_FEATURES`).

**Full-power-only batteries (e.g. SENEC.Home V3).** A battery with `GridChargeFullPowerOnly` charges only from the grid, at full power. `validateBatteryChargeNowRequest` rejects a request with `allowGridCharging: false` for it. Unless the battery also declares `GridChargeFullPowerStoppable`, a started charge runs until 100 % SoC (`batteryChargeNowRunsUntilFull`): the validator then rejects a `targetSocPercent` below 100, the effective target is 100 regardless of `maxSoC`, and the app does not offer to cancel. The energy manager ignores a `CancelBatteryChargeNowV1` for such a request, applies no duration limit (neither `maxDurationMinutes` nor its own), and keeps it `Running` until `Completed`.

**What the energy manager must do:**

- Validate the request with `validateBatteryChargeNowRequest(message, metadata, currentSoc)` and publish the result as the first status: `Accepted`, or `Rejected` with a `stopReason`.
- Rank the request above regular optimization (arbitrage, PV priority, EV discharge rules), but below a grid operator limitation (§14a) and device protection. While one of those caps the battery, the request stays `Running`.
- Charge with `SetStorageControlV2` (`Controlled` / `Charge`, maximum charging power, reason `UserRequest`). Charge from the grid unless the request says `allowGridCharging: false`. The explicit request overrides the general `BatteryChargeFromGrid` setting.
- End with `Completed` when the effective target is reached (the requested target, capped at `maxSoC`), with `Aborted` + `MaxDurationReached` / `BatteryStoppedCharging` / `ApplianceOffline` when it can't be finished, or with `Cancelled` on `CancelBatteryChargeNowV1`. Neither `Cancelled` nor `MaxDurationReached` applies on a battery whose charge runs until full, see above. Then return to regular planning.
- Keep at most one request per battery: a new request replaces the running one, which ends `Aborted` + `Superseded`.

```typescript
em.registerFeatures([EnergyManagerFeatureEnum.BatteryChargeNow]);

dataBus.listenForMessages([EnyoDataBusMessageEnum.RequestBatteryChargeNowV1], (msg) => {
    const request = msg as EnyoDataBusRequestBatteryChargeNowV1;
    const battery = appliances.get(request.applianceId);
    const result = validateBatteryChargeNowRequest(request, battery?.metadata?.battery, currentSoc(request.applianceId));
    publishStatus(request, result.state, result.stopReason, result.effectiveTargetSocPercent);
    if (result.state === EnyoBatteryChargeNowStateEnum.Accepted) {
        startChargeNow(request, result.effectiveTargetSocPercent!);
    }
});
```

## Heat Pump Control Modes & Recommendations

> The legionella program (`LegionellaProgram` area, `SetLegionellaScheduleV1`, `LegionellaStatusV1`) has its own step-by-step guide for energy apps, the energy manager and core: [LEGIONELLA.md](LEGIONELLA.md).

Instead of one switch for the whole heat pump, the customer picks a mode per **area** in `EnyoHeatpumpApplianceMetadata.controlModes`:

| Area (`EnyoHeatpumpControlAreaEnum`) | Covers |
|---|---|
| `SolarHotWater` | DHW boost on PV surplus, the surplus signal (`PvSurplusSignal` / `AvailablePowerAnnouncement`), the heat pump's heating rod on solar-paid slots |
| `CostOptimizedHeating` | Pre-heating (buffer, rooms, available power) before heating starts; eco in expensive hours (`HeatpumpProgramSwitchV3`, only with `heatpumpEcoModeInExpensiveTimes` on) |
| `HeatingCurve` | Lowering the curve via `SetHeatpumpHeatingCurveOffsetV1`; rooms come from `curveOptimization.roomIds` |
| `LegionellaProgram` | Moving the weekly legionella slot (e.g. Sat 01:00 → Sat 13:00) via `SetLegionellaScheduleV1`. Offered when a hot water zone reports `legionella`; `Auto` needs `LegionellaSchedule` and `legionella.adjustable`. Default is always `Recommend`. Needs an energy manager declaring `EnergyManagerFeatureEnum.LegionellaProgram` |

Modes (`EnyoHeatpumpControlModeEnum`): `Off` (runs as set on the device), `Recommend` (runs as set, the energy manager proposes changes; the default for new customers), `Auto` (the energy manager controls the area).

`controlModes` is **customer-owned**: set in the enyo app, never by an integration. Always read it through `resolveHeatpumpControlModes(metadata, settings)`. It returns one mode for each area the heat pump offers, falls back when a stored mode isn't offered, and derives defaults for new customers from `heatpumpControl` / `controlAllowed` / `curveOptimization.enabled`. `heatpumpControlAreas()` and `availableHeatpumpControlModes()` say what the heat pump offers. `controlAllowed` stays the integration's capability: a monitor-only heat pump (`controlAllowed: false`) offers and resolves to `Off` in every area, whatever is stored, and nobody derives or overwrites `controlAllowed` from the modes. For older energy managers the host keeps only `curveOptimization.enabled = deriveHeatpumpCurveOptimizationEnabled(modes)` in sync. After a rollback to an energy manager without `HeatpumpRecommendations`, hot water and pre-heating follow the old switches (`heatpumpControl`, `controlAllowed`) again, also where the customer chose `Recommend`; only the heating curve stays protected. This is accepted: the app offers the modes only while the active energy manager declares the feature, and `heatpumpControl` is per house, so it cannot carry a choice made per heat pump. Eco in expensive hours is gated per heat pump with `isHeatpumpEcoModeActive(metadata, settings)` (CostOptimizedHeating is `Auto` and `heatpumpEcoModeInExpensiveTimes` is on); pass `{energyManagerFeatures}` to `validateEnergyManagerSettingsState()` so it does not warn about the house-wide `heatpumpControl` gate.

**Integration defaults.** An integration can register the mode an area starts in with `controlModeDefaults` (`EnyoHeatpumpApplianceMetadata` / `EnyoHeatingRodApplianceMetadata`), for example `{'legionella-program': 'off'}` when the device's own program should stay in charge until the customer opts in. Only `Off` and `Recommend` are allowed, never `Auto`: `validateControlModeDefaults()` (also run by `validateHeatpumpAdvancedMetadata()`) rejects `Auto`, and the resolvers ignore it. The integration owns the field and the host keeps it as written. It is the opposite of `controlModes`, which belongs to the customer. Precedence per area: the customer's stored mode, then `Auto` derived from the customer's earlier switches (`heatpumpControl`, `curveOptimization.enabled`), then the integration default, then `Recommend`. The offered-mode fallback and monitor-only `Off` still apply.

**Heating rods** have one area, `LegionellaProgram`, in `EnyoHeatingRodApplianceMetadata.controlModes`: offered when the rod reports `legionella`, `Auto` with `LegionellaSchedule` and `legionella.adjustable`, default `Recommend`, `Off` for a monitor-only rod (`controlAllowed: false`). Read it through `resolveHeatingRodControlModes(metadata)`; `heatingRodControlAreas()` and `availableHeatingRodControlModes()` say what the rod offers. The rod's surplus heating keeps following `heatingRodControl` / `heatingRodMode`. Recommendations for a rod use the same four messages below, addressed to the rod, and only ever contain `LegionellaProgramShift`.

Recommendations are data bus messages **addressed to the heat pump** but exchanged between **energy manager and host**. The heat pump integration never subscribes to them or answers them.

```
Energy manager ──HeatpumpRecommendationsV1 (full list, also empty)──▶ Host / app
Host / app ──HeatpumpRecommendationAnswerV1 (accept / reject) / ResetHeatpumpRecommendationV1──▶ Energy manager
Energy manager ──HeatpumpRecommendationStatusV1 (accepted → active → completed / reset / rejected / aborted)──▶ Host / app
```

| Message | Sent by | Purpose |
|---|---|---|
| `HeatpumpRecommendationsV1` | energy manager | Every open recommendation for the heat pump (`evaluatedAtIso`, `recommendations`). Whatever is missing is withdrawn |
| `HeatpumpRecommendationAnswerV1` | host | The customer's `answer` to `recommendationId`: `Accept` or `Reject`. Does not change the mode; a reject starts nothing and gets no status |
| `ResetHeatpumpRecommendationV1` | host | End an accepted recommendation right away. Idempotent |
| `HeatpumpRecommendationStatusV1` | energy manager | `state`, `stopReason` (exactly with `Rejected` / `Aborted`), `activeUntilIso` (only with `Active`) |

Check incoming messages with `validateHeatpumpRecommendationsMessage()`, `validateHeatpumpRecommendationStatusMessage()` (host) and `validateHeatpumpRecommendationRequestMessage()` (energy manager, for answer and reset).

A recommendation (`EnyoHeatpumpRecommendation`) is a union over `type`: `SolarHotWaterBoost`, `PreHeat`, `HeatingCurveLowering`, `LegionellaProgramShift`, `NightSetbackRemoval`. It carries **no texts and no money**, only parameters the app turns into text: `cause`, `execution` (`OneTime` / `Permanent` / `Manual`), `window`, `validUntilIso`, `benefit` (kWh of solar or % less electricity; optional only for `NightSetbackRemoval`), `timeline`, `floorTemperatureC` and typed `params`. Its `id` is deterministic, so the host can keep the customer's decision ("later", "dismissed") across evaluations.

**What the energy manager must do** (declare `EnergyManagerFeatureEnum.HeatpumpRecommendations`; the app shows modes and recommendations only then):

- Act per area only on the resolved modes. For heat pumps, the house-wide `heatpumpControl` no longer applies; `controlAllowed: false` still means monitor-only (everything resolves to `Off`). Gate eco with `isHeatpumpEcoModeActive()`.
- Evaluate areas in `Recommend` at 06:00 (today) and 18:00 (tomorrow), and right away when an area switches to `Recommend`. Not on every re-plan. Send the full list every time and check it with `validateHeatpumpRecommendationsMessage()`.
- On a `Reject` answer, do nothing; you may leave the id out of later lists. On `Accept`, check again. `OneTime`: carry it out once in its window. `Permanent`: apply and hold the curve offset. `Manual`: compute with the state the customer set on the device. If the recommendation no longer holds, report `Rejected`.
- On reset: cancel (`HeatpumpControlCancelV3`), restore the previous offset, write the owner's time program back (`SetHeatpumpTimeProgramV1` with `restored: true`), or compute with the previous state again. Then report `Reset`.

**Legionella program** (`LegionellaProgramShift`, params `currentSlot`, `proposedSlot`, `nextRunIso`, optional `domesticHotWaterIndex` / `targetTemperatureC`) — the energy manager, declaring `EnergyManagerFeatureEnum.LegionellaProgram`:

- `Off`: nothing; the device runs at the owner's slot.
- `Recommend`: send a `LegionellaProgramShift` ahead of the run. On accept: `OneTime` moves only the next run (its `nextRunIso` lies inside `window`) with `SetLegionellaScheduleV1` and restores the owner's slot afterwards (`restored: true`); `Permanent` writes `proposedSlot` and holds it until reset, a reset restores the owner's slot; `Manual` means the customer set it on the device (devices without `LegionellaSchedule`).
- `Auto`: move the slot every week with `SetLegionellaScheduleV1` and restore the owner's slot afterwards, also when the area goes back to `Off`.
- Plan at the evaluation before the owner's run (18:00 the day before, or the one before for a night slot) and send at least `LEGIONELLA_PROGRAM_MIN_LEAD_MINUTES` ahead of `ownerRunIso`; give a `OneTime` recommendation a `validUntilIso` no later than that. Never skip a week (`LEGIONELLA_PROGRAM_MAX_GAP_HOURS`), and under `TimeOnly` keep the weekday.
- **When is a run done?** With `LegionellaRunStatus`: on `LegionellaStatusV1` `Completed` (recommendation → `completed`) or `Failed` (restore right away, recommendation → `aborted` with stop reason `Failed`). Without it: at `nextRunIso + estimatedDurationMinutes`.
- **Owner changed it on the device** (`ownerSlot` changed and `energyManagerSlot` is gone, see `reconcileLegionellaProgram()`): end a running `OneTime` / `Permanent` recommendation as `aborted` with stop reason `ChangedOnDevice` and plan from the new `ownerSlot`. A `Manual` recommendation is done once `ownerSlot` equals its `proposedSlot`.

**Night setback** (`NightSetbackRemoval`, area `HeatingCurve`, only `Permanent`, cause `SetbackRecovery`, params `heatingCircuitIndex`, `holdBy`, `setbackPeriods`, optional `comfortTemperatureC` / `setbackTemperatureC`; `benefit` is optional for this type only and omitted when the energy manager has no estimate):

- Why: a night setback and the heating-curve optimisation work against each other. The optimisation judges the curve by the rooms; a nightly setback and the hard recovery every morning spoil that and cost electricity.
- Offer it always, for every heating circuit whose heating-curve optimisation is set up (`curveOptimization` with rooms) while the `HeatingCurve` area is in `Recommend`, whose `timeProgram` is in effect (`active !== false`) and has a night setback, and that can be held on comfort (see `holdBy`). No other condition (no season, data or estimate), and no pause after a reject, a reset or `ChangedOnDevice`.
- `holdBy` (`EnyoHeatpumpNightSetbackHoldEnum`) says how: `TimeProgram` where the heat pump declares `TimeProgramSchedule`; otherwise `ProgramSwitch` where it declares `ProgramSwitch` and the circuit lists `Comfort` in `supportedProgramModes`; otherwise the recommendation is not offered. The app picks its texts by it.
- `setbackPeriods` are the times the circuit runs below comfort, worked out from the program: its periods at `Reduced` / `Off`, and for a program with `defaultLevel: Reduced` (or `Off`) and `Comfort` periods during the day, the gaps between those comfort periods. They are explicit periods, so the list is never empty.
- On accept with `TimeProgram`: remember the owner's program and write it with the setback taken out (`SetHeatpumpTimeProgramV1`): periods at `Reduced` / `Off` become `Comfort`, a `Reduced` / `Off` default level too, everything else is kept. On reset or when the area goes to `Off` write the owner's program back with `restored: true`. When the owner changes the program on the device meanwhile (the reported schedule equals neither the written nor the owner's, `heatpumpTimeProgramSchedulesEqual()`; a reading that still shows the owner's schedule only means the write has not arrived yet, and a changed setpoint is no program change), end it as `aborted` with stop reason `ChangedOnDevice` and write nothing back. Write the owner's program back with the zone's current `levelTemperaturesC`. The device's program **is** changed here, so the app must not say it stays as it is. Eco in expensive hours and a vacation still switch the circuit on top; `Program` afterwards returns it to the written program.
- On accept with `ProgramSwitch`: hold the circuit on `Comfort` with `HeatpumpProgramSwitchV3` wherever its time program would lower it. The time program on the device is not changed. The energy manager decides **one** mode per circuit: the comfort hold replaces `Program`, while eco in expensive hours (`heatpumpEcoModeInExpensiveTimes`) and a vacation keep their precedence. On reset or when the area goes to `Off` only the hold is dropped; the circuit then gets whatever the energy manager decides without it (`Program`, or a running eco / sun switch), so ending the hold never ends another switch.
- No trial, no automatic rollback: once accepted it stays `active` until the customer resets it. It ends only by a reset, by the area switched to `Off` (owner's program written back / hold dropped, stop reason `ModeOff`), or by `ChangedOnDevice` (nothing written back).
- Hand-over to `Auto`: with `TimeProgram` the written program stays on the device (nothing is undone, like any hand-over to `Auto`); with `ProgramSwitch` the hold is dropped and the curve optimisation holds the circuit on comfort itself.
- Adjusting the setback (e.g. 16 °C → 18 °C instead of removing it) is not part of this type. `SetHeatpumpTimeProgramV1` can write `levelTemperaturesC`, which makes it possible later.
- **Change from 1.96.0.** In 1.96.0 `trialDays` and `benefit` were required and a removal that saved nothing was rolled back (`NoSavings`). Since 1.97.0 both are optional for this type and `NoSavings` is never reported. Code that reads `benefit` on the `EnyoHeatpumpRecommendation` union, or `params.trialDays` as a number, no longer compiles under `strict` and has to handle `undefined`.
- **Rollout order.** The 1.96.0 `validateHeatpumpRecommendationsMessage()` rejects a night setback recommendation without `trialDays` or `benefit`, and with it the whole list. Update the host to 1.97.0 first, and only then the energy manager that stops sending them. In the other direction there is no problem: 1.97.0 accepts `trialDays` and ignores it.

## Batteries That Only Grid-Charge at Full Power

Some batteries have exactly one control: charge from the grid at full power until full. One example is the safety charge of a SENEC.Home V3. They have no power setpoint, no holding and no discharge lock. Such a battery is still worth controlling with a dynamic tariff, because it can be filled from the grid in cheap hours.

**Battery integration:**

- Declare `EnyoBatteryFeature.GridChargeFullPowerOnly` and `maxChargingPowerW`. Do **not** declare `GridCharging`, `ManualCharge`, `ManualDischarge`, `GridDischarging` or the limitation features. An energy manager that doesn't know the new feature then leaves the battery alone, instead of sending small charge setpoints that the battery would turn into a full-power grid charge.
- Also declare `EnyoBatteryFeature.GridChargeFullPowerStoppable`, but only if `Auto` really ends a running charge on the device.
- Answer `SetStorageControlV2` / `SetStorageScheduleV1` with `validateFullPowerGridChargeControl` / `validateFullPowerGridChargeSchedule`. They accept `Auto`, `Idle` and `Charge` at `maxChargingPowerW` or more. Everything else gets `NotSupported`: a charge below full power, `Charge 0`, `Hold` and `Discharge`.

```typescript
protected async handleSetStorageControl(message: EnyoDataBusSetStorageControlV2): Promise<IntegrationCommandResponse> {
    const result = validateFullPowerGridChargeControl(message, this.batteryMetadata);
    if (result.action === FullPowerGridChargeActionEnum.StartGridCharge) {
        await this.device.startSafetyCharge();
    } else if (result.action === FullPowerGridChargeActionEnum.Release && isFullPowerGridChargeStoppable(this.batteryMetadata)) {
        await this.device.stopSafetyCharge();
    }
    return {answer: result.answer, rejectionReason: result.rejectionReason};
}
```

**Energy manager:**

- Use the battery only for whole grid charges in cheap hours. Send `Charge` at `maxChargingPowerW` to start one and `Auto` to release the battery. Never send PV surplus charges, `Hold`, `Discharge` or `Charge 0`.
- Without `GridChargeFullPowerStoppable` (check with `isFullPowerGridChargeStoppable`), a started charge runs until the battery is full, even after `Auto`. Plan it as a charge to 100 % SoC at full power, regardless of `maxSoC`.

## Grid Bottlenecks

Grid operators report bottlenecks in parts of their grid — a congested feeder in the evening, a
substation that cannot take more feed-in at noon. enyo core receives these notes and sends each one to
the sites in the affected region as a `GridOperatorGridBottleneckV1` data bus message. Core decides which
sites a bottleneck concerns, so the message carries no region. Unlike a §14a limit
(`GridOperatorPowerLimitationV1`) it is a **soft** signal: nothing is enforced, and the energy manager
only reacts while the owner enabled the `GridOptimizedBehavior` setting (off by default).

One message carries one bottleneck (`EnyoGridBottleneck`), keyed by `bottleneckId`:

| Field | Meaning |
|---|---|
| `active` | `true` announces or updates the bottleneck; `false` disables it (lifted by the grid operator) |
| `bottleneckId` | Stable ID; the same ID updates or disables the bottleneck |
| `direction` | `consumption` (reduce import) or `production` (reduce feed-in) — `EnyoGridOperatorLimitTypeEnum` |
| `startIso` / `endIso` | The window. Started = current; later = forecast to plan for |
| `severity` | Optional `low` / `medium` / `high` (`EnyoGridBottleneckSeverityEnum`) |
| `targetPowerW` | Optional import / feed-in the grid operator would like the site to stay below — a target, not a limit |
| `note` | Optional translated note from the grid operator, shown to the owner as it is |

The energy manager does not have to replay every message: `useGridBottlenecks()` (permission
`GridBottlenecks`) returns the bottlenecks currently in force — announced, not disabled, not ended —
earliest first, and tells when one is announced, updated or disabled.

```typescript
const settings = await energyApp.useEnergyManager().getEnergyManagerSettings();
if (settings?.supported.includes(EnergyManagerSettingEnum.GridOptimizedBehavior)
    && settings.values.gridOptimizedBehavior === true) {
    const bottlenecks = energyApp.useGridBottlenecks();
    const ahead = await bottlenecks.getGridBottlenecks({
        untilIso: new Date(Date.now() + 86_400_000).toISOString(),
        direction: EnyoGridOperatorLimitTypeEnum.Consumption,
    });
    planAround(ahead); // e.g. charge the battery from the grid before the first one starts

    bottlenecks.onGridBottleneckChanged(async ({type, bottleneck}) => {
        await replan(); // announced, updated or disabled
    });
}
```

A command issued in reaction carries the reason `GridBottleneck` (category `GridLimitation`) with
`context.gridBottleneck` = `{bottleneckId, direction, startIso, endIso}`, so the app can say "Charging
reduced until 19:00 to relieve the local grid." `GridOperatorPowerLimitationActive` stays reserved for
binding limits.

## Dynamic Grid Fees & Tariff Bonuses

An electricity price is rarely one number. It is the energy price, plus the grid operator's network
charge, minus whatever discounts the supplier grants. Both of the latter vary over time: §14a EnWG
module 3 network charges switch between high- and low-tariff windows by time of day, weekday and
season, and a supplier bonus may run "−5 ct/kWh between 22:00 and 06:00" or for a fixed promotional
period.

### The rule that shapes this API

**The energy app composes the price. The host never adds anything.**

That is not a stylistic choice. Provider APIs disagree with each other: some already return
grid-fee-inclusive prices, others return the bare energy price. Only the app that owns the tariff
knows which — so it *declares* it on the price series it publishes, and composes accordingly. A host
that silently added network charges would double-count for half the providers on the market.

```typescript
const series = await energyApp.useElectricityTariff().getPrices(direction, { fromIso, untilIso });
const fees   = await energyApp.useGridFee().getGridFeeValues({ fromIso, untilIso });
const spot   = await energyApp.useEpexSpotPrices().getPrices({ fromIso, untilIso });

const prices = composeElectricityPrices({
    energyPrices: fromEpexSpotEntries(spot.entries),
    energyPriceComposition: series?.includes,   // ← what the prices already contain
    gridFees: fromGridFeeEntries(fees),         // ← gross cent → currency units
    bonuses: myBonuses,
    currency: 'EUR',
});

const cheapest = prices.reduce((a, b) => (b.effectivePricePerKwh < a.effectivePricePerKwh ? b : a));
```

### Publishing a dynamic grid fee

Amounts are always **unsigned magnitudes**: a grid fee is added, a bonus is subtracted. There is no
signed number to get backwards.

```typescript
await energyApp.useGridFee().registerGridFee({
    id: 'dso-hd-2026',
    name: 'Netzentgelt HT/NT 2026',
    gridOperator: 'Netze BW',
    currency: EnyoCurrencyEnum.EUR,
    timezone: 'Europe/Berlin',          // required — windows are wall-clock, and DST is real
    appliesTo: EnyoPriceAppliesToEnum.Consumption,
    moduleThreeCompliant: true,
    schedule: {
        type: EnyoPriceScheduleTypeEnum.Recurring,
        windows: [
            { startTimeOfDay: '06:00', endTimeOfDay: '22:00', amountPerKwh: 0.0912 },
            { startTimeOfDay: '22:00', endTimeOfDay: '06:00', amountPerKwh: 0.0431 },
        ],
    },
});
```

Three schedule types cover what grid operators and suppliers actually publish:

| Type | Use it for |
|---|---|
| `Constant` | one amount that never changes |
| `Recurring` | HT/NT, weekday-dependent and seasonal windows (`daysOfWeek`, `months`) |
| `Absolute` | dated series, e.g. a day-ahead publication — republish with `registerGridFee()` |

A `Recurring` window may wrap past midnight (`22:00` → `06:00`). When it does, `daysOfWeek` and
`months` are evaluated against the day the window **starts** — a Monday-only 22:00–06:00 window covers
Monday evening *and* the early hours of Tuesday.

### Declaring it on a price series

A tariff carries **no grid fee at all**. It is neither a field on the tariff nor something the tariff
declares a mode for: a network charge belongs to the site's grid connection, is registered
independently with `useGridFee()`, and stays the same whichever supplier the site buys from. That is
why `getGridFee()` takes no arguments and `getGridFeeValues()` takes no tariff selector.

What the owning app *does* declare is what its published prices already contain:

```typescript
await energyApp.useElectricityTariff().publishPrices(EnyoTariffDirectionEnum.Consumption, {
    includes: [],   // the bare energy price — the consumer adds the grid fee
    entries,
});
```

If the provider ships all-in prices instead, publish `includes: [EnyoPriceComponentEnum.GridFee]` and
consumers will report the fee without adding it a second time. Declaring an included component you did
not actually apply is the one mistake that silently under-prices every interval.

Bonuses work the same way — either apply them yourself and declare
`EnyoPriceComponentEnum.Bonuses`, or hand them to `composeElectricityPrices()` and have them applied
and reported separately:

```typescript
const bonuses = [{
    id: 'night',
    name: 'Nachtbonus',
    timezone: 'Europe/Berlin',
    appliesTo: EnyoPriceAppliesToEnum.Consumption,
    schedule: {
        type: EnyoPriceScheduleTypeEnum.Recurring,
        windows: [{ startTimeOfDay: '22:00', endTimeOfDay: '06:00', amountPerKwh: 0.05 }],
    },
}];
```

### Multiple bonuses, and how they stack

A tariff may carry several bonuses at once. Overlapping bonuses **add up**, unless one of them is
`exclusive` — then the exclusive bonus with the highest `priority` applies alone.

```typescript
bonuses: [
    { id: 'night',  schedule: nightWindow,  /* … */ },                          // −5 ct
    { id: 'summer', schedule: summerWindow, /* … */ },                          // −2 ct → −7 ct together
    { id: 'launch', schedule: promo, exclusive: true, priority: 10, /* … */ },  // wins alone where it applies
]
```

### Reading the result

Every component is reported separately, so a UI can explain the number and an optimizer can reason
about its parts:

```typescript
{
    timestampIso: '2026-09-02T22:00:00.000Z',
    energyPricePerKwh: 0.18,
    gridFeePerKwh: 0.0431,
    gridFeeOrigin: 'added',        // 'included' when the provider already had it, 'not-applicable' when none
    bonusPerKwh: 0.05,
    bonusOrigin: 'added',
    appliedBonusIds: ['night'],
    effectivePricePerKwh: 0.1731,
    currency: 'EUR',
}
```

A component flagged `included` is still reported — you can break down an all-in price — but it is never
added a second time. Effective prices may go negative, because wholesale prices do; pass
`minEffectivePricePerKwh` only if your use case genuinely needs a floor.

### Staying current

Both sides change under you. Listen to both:

```typescript
energyApp.useGridFee().onGridFeeChanged(() => recompose());          // new day-ahead fee series
energyApp.useElectricityTariff().onTariffChanged(() => recompose()); // new default, bonus, or fee link
```

### Helpers

| Function | Purpose |
|---|---|
| `composeElectricityPrices()` | energy price + grid fee − bonuses → effective price, with full breakdown |
| `fromEnergyPriceEntries()` / `fromEpexSpotEntries()` | adapt the SDK's price shapes into composer input |
| `resolveTariffBonuses()` | resolve a tariff's bonuses to 15-min intervals, stacking rule applied |
| `resolvePriceSchedule()` | expand any schedule to a 15-min series (DST-aware, dependency-free) |
| `validateDynamicGridFee()` / `validateTariffBonuses()` | catch overlapping windows and negative amounts before registering |

### Not covered

Consumption-quota bonuses — "the first 100 kWh each month are free", "1000 free charging kWh per year" —
are **not** expressible. They need consumption accounting that this model deliberately does not carry.

## Examples

### Basic Energy App

A simple energy monitoring application:

```typescript
import { EnergyApp, defineEnergyAppPackage } from '@enyo-energy/energy-app-sdk';

const energyApp = new EnergyApp();

energyApp.register(async (packageName, version) => {
    console.log(`Energy Monitor ${version} starting...`);

    const storage = energyApp.useStorage();
    const dataBus = energyApp.useDataBus();
    const interval = energyApp.useInterval();

    // Load configuration
    const config = await storage.load('config') || { enabled: true };

    // Listen for energy data
    dataBus.listenForMessages(['InverterValuesUpdateV1', 'BatteryValuesUpdateV1'],
        (message) => {
            console.log(`Received ${message.messageType}:`, message.values);
            // Store or process energy data
        }
    );

    // Periodic health check
    interval.createInterval('5m', async () => {
        const isOnline = energyApp.isSystemOnline();
        await storage.save('lastHealthCheck', {
            timestamp: Date.now(),
            online: isOnline
        });
    });

    energyApp.updateEnergyAppState('running');
});
```

### Device Integration

Comprehensive device management with multiple protocols:

```typescript
import { EnergyApp } from '@enyo-energy/energy-app-sdk';

const energyApp = new EnergyApp();

energyApp.register(async (packageName, version) => {
    const networkDevices = energyApp.useNetworkDevices();
    const appliances = energyApp.useAppliances();
    const modbus = energyApp.useModbus();
    const dataBus = energyApp.useDataBus();

    try {
        // Discover network devices
        console.log('Discovering devices...');
        const devices = await networkDevices.discover();

        for (const device of devices) {
            console.log(`Found device: ${device.hostname} (${device.manufacturer})`);

            if (device.manufacturer === 'SMA' && device.protocols?.includes('modbus')) {
                // Create Modbus connection
                const client = await modbus.connect({
                    host: device.hostname,
                    port: 502,
                    unitId: 1
                });

                // Register as appliance
                const applianceId = await appliances.save({
                    name: [{ language: 'en', name: `${device.manufacturer} Inverter` }],
                    type: 'inverter',
                    manufacturer: device.manufacturer,
                    model: device.model || 'Unknown',
                    networkDevice: device
                }, undefined);

                // Start data collection
                const interval = energyApp.useInterval();
                interval.createInterval('30s', async () => {
                    try {
                        // Read power data (example registers)
                        const powerRegs = await client.readHoldingRegisters(30775, 2);
                        const power = powerRegs.getInt32BE(0);

                        // Send to data bus
                        dataBus.sendMessage([{
                            messageType: 'InverterValuesUpdateV1',
                            applianceId: applianceId,
                            timestamp: Date.now(),
                            values: {
                                powerW: power,
                                voltageV: 230, // Read from appropriate register
                                frequencyHz: 50
                            }
                        }]);

                    } catch (error) {
                        console.error('Failed to read from device:', error);
                    }
                });
            }
        }

        energyApp.updateEnergyAppState('running');

    } catch (error) {
        console.error('Device discovery failed:', error);
        energyApp.updateEnergyAppState('configuration-required');
    }
});
```

### Data Bus Messaging

Advanced data processing and message routing:

```typescript
import { EnergyApp } from '@enyo-energy/energy-app-sdk';

const energyApp = new EnergyApp();

class EnergyDataProcessor {
    private dataBus = energyApp.useDataBus();
    private storage = energyApp.useStorage();
    private lastValues = new Map();

    async initialize() {
        // Listen for various energy data types
        this.dataBus.listenForMessages([
            'InverterValuesUpdateV1',
            'BatteryValuesUpdateV1',
            'MeterValuesUpdateV1'
        ], (message) => this.processEnergyData(message));

        // Listen for commands
        this.dataBus.listenForMessages([
            'SetPowerLimitCommandV1'
        ], (message) => this.handleCommand(message));
    }

    private async processEnergyData(message: any) {
        const { messageType, applianceId, values, timestamp } = message;

        // Store latest values
        this.lastValues.set(applianceId, { messageType, values, timestamp });

        // Calculate aggregated metrics
        await this.calculateSystemMetrics();

        // Detect anomalies
        this.detectAnomalies(messageType, values);
    }

    private async calculateSystemMetrics() {
        let totalPowerW = 0;
        let totalEnergyWh = 0;
        let batterySoC = 0;

        for (const [applianceId, data] of this.lastValues) {
            if (data.messageType === 'InverterValuesUpdateV1') {
                totalPowerW += data.values.powerW || 0;
                totalEnergyWh += data.values.energyWh || 0;
            } else if (data.messageType === 'BatteryValuesUpdateV1') {
                batterySoC = data.values.stateOfCharge || 0;
            }
        }

        // Send aggregated metrics
        this.dataBus.sendMessage([{
            messageType: 'SystemMetricsUpdateV1',
            applianceId: 'system',
            timestamp: Date.now(),
            values: {
                totalPowerW,
                totalEnergyWh,
                batterySoC,
                systemEfficiency: this.calculateEfficiency()
            }
        }]);

        // Store historical data
        await this.storage.save(`metrics_${Date.now()}`, {
            totalPowerW,
            totalEnergyWh,
            batterySoC,
            timestamp: Date.now()
        });
    }

    private detectAnomalies(messageType: string, values: any) {
        // Example: Detect power spikes
        if (messageType === 'InverterValuesUpdateV1' && values.powerW > 10000) {
            const notifications = energyApp.useNotification();
            notifications.sendNotification({
                type: 'warning',
                title: 'High Power Output',
                message: `Inverter reporting ${values.powerW}W - check for issues`
            });
        }
    }

    private handleCommand(message: any) {
        console.log('Received command:', message);
        // Process control commands

        // Send acknowledgment
        this.dataBus.sendAnswer({
            originalMessageId: message.id,
            success: true,
            timestamp: Date.now()
        });
    }

    private calculateEfficiency(): number {
        // Implement efficiency calculation logic
        return 95.5;
    }
}

energyApp.register(async (packageName, version) => {
    const processor = new EnergyDataProcessor();
    await processor.initialize();

    console.log('Energy data processor ready');
    energyApp.updateEnergyAppState('running');
});
```

#### Announcing Appliance Flexibility

An appliance tells the rest of the system how much energy it can shift, and
until when, with `ApplianceFlexibilityAnnouncementV1`. Optionally it can also say
**how much watt for what** — which part of the system the energy would go into —
so the consumer of the announcement can reason about the demand behind the number
instead of treating it as one opaque block.

The breakdown is a list of `EnyoFlexibilityTargetPower` entries under
`data.flexibility.context.targets`. Each entry names a `EnyoFlexibilityTargetEnum`
target, the power that share would draw in Watts, and optionally the share of the
announced energy in kWh.

`EnyoFlexibilityTargetEnum` is an open vocabulary. Today it covers
`domesticHotWater`, `bufferTank`, and `heating`, since thermal appliances are the
first to split their draw — but it is not limited to thermal targets, and further
members may describe non-thermal ones. Treat an unknown value as "some other
target" rather than assuming it is a heat sink.

```typescript
import {
    EnergyApp,
    EnyoFlexibilityTargetEnum,
} from '@enyo-energy/energy-app-sdk';

const energyApp = new EnergyApp();
const dataBus = energyApp.useDataBus();

dataBus.sendMessage([{
    type: 'message',
    message: 'ApplianceFlexibilityAnnouncementV1',
    applianceId: 'heatpump-1',
    data: {
        flexibility: {
            // Authoritative total: 4 kWh can be shifted until 14:00.
            kWh: 4,
            availableUntilIsoTimestamp: '2025-10-01T14:00:00Z',
            // Optional: what those 4 kWh are for, and at which power.
            context: {
                targets: [
                    {
                        target: EnyoFlexibilityTargetEnum.DomesticHotWater,
                        powerW: 1500,
                        kWh: 2.5,
                    },
                    {
                        target: EnyoFlexibilityTargetEnum.BufferTank,
                        powerW: 800,
                        kWh: 1.5,
                    },
                ],
            },
        },
    },
}]);
```

Notes:

- `context` is entirely optional — existing publishers that only send `kWh` and
  `availableUntilIsoTimestamp` stay valid.
- The breakdown may be **partial**: its entries do not have to sum to `kWh` or to
  the appliance's full draw. Only `kWh` is authoritative.
- A given target should appear at most once per breakdown.
- The same breakdown is available on category-level announcements via
  `context.targets` on `EnyoFlexibilityAnnouncementContext`, so the
  per-appliance and aggregated surfaces stay in step.
- The V2 available-power commands carry the same breakdown in the other
  direction: `targets` on `EnyoAvailablePowerCommandData` lets the energy manager
  say what the granted envelope is meant for, using the same vocabulary, so a
  grant can be read against the announcement it answers. It is advisory — the
  command's `powerW` remains the only limit.

#### Announcing Power Flexibility

`ApplianceFlexibilityAnnouncementV2` is the **power-based** sibling of the
announcement above. Where V1 says "4 kWh by 14:00", V2 says "I can draw
800–2300 W, you may start me any time between 10:00 and 14:00, and I will then
run for up to 90 minutes".

Which one to send is decided by the demand, not by preference:

| | Send V1 | Send V2 |
| --- | --- | --- |
| The appliance owes a known amount of energy by a deadline | ✅ | |
| The appliance can absorb power, and the energy falls out of how long it runs | | ✅ |
| Example | A charging session that needs 22 kWh by 07:00 | A heat pump that will take surplus into its tank |

V2 deliberately has **no `kWh` field**. An energy figure would be read as
authoritative the moment it existed, and the message would collapse back into V1
with extra fields. An appliance that knows its energy sends V1.

**The window is a trigger window, not a run window.**
`availableFromIsoTimestamp` and `availableUntilIsoTimestamp` bound when the run
may be *started*. `durationMinutes` says how long it then runs — a run started
one minute before the window closes may still be drawing power long afterwards.

```typescript
import {
    EnergyApp,
    EnyoFlexibilityTargetEnum,
} from '@enyo-energy/energy-app-sdk';

const energyApp = new EnergyApp();
const dataBus = energyApp.useDataBus();

dataBus.sendMessage([{
    type: 'message',
    message: 'ApplianceFlexibilityAnnouncementV2',
    applianceId: 'heatpump-1',
    data: {
        flexibility: {
            // Modulating compressor: 800 W to 2300 W in 100 W steps.
            power: {minWatt: 800, maxWatt: 2300, stepWatt: 100},
            // May be started any time this morning ...
            availableFromIsoTimestamp: '2025-10-01T10:00:00Z',
            availableUntilIsoTimestamp: '2025-10-01T14:00:00Z',
            // ... and then runs for up to 90 minutes, 20 at the very least.
            durationMinutes: 90,
            minDurationMinutes: 20,
            // What the power would go into. Required here, unlike in V1.
            targets: [
                {target: EnyoFlexibilityTargetEnum.DomesticHotWater, powerW: 1500},
                {target: EnyoFlexibilityTargetEnum.BufferTank, powerW: 800},
            ],
        },
    },
}]);
```

Integrations built on the SDK's integration base classes can publish the same
message without assembling the envelope by hand:

```typescript
class MyHeatpump extends HeatpumpIntegrationEnergyApp {
    private announce(): void {
        this.publishFlexibilityAnnouncement('heatpump-1', {
            power: {minWatt: 800, maxWatt: 2300, stepWatt: 100},
            availableUntilIsoTimestamp: '2025-10-01T14:00:00Z',
            durationMinutes: 90,
            targets: [
                {target: EnyoFlexibilityTargetEnum.DomesticHotWater, powerW: 1500},
            ],
        });
    }
}
```

Notes:

- `power` is a band (`minWatt` / `maxWatt` / `stepWatt`), not a single figure,
  because a modulating appliance is *placed*, not switched. A fixed-power
  appliance states the same value for both bounds and a `stepWatt` equal to the
  band's width.
- `targets` is **required** here. V1 has no need of it — `kWh` is authoritative
  there and the breakdown is decoration. V2 has no energy figure, so the targets
  are the substance of the announcement.
- `durationMinutes` omitted means the appliance sets no limit of its own and is
  expected to stop itself when it is satisfied. `minDurationMinutes` is the
  shortest run still worth starting — below it, a consumer filling a short gap
  should leave the appliance alone rather than cycle it.
- `context.progress` is worth setting precisely because there is no energy
  figure: without it a consumer cannot tell a run that has nearly finished from
  one that has barely started.
- V1 is unchanged and remains fully supported. V2 is an additive sibling, not a
  migration.

#### Forecasting When a Heat Pump Runs

A heat pump integration can publish its own forecast of when the heat pump will run with
`HeatpumpOperationForecastV1` (or `publishHeatpumpOperationForecast()` on `IntegrationEnergyApp`).
It is a prediction, not a request for power — to offer power, send `ApplianceFlexibilityAnnouncementV2`.

Each entry covers one slot of `resolution`, starting at `timestampIso`. `outdoorTemperatureC` and
`running` are always present; `flowTemperatureC`, `generatedHeatWh`, `consumptionWh` and
`averagePowerW` are optional. Energy values are per slot, and `averagePowerW` is averaged over the
whole slot. Each message replaces the previous forecast for the appliance.

```typescript
this.publishHeatpumpOperationForecast('heatpump-1', {
    resolution: ForecastResolutionEnum.OneHour,
    entries: [
        {timestampIso: '2026-10-06T06:00:00Z', outdoorTemperatureC: 4.5, running: true,
         flowTemperatureC: 38, generatedHeatWh: 5200, consumptionWh: 1600, averagePowerW: 1600},
        {timestampIso: '2026-10-06T07:00:00Z', outdoorTemperatureC: 5.0, running: false},
    ],
});
```

#### Explaining Why a Command Was Issued

Every data bus command can carry an `EnyoDataBusCommandReason`. Its `type`
(`EnyoDataBusCommandReasonTypeEnum`) and `category` are **closed, coarse
vocabularies** — they exist for filtering, iconography and analytics, not for
narrating a decision. There is no "thermal cost" or "efficiency" member, and you
must not synthesize one: pick the honest type and attach the numbers.

The prose for the end user lives in `translation` (per language). The numbers
behind that prose live in the optional `context`
(`EnyoDataBusCommandReasonContext`), so a consumer can verify, re-render or audit
the explanation instead of taking it on trust:

| Section | Answers | Key fields |
| --- | --- | --- |
| `proactive` | Did we act on a forecast rather than a measurement? | `boolean` |
| `forecast` | What did we see coming? | `outdoorTemperatureC`, `thresholdTemperatureC`, `windowStartIso`/`windowEndIso`, `triggerTimestampIso` |
| `placement` | When does the block run, and by when must it be done? | `startIso`, `endIso`, `durationMinutes`, `deadlineIso` |
| `efficiency` | Why this slot and not the cheaper-looking one? | `coefficientOfPerformance`, `effectiveCostPerKwhThermal`, `compared*` |
| `thermalStorage` | What ends the block? | `target`, `energyPerKelvinKwh`, `overheatKelvin`, `plannedEnergyKwh`, `absorbableEnergyKwh` |

Worked example — a buffer tank charged ahead of a cold front. The command is
`ScheduledOptimization` (category `Schedule`), which is the honest type for a
block an optimizer placed in advance:

```typescript
import {
    EnyoCurrencyEnum,
    EnyoDataBusCommandReason,
    EnyoDataBusCommandReasonCategoryEnum,
    EnyoDataBusCommandReasonTypeEnum,
    EnyoFlexibilityTargetEnum,
} from '@enyo-energy/energy-app-sdk';

const reason: EnyoDataBusCommandReason = {
    type: EnyoDataBusCommandReasonTypeEnum.ScheduledOptimization,
    category: EnyoDataBusCommandReasonCategoryEnum.Schedule,
    translation: [
        {
            language: 'en',
            value:
                'Banking 2 hours of cheap heat into the buffer tank before tonight\'s cold front, ' +
                'so the compressor can coast through the expensive hours.',
        },
    ],
    // Per kWh of *electricity* — the raw price of the chosen slot.
    electricityPricePerKwh: 0.30,
    currency: EnyoCurrencyEnum.EUR,
    context: {
        // We watch the weather, not the tank.
        proactive: true,
        forecast: {
            outdoorTemperatureC: 6.5,
            thresholdTemperatureC: 10,
            windowStartIso: '2026-01-14T12:00:00Z',
            windowEndIso: '2026-01-15T12:00:00Z',
            triggerTimestampIso: '2026-01-14T21:00:00Z',
        },
        // A 120-minute block, finished before that cold front arrives.
        placement: {
            startIso: '2026-01-14T12:00:00Z',
            endIso: '2026-01-14T14:00:00Z',
            durationMinutes: 120,
            deadlineIso: '2026-01-14T21:00:00Z',
        },
        // Placed by price ÷ COP, not price alone: a warm midday hour at 30 ct
        // delivers cheaper heat than a cold night hour at 20 ct.
        efficiency: {
            coefficientOfPerformance: 4.2,
            effectiveCostPerKwhThermal: 0.0714,
            comparedElectricityPricePerKwh: 0.20,
            comparedCoefficientOfPerformance: 2.4,
            comparedEffectiveCostPerKwhThermal: 0.0833,
            comparedStartIso: '2026-01-14T02:00:00Z',
        },
        // And it stops once the store is physically full: the pump tells us one
        // Kelvin of overheat absorbs 1.2 kWh, so 5 K of headroom is 6.1 kWh.
        thermalStorage: {
            target: EnyoFlexibilityTargetEnum.BufferTank,
            energyPerKelvinKwh: 1.2,
            overheatKelvin: 5,
            plannedEnergyKwh: 6.0,
            absorbableEnergyKwh: 6.1,
        },
    },
};
```

Notes:

- **`context` is entirely optional and additive.** A reason that sets none of it
  behaves exactly as before; consumers must tolerate every section being absent.
- **Costs are not all per kWh of electricity.** `electricityPricePerKwh` is per
  kWh drawn; `effectiveCostPerKwhThermal` is per kWh *delivered*, in the same
  `currency`. Mixing the two is what makes an efficiency-placed command look like
  a mistake.
- **One rejected alternative, not a solver dump.** The `compared*` fields describe
  the single best slot that lost, because that is what explains the choice to a
  person.
- **Nothing in a reason controls anything.** It explains a command; the command's
  own fields stay authoritative.
- **`thermalStorage.target` reuses `EnyoFlexibilityTargetEnum`**, the same
  vocabulary as flexibility announcements and the `targets` breakdown on
  available-power commands — so a grant and its justification name the same
  physical sink without a mapping table.

### Settings Management

Dynamic configuration with user interface:

```typescript
import { EnergyApp } from '@enyo-energy/energy-app-sdk';

const energyApp = new EnergyApp();

class ConfigurableEnergyApp {
    private settings = energyApp.useSettings();
    private config = {
        pollIntervalSec: 30,
        maxPowerW: 5000,
        enableNotifications: true,
        priceThreshold: 0.25
    };

    async initialize() {
        // Define app settings
        await this.setupSettings();

        // Load current settings
        await this.loadSettings();

        // Listen for setting changes
        this.settings.listenForSettingsChanges((settingName, newValue) => {
            this.handleSettingChange(settingName, newValue);
        });
    }

    private async setupSettings() {
        const settingConfigs = [
            {
                name: 'pollInterval',
                displayName: [{ language: 'en', name: 'Data Collection Interval (seconds)' }],
                description: [{ language: 'en', name: 'How often to collect data from devices' }],
                type: 'number',
                defaultValue: '30',
                validation: {
                    min: 10,
                    max: 300
                }
            },
            {
                name: 'maxPowerLimit',
                displayName: [{ language: 'en', name: 'Maximum Power Limit (W)' }],
                type: 'number',
                defaultValue: '5000',
                validation: {
                    min: 1000,
                    max: 20000
                }
            },
            {
                name: 'enableNotifications',
                displayName: [{ language: 'en', name: 'Enable Notifications' }],
                type: 'boolean',
                defaultValue: 'true'
            },
            {
                name: 'electricityPriceThreshold',
                displayName: [{ language: 'en', name: 'Price Alert Threshold (€/kWh)' }],
                type: 'number',
                defaultValue: '0.25',
                validation: {
                    min: 0.01,
                    max: 1.0,
                    step: 0.01
                }
            }
        ];

        // Add all settings
        for (const config of settingConfigs) {
            await this.settings.addSettingConfig(config);
        }
    }

    private async loadSettings() {
        const allSettings = await this.settings.getSettingsConfig();

        for (const setting of allSettings) {
            switch (setting.name) {
                case 'pollInterval':
                    this.config.pollIntervalSec = parseInt(setting.currentValue);
                    break;
                case 'maxPowerLimit':
                    this.config.maxPowerW = parseInt(setting.currentValue);
                    break;
                case 'enableNotifications':
                    this.config.enableNotifications = setting.currentValue === 'true';
                    break;
                case 'electricityPriceThreshold':
                    this.config.priceThreshold = parseFloat(setting.currentValue);
                    break;
            }
        }

        console.log('Loaded configuration:', this.config);
    }

    private async handleSettingChange(settingName: string, newValue: string) {
        console.log(`Setting ${settingName} changed to: ${newValue}`);

        switch (settingName) {
            case 'pollInterval':
                this.config.pollIntervalSec = parseInt(newValue);
                await this.restartDataCollection();
                break;
            case 'maxPowerLimit':
                this.config.maxPowerW = parseInt(newValue);
                await this.updatePowerLimits();
                break;
            case 'enableNotifications':
                this.config.enableNotifications = newValue === 'true';
                break;
            case 'electricityPriceThreshold':
                this.config.priceThreshold = parseFloat(newValue);
                await this.updatePriceAlerts();
                break;
        }
    }

    private async restartDataCollection() {
        // Restart intervals with new timing
        console.log(`Restarting data collection with ${this.config.pollIntervalSec}s interval`);
    }

    private async updatePowerLimits() {
        // Apply new power limits to devices
        console.log(`Setting maximum power limit to ${this.config.maxPowerW}W`);
    }

    private async updatePriceAlerts() {
        // Update electricity price monitoring
        const prices = energyApp.useElectricityPrices();
        prices.onPriceChange((newPrice) => {
            if (this.config.enableNotifications &&
                newPrice.pricePerKwh > this.config.priceThreshold) {

                const notifications = energyApp.useNotification();
                notifications.sendNotification({
                    type: 'info',
                    title: 'High Electricity Price',
                    message: `Current price ${newPrice.pricePerKwh}€/kWh exceeds threshold`
                });
            }
        });
    }
}

energyApp.register(async (packageName, version) => {
    const app = new ConfigurableEnergyApp();
    await app.initialize();

    energyApp.updateEnergyAppState('running');
    console.log('Configurable Energy App ready');
});
```

## Troubleshooting

### Common Issues

#### `Missing energyAppSdk instance`
This error occurs when running outside the enyo runtime environment. For development, ensure your app is properly packaged and deployed to the enyo system.

#### Permission Denied Errors
- Check your package definition includes required permissions
- Verify the permission names match exactly (case-sensitive)
- Some permissions like `AllAppliances` require special approval

#### Modbus Connection Failures
- Verify network device is reachable
- Check Modbus unit ID and register addresses
- Ensure device supports the Modbus protocol version you're using
- Use connection health monitoring to detect issues

#### Data Bus Message Not Received
- Confirm you have `SubscribeDataBus` permission
- Check message type names are exact matches
- Verify the listener is registered before messages are sent

### Best Practices

#### Error Handling
Always wrap async operations in try-catch blocks:

```typescript
try {
    await energyApp.useStorage().save('key', data);
} catch (error) {
    console.error('Storage operation failed:', error);
    // Handle gracefully
}
```

#### Resource Cleanup
Register cleanup handlers for graceful shutdown:

```typescript
energyApp.onShutdown(async () => {
    // Clean up intervals
    interval.stopInterval(intervalId);
    // Close connections
    await modbusClient.disconnect();
    // Save state
    await storage.save('lastShutdown', Date.now());
});
```

#### State Management
Always update your app state appropriately:

```typescript
// On successful initialization
energyApp.updateEnergyAppState('running');

// When configuration is needed
energyApp.updateEnergyAppState('configuration-required');

// When internet is required
energyApp.updateEnergyAppState('internet-connection-required');
```

## External Libraries

Some npm packages cannot be bundled by rsbuild due to native dependencies or dynamic require statements. Common examples include the `ws` WebSocket library. To use such libraries, configure rsbuild to copy them as external vendors:

```javascript
// rsbuild.config.js
import { defineConfig } from '@rsbuild/core';

export default defineConfig({
    output: {
        target: 'node',
        externals: {
            ws: './vendor/ws',
        },
        copy: [
            {
                from: 'node_modules/ws',
                to: 'vendor/ws',
            },
        ],
    },
});
```

This configuration:
1. Marks `ws` as an external dependency, preventing rsbuild from bundling it
2. Copies the `ws` package from `node_modules` to a `vendor/ws` directory in the output
3. Resolves imports of `ws` to the copied vendor location at runtime

You can apply this pattern to any library that cannot be bundled by adding entries to both `externals` and `copy`.

## CLI Tool

Use the enyo CLI to initialize projects and publish Energy Apps easily. The CLI provides scaffolding, testing, and deployment capabilities for rapid development.

For CLI documentation and installation instructions, visit the [enyo CLI repository](https://github.com/enyo-energy/enyo-cli).

## Releasing Your App

To release your Energy App to the enyo platform, use the official CLI tool.

### Installation

Install the enyo CLI globally:

```bash
npm install -g @enyo-energy/cli
```

### Release Command

Once your app is ready for deployment, run:

```bash
enyo release --api-key <DEVELOPER_ORG_API_KEY>
```

Replace `<DEVELOPER_ORG_API_KEY>` with your developer organization API key.

For more information about the CLI, visit [@enyo-energy/cli on npm](https://www.npmjs.com/package/@enyo-energy/cli).

---

**Package Version:** see `package.json` (`version` field) — currently `0.0.134`
**SDK Version:** Auto-injected during build
**License:** ISC
**Repository:** [github.com/enyo-energy/energy-app-sdk](https://github.com/enyo-energy/energy-app-sdk)