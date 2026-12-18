import React from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type {
    FillLayerSpecification,
    LineLayerSpecification,
    Map as MapboxMap,
} from 'mapbox-gl';

import {
    countUnique,
    geoJsonSourceOptions,
    getReMapLayerIds,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
} from './common';
import { MapStatus } from './helpers';
import styles from './styles.module.css';

const fillLayerOptions: Omit<FillLayerSpecification, 'id' | 'source'> = {
    type: 'fill',
    paint: {
        'fill-opacity': 0.7,
        'fill-color': '#a9bedc',
    },
};

const lineLayerOptions: Omit<LineLayerSpecification, 'id' | 'source'> = {
    type: 'line',
    paint: {
        'line-color': '#1a3ed0',
        'line-width': 2,
    },
};

function read(map: MapboxMap) {
    return {
        layers: getReMapLayerIds(map),
        sourceType: map.getSource('region')?.type,
        features: countUnique(map.querySourceFeatures('region')),
    };
}

export function Default() {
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
                    sourceKey="region"
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={nepalGeoJson}
                >
                    <MapLayer
                        layerKey="fill"
                        layerOptions={fillLayerOptions}
                    />
                    <MapLayer
                        layerKey="line"
                        layerOptions={lineLayerOptions}
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
        </div>
    );
}

export default {
    title: 'Source/GeoJSON Source',
};
