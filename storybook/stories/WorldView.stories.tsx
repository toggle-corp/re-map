import React, { useCallback } from 'react';
import Map, { MapContainer, MapLayer, MapSource } from '@togglecorp/re-map';
import type { GeoJSONFeature, Map as MapboxMap } from 'mapbox-gl';

import {
    geoJsonSourceOptions,
    lightStyle,
    mapOptions,
    regionFillLayerOptions,
} from './common';
import { EventLog, MapStatus, useEventLog } from './helpers';
import styles from './styles.module.css';

function box(
    name: string,
    [west, south, east, north]: number[],
): GeoJSON.Feature<GeoJSON.Polygon> {
    return {
        type: 'Feature',
        properties: { name },
        geometry: {
            type: 'Polygon',
            coordinates: [[
                [west, south],
                [east, south],
                [east, north],
                [west, north],
                [west, south],
            ]],
        },
    };
}

const boxes: GeoJSON.FeatureCollection<GeoJSON.Polygon> = {
    type: 'FeatureCollection',
    features: [
        box('west', [-60, -10, -30, 20]),
        box('middle', [10, -10, 40, 20]),
        box('east', [70, 20, 100, 45]),
        box('north', [0, 45, 40, 60]),
    ],
};

function read(map: MapboxMap) {
    const bounds = map.getBounds();
    return {
        // mapbox-gl v1 has no projections, it is always mercator
        projection: map.getProjection?.()?.name ?? 'mercator',
        zoom: map.getZoom(),
        width: bounds ? bounds.getEast() - bounds.getWest() : undefined,
    };
}

// The whole world at a low zoom, where mapbox-gl v3 could use a globe
export function Default() {
    const [events, log] = useEventLog();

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
                mapOptions={{ ...mapOptions, center: [20, 20] }}
                scaleControlShown
                navControlShown
            >
                <MapContainer className={styles.map} />
                <MapSource
                    sourceKey="boxes"
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={boxes}
                >
                    <MapLayer
                        layerKey="fill"
                        layerOptions={regionFillLayerOptions}
                        onClick={handleClick}
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Adversarial/World View',
};
