import React, { useState } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapOrder,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { CircleLayerSpecification, Map as MapboxMap } from 'mapbox-gl';

import {
    geoJsonSourceOptions,
    getReMapLayerIds,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
    pointsGeoJson,
    regionFillLayerOptions,
    regionLineLayerOptions,
} from './common';
import { MapStatus, StoryButton } from './helpers';
import styles from './styles.module.css';

const circleLayerOptions: Omit<CircleLayerSpecification, 'id' | 'source'> = {
    type: 'circle',
    paint: {
        'circle-color': '#d01a3e',
        'circle-radius': 6,
    },
};

// Bottom to top, both differ from the order the layers are added in
const pointsBelow = ['points›circle', 'region›fill', 'region›line'];
const pointsAbove = ['region›line', 'region›fill', 'points›circle'];

function read(map: MapboxMap) {
    return {
        layers: getReMapLayerIds(map),
    };
}

export function Default() {
    const [ordering, setOrdering] = useState(pointsBelow);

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
                        layerOptions={regionFillLayerOptions}
                    />
                    <MapLayer
                        layerKey="line"
                        layerOptions={regionLineLayerOptions}
                    />
                </MapSource>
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
                <MapOrder ordering={ordering} />
                <MapStatus read={read} />
            </Map>
            <div className={styles.controls}>
                <StoryButton
                    name={pointsBelow}
                    onClick={setOrdering}
                >
                    Points below
                </StoryButton>
                <StoryButton
                    name={pointsAbove}
                    onClick={setOrdering}
                >
                    Points above
                </StoryButton>
            </div>
        </div>
    );
}

export default {
    title: 'Basic/Layer Order',
};
