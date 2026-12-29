import React, { useState } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
    MapState,
} from '@togglecorp/re-map';
import type {
    FillLayerSpecification,
    LineLayerSpecification,
    Map as MapboxMap,
} from 'mapbox-gl';

import {
    geoJsonSourceOptions,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
} from './common';
import { MapStatus, StoryButton } from './helpers';
import styles from './styles.module.css';

const fillLayerOptions: Omit<FillLayerSpecification, 'id' | 'source'> = {
    type: 'fill',
    paint: {
        'fill-opacity': 0.7,
        'fill-color': [
            'interpolate',
            ['linear'],
            ['number', ['feature-state', 'weight'], 0],
            0,
            '#a50026',
            50,
            '#ffffbf',
            100,
            '#313695',
        ],
    },
};

const lineLayerOptions: Omit<LineLayerSpecification, 'id' | 'source'> = {
    type: 'line',
    paint: {
        'line-color': '#000000',
        'line-width': 1,
    },
};

const districtIds = nepalGeoJson.features.map((feature) => Number(feature.id));

// Every district gets a weight first, the update keeps only the first 40
const initialAttributes = districtIds.map((id) => ({ id, value: (id * 37) % 101 }));
const updatedAttributes = initialAttributes
    .slice(0, 40)
    .map(({ id, value }) => ({ id, value: 100 - value }));

function read(map: MapboxMap) {
    const weights: Record<number, unknown> = {};
    // NOTE: getFeatureState logs an error until the source is added
    const ids = map.getSource('region') ? districtIds : [];
    ids.forEach((id) => {
        const weight = map.getFeatureState({ source: 'region', id })?.weight;
        if (weight !== undefined) {
            weights[id] = weight;
        }
    });
    return {
        count: Object.keys(weights).length,
        weights,
    };
}

export function Default() {
    const [attributes, setAttributes] = useState(initialAttributes);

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
                    <MapState
                        attributes={attributes}
                        attributeKey="weight"
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
            <div className={styles.controls}>
                <StoryButton
                    name={updatedAttributes}
                    onClick={setAttributes}
                >
                    Update values
                </StoryButton>
            </div>
        </div>
    );
}

export default {
    title: 'Type/Choropleth Map',
};
