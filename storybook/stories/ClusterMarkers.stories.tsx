import React, { useCallback } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { CircleLayerSpecification, Map as MapboxMap } from 'mapbox-gl';

import {
    countUnique,
    lightStyle,
    mapOptions,
    nepalBounds,
    pointsGeoJson,
} from './common';
import { MapStatus } from './helpers';
import styles from './styles.module.css';

const pointLayerOptions: Omit<CircleLayerSpecification, 'id' | 'source'> = {
    type: 'circle',
    filter: ['!', ['has', 'point_count']],
    paint: {
        'circle-color': '#d01a3e',
        'circle-radius': 6,
    },
};

function read(map: MapboxMap) {
    const markers = Array.from(document.querySelectorAll('[data-cluster-size]'));
    return {
        markers: markers.length,
        clustered: markers.reduce((sum, marker) => sum + Number(marker.getAttribute('data-cluster-size')), 0),
        unclustered: map.getLayer('points›point')
            ? countUnique(map.queryRenderedFeatures({ layers: ['points›point'] }))
            : 0,
    };
}

// Clustered points where each cluster is drawn as a DOM marker
export function Default() {
    const createMarkerElement = useCallback(
        (properties: Record<string, unknown>) => {
            const element = document.createElement('div');
            element.textContent = String(properties.point_count);
            element.setAttribute('data-cluster-size', String(properties.point_count));
            return element;
        },
        [],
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
                    sourceKey="points"
                    sourceOptions={{ type: 'geojson', cluster: true, clusterRadius: 60 }}
                    geoJson={pointsGeoJson}
                    createMarkerElement={createMarkerElement}
                >
                    <MapLayer
                        layerKey="point"
                        layerOptions={pointLayerOptions}
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
        </div>
    );
}

export default {
    title: 'Adversarial/Cluster Markers',
};
