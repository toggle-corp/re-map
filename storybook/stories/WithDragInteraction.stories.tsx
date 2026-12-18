import React, { useCallback, useState } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
    Dragging,
} from '@togglecorp/re-map';
import type { CircleLayerSpecification, LngLat, Map as MapboxMap } from 'mapbox-gl';

import {
    geoJsonSourceOptions,
    lightStyle,
    mapOptions,
    nepalBounds,
    pointsGeoJson,
} from './common';
import { EventLog, MapStatus, useEventLog } from './helpers';
import styles from './styles.module.css';

const circleLayerOptions: Omit<CircleLayerSpecification, 'id' | 'source'> = {
    type: 'circle',
    paint: {
        'circle-opacity': 0.7,
        'circle-color': '#1a3ed0',
        'circle-radius': 8,
    },
};

function movePoint(
    points: GeoJSON.FeatureCollection<GeoJSON.Point>,
    id: Dragging['id'],
    lngLat: LngLat,
) {
    return {
        ...points,
        features: points.features.map((feature) => (
            feature.id === id
                ? { ...feature, geometry: { type: 'Point' as const, coordinates: [lngLat.lng, lngLat.lat] } }
                : feature
        )),
    };
}

function read(map: MapboxMap) {
    const { lng, lat } = map.getCenter();
    return {
        center: [+lng.toFixed(3), +lat.toFixed(3)],
    };
}

export function Default() {
    const [events, log] = useEventLog();
    const [points, setPoints] = useState(pointsGeoJson);

    const handleDrag = useCallback(
        (feature: Dragging, lngLat: LngLat) => {
            setPoints((oldPoints) => movePoint(oldPoints, feature.id, lngLat));
        },
        [],
    );

    const handleDragEnd = useCallback(
        (feature: Dragging, lngLat: LngLat) => {
            setPoints((oldPoints) => movePoint(oldPoints, feature.id, lngLat));
            log(`dragend: ${feature.id} ${lngLat.lng.toFixed(3)},${lngLat.lat.toFixed(3)}`);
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
                    sourceKey="points"
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={points}
                >
                    <MapLayer
                        layerKey="circle"
                        layerOptions={circleLayerOptions}
                        onDrag={handleDrag}
                        onDragEnd={handleDragEnd}
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Basic/With Drag Interaction',
};
