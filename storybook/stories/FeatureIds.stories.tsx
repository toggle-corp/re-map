import React, { useCallback } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { GeoJSONFeature, GeoJSONSourceSpecification, Map as MapboxMap } from 'mapbox-gl';

import {
    lightStyle,
    mapOptions,
    nepalBounds,
    regionFillLayerOptions,
} from './common';
import { EventLog, MapStatus, useEventLog } from './helpers';
import styles from './styles.module.css';

function box(
    west: number,
    name: string,
    id: string | number | undefined,
): GeoJSON.Feature<GeoJSON.Polygon> {
    const east = west + 1.8;
    return {
        type: 'Feature',
        ...(id !== undefined ? { id } : {}),
        properties: { name, code: `code-${name}` },
        geometry: {
            type: 'Polygon',
            coordinates: [[[west, 27], [east, 27], [east, 30], [west, 30], [west, 27]]],
        },
    };
}

// Four boxes across Nepal, west to east, with awkward ids
const boxes: GeoJSON.FeatureCollection<GeoJSON.Polygon> = {
    type: 'FeatureCollection',
    features: [
        box(80.2, 'zero', 0),
        box(82.2, 'numeric-string', '7'),
        box(84.2, 'string', 'abc'),
        box(86.2, 'none', undefined),
    ],
};

// NOTE: feature state keys ids as strings, so 7 also matches '7'
const candidateIds = [0, 7, 'abc', 'code-zero', 'code-numeric-string', 'code-string', 'code-none'];

function read(map: MapboxMap) {
    // NOTE: getFeatureState logs an error until the source is added
    if (!map.getSource('boxes')) {
        return { hovered: [] };
    }
    return {
        hovered: candidateIds.filter(
            (id) => map.getFeatureState({ source: 'boxes', id })?.hovered,
        ),
    };
}

function FeatureIdMap(props: { sourceOptions: GeoJSONSourceSpecification }) {
    const { sourceOptions } = props;
    const [events, log] = useEventLog();

    const handleMouseEnter = useCallback(
        (feature: GeoJSONFeature) => {
            log(`enter: ${feature.properties?.name} (${JSON.stringify(feature.id)})`);
        },
        [log],
    );
    const handleMouseLeave = useCallback(() => log('leave'), [log]);
    const handleClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`click: ${feature.properties?.name}`);
            return true;
        },
        [log],
    );

    return (
        <div className={styles.story}>
            <Map
                mapStyle={lightStyle}
                mapOptions={mapOptions}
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
                    sourceKey="boxes"
                    sourceOptions={sourceOptions}
                    geoJson={boxes}
                >
                    <MapLayer
                        layerKey="fill"
                        layerOptions={regionFillLayerOptions}
                        onMouseEnter={handleMouseEnter}
                        onMouseLeave={handleMouseLeave}
                        onClick={handleClick}
                        hoverable
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
            <EventLog events={events} />
        </div>
    );
}

export function Default() {
    return <FeatureIdMap sourceOptions={{ type: 'geojson' }} />;
}

export function PromoteId() {
    return <FeatureIdMap sourceOptions={{ type: 'geojson', promoteId: 'code' }} />;
}

export default {
    title: 'Adversarial/Feature Ids',
};
