import React, { useCallback, useState } from 'react';
import Map, {
    MapContainer,
    MapImage,
    MapLayer,
    MapOrder,
    MapSource,
    MapBounds,
    MapState,
} from '@togglecorp/re-map';
import type {
    CircleLayerSpecification,
    FillLayerSpecification,
    Map as MapboxMap,
    SymbolLayerSpecification,
} from 'mapbox-gl';

import {
    countUnique,
    darkStyle,
    geoJsonSourceOptions,
    getReMapLayerIds,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
    pointsGeoJson,
    regionLineLayerOptions,
} from './common';
import {
    EventLog, MapStatus, StoryButton, useEventLog,
} from './helpers';
import pinUrl from './pin.png';
import styles from './styles.module.css';

const fillLayerOptions: Omit<FillLayerSpecification, 'id' | 'source'> = {
    type: 'fill',
    paint: {
        'fill-color': ['interpolate', ['linear'], ['number', ['feature-state', 'weight'], 0], 0, '#ffffff', 100, '#1a3ed0'],
    },
};

const circleLayerOptions: Omit<CircleLayerSpecification, 'id' | 'source'> = {
    type: 'circle',
    paint: {
        'circle-color': '#d01a3e',
        'circle-radius': 12,
    },
};

const iconLayerOptions: Omit<SymbolLayerSpecification, 'id' | 'source'> = {
    type: 'symbol',
    layout: {
        'icon-image': ['case', ['>', ['get', 'size'], 30], 'pin-url', 'pin-inline'],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
    },
};

// A 16x16 solid green square
const inlineImage = {
    width: 16,
    height: 16,
    data: new Uint8Array(16 * 16 * 4).map((_, index) => [0x2e, 0x9e, 0x4f, 0xff][index % 4]),
};

const districtIds = nepalGeoJson.features.map((feature) => Number(feature.id));
const initialAttributes = districtIds.map((id) => ({ id, value: (id * 37) % 101 }));
const updatedAttributes = initialAttributes
    .slice(0, 40)
    .map(({ id, value }) => ({ id, value: 100 - value }));

// Bottom to top, the reverse of the order the layers are added in
const reversed = ['points›icons', 'points›circle', 'region›line', 'region›fill'];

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
        style: map.getStyle()?.name,
        layers: getReMapLayerIds(map),
        weights,
        images: [map.hasImage('pin-url'), map.hasImage('pin-inline')],
        icons: map.getLayer('points›icons')
            ? countUnique(map.queryRenderedFeatures({ layers: ['points›icons'] }))
            : 0,
    };
}

// MapState, MapImage, beneath and MapOrder across style switches
export function Default() {
    const [events, log] = useEventLog();
    const [mapStyle, setMapStyle] = useState(lightStyle);
    const [attributes, setAttributes] = useState(initialAttributes);
    const [ordering, setOrdering] = useState<string[] | undefined>(undefined);

    const handleImageLoad = useCallback(
        (loaded: boolean, name: string) => log(`${loaded ? 'loaded' : 'removed'}: ${name}`),
        [log],
    );

    return (
        <div className={styles.story}>
            <Map
                mapStyle={mapStyle}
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
                <MapImage
                    name="pin-url"
                    url={pinUrl}
                    onLoad={handleImageLoad}
                />
                <MapImage
                    name="pin-inline"
                    image={inlineImage}
                    onLoad={handleImageLoad}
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
                        layerOptions={regionLineLayerOptions}
                    />
                    <MapState
                        attributes={attributes}
                        attributeKey="weight"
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
                        beneath="region›line"
                    />
                    <MapLayer
                        layerKey="icons"
                        layerOptions={iconLayerOptions}
                    />
                </MapSource>
                <MapOrder ordering={ordering} />
                <MapStatus read={read} />
            </Map>
            <div className={styles.controls}>
                <StoryButton
                    name={lightStyle}
                    onClick={setMapStyle}
                >
                    Light
                </StoryButton>
                <StoryButton
                    name={darkStyle}
                    onClick={setMapStyle}
                >
                    Dark
                </StoryButton>
                <StoryButton
                    name={updatedAttributes}
                    onClick={setAttributes}
                >
                    Update values
                </StoryButton>
                <StoryButton
                    name={reversed}
                    onClick={setOrdering}
                >
                    Reverse order
                </StoryButton>
            </div>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Adversarial/Style Switch State',
};
