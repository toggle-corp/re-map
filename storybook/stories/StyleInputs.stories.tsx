import React, { useCallback, useEffect, useState } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import mapboxgl from 'mapbox-gl';
import type { GeoJSONFeature, Map as MapboxMap, StyleSpecification } from 'mapbox-gl';

import {
    geoJsonSourceOptions,
    getDistrictName,
    getReMapLayerIds,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
    regionFillLayerOptions,
} from './common';
import {
    EventLog, MapStatus, StoryButton, useEventLog,
} from './helpers';
import lightStyleUrl from './styles/light.json?url';
import darkStyleUrl from './styles/dark.json?url';
import styles from './styles.module.css';

function read(map: MapboxMap) {
    return {
        style: map.getStyle()?.name,
        layers: getReMapLayerIds(map),
    };
}

function readConfig(map: MapboxMap) {
    return {
        ...read(map),
        background: map.getConfigProperty('basemap', 'background'),
    };
}

interface DistrictMapProps {
    mapStyle: string | StyleSpecification | undefined;
    config?: Record<string, Record<string, string>>;
    readStatus?: (map: MapboxMap) => unknown;
    children?: React.ReactNode;
}

function DistrictMap(props: DistrictMapProps) {
    const {
        mapStyle,
        config,
        readStatus = read,
        children,
    } = props;
    const [events, log] = useEventLog();
    const [initialMapOptions] = useState(() => ({ ...mapOptions, config }));

    const handleClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`click: ${getDistrictName(feature)}`);
            return true;
        },
        [log],
    );

    return (
        <div className={styles.story}>
            <Map
                mapStyle={mapStyle}
                mapOptions={initialMapOptions}
                scaleControlShown
                navControlShown
            >
                <MapContainer className={styles.map} />
                <MapBounds
                    bounds={nepalBounds}
                    padding={10}
                    duration={0}
                />
                <MapSource
                    sourceKey="region"
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={nepalGeoJson}
                >
                    <MapLayer
                        layerKey="fill"
                        layerOptions={regionFillLayerOptions}
                        onClick={handleClick}
                    />
                </MapSource>
                <MapStatus read={readStatus} />
            </Map>
            {children}
            <EventLog events={events} />
        </div>
    );
}

// Styles given as URLs, mixed with a style object
export function Urls() {
    const [mapStyle, setMapStyle] = useState<string | StyleSpecification>(lightStyleUrl);
    return (
        <DistrictMap mapStyle={mapStyle}>
            <div className={styles.controls}>
                <StoryButton
                    name={lightStyleUrl}
                    onClick={setMapStyle}
                >
                    Light URL
                </StoryButton>
                <StoryButton
                    name={darkStyleUrl}
                    onClick={setMapStyle}
                >
                    Dark URL
                </StoryButton>
                <StoryButton
                    name={lightStyle}
                    onClick={setMapStyle}
                >
                    Light object
                </StoryButton>
            </div>
        </DistrictMap>
    );
}

// No style on the first render, the style comes a moment later
export function LateStyle() {
    const [mapStyle, setMapStyle] = useState<StyleSpecification | undefined>(undefined);
    useEffect(
        () => {
            const timeout = window.setTimeout(() => setMapStyle(lightStyle), 300);
            return () => window.clearTimeout(timeout);
        },
        [],
    );
    return <DistrictMap mapStyle={mapStyle} />;
}

// The style can be unset and set back
export function UnsetStyle() {
    const [mapStyle, setMapStyle] = useState<StyleSpecification | undefined>(lightStyle);
    return (
        <DistrictMap mapStyle={mapStyle}>
            <div className={styles.controls}>
                <StoryButton
                    name={undefined}
                    onClick={setMapStyle}
                >
                    Unset
                </StoryButton>
                <StoryButton
                    name={lightStyle}
                    onClick={setMapStyle}
                >
                    Light
                </StoryButton>
            </div>
        </DistrictMap>
    );
}

// The style is a new object on every render
export function InlineStyle() {
    const [renderCount, setRenderCount] = useState(1);
    return (
        <DistrictMap mapStyle={{ ...lightStyle }}>
            <div className={styles.controls}>
                <StoryButton
                    name={renderCount + 1}
                    onClick={setRenderCount}
                >
                    {`Render ${renderCount}`}
                </StoryButton>
            </div>
        </DistrictMap>
    );
}

// mapbox-gl v3 only: styles with a config schema, configured by mapOptions.config
function createConfigStyle(name: string, color: string): StyleSpecification {
    return {
        version: 8,
        name,
        schema: {
            background: { default: color },
        },
        sources: {},
        layers: [
            {
                id: 'background',
                type: 'background',
                paint: { 'background-color': ['config', 'background'] },
            },
        ],
    };
}

const firstConfigStyle = createConfigStyle('First', '#f2efe9');
const secondConfigStyle = createConfigStyle('Second', '#2b2b2b');
// Styles with a schema are imported as 'basemap'
const config = { basemap: { background: '#ff0000' } };

export function Config() {
    const [mapStyle, setMapStyle] = useState(firstConfigStyle);
    return (
        <DistrictMap
            mapStyle={mapStyle}
            config={config}
            readStatus={readConfig}
        >
            <div className={styles.controls}>
                <StoryButton
                    name={firstConfigStyle}
                    onClick={setMapStyle}
                >
                    First
                </StoryButton>
                <StoryButton
                    name={secondConfigStyle}
                    onClick={setMapStyle}
                >
                    Second
                </StoryButton>
                <span data-testid="mapbox-version">{mapboxgl.version}</span>
            </div>
        </DistrictMap>
    );
}

export default {
    title: 'Adversarial/Style Inputs',
};
