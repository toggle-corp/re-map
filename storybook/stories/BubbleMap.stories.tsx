import React from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { CircleLayerSpecification, Map as MapboxMap } from 'mapbox-gl';

import {
    countUnique,
    geoJsonSourceOptions,
    getReMapLayerIds,
    lightStyle,
    mapOptions,
    nepalBounds,
    pointsGeoJson,
} from './common';
import { MapStatus } from './helpers';
import styles from './styles.module.css';

const circleLayerOptions: Omit<CircleLayerSpecification, 'id' | 'source'> = {
    type: 'circle',
    paint: {
        'circle-opacity': 0.7,
        'circle-color': '#1a3ed0',
        'circle-radius': [
            'interpolate',
            ['linear'],
            ['get', 'size'],
            0,
            0,
            100,
            30,
        ],
    },
};

function read(map: MapboxMap) {
    return {
        layers: getReMapLayerIds(map),
        rendered: map.getLayer('points›circle')
            ? countUnique(map.queryRenderedFeatures({ layers: ['points›circle'] }))
            : 0,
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
                    sourceKey="points"
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={pointsGeoJson}
                >
                    <MapLayer
                        layerKey="circle"
                        layerOptions={circleLayerOptions}
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
        </div>
    );
}

export default {
    title: 'Type/Bubble Map',
};
