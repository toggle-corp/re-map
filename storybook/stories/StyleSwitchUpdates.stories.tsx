import React, { useCallback, useMemo, useState } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
    MapState,
} from '@togglecorp/re-map';
import type {
    CircleLayerSpecification,
    FillLayerSpecification,
    Map as MapboxMap,
} from 'mapbox-gl';

import {
    darkStyle,
    geoJsonSourceOptions,
    getReMapLayerIds,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
    pointsGeoJson,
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

const districtIds = nepalGeoJson.features.map((feature) => Number(feature.id));
const initialAttributes = districtIds.map((id) => ({ id, value: 1 }));
const updatedAttributes = districtIds.map((id) => ({ id, value: 2 }));

function read(map: MapboxMap) {
    // NOTE: getFeatureState logs an error until the source is added
    const ids = map.getSource('region') ? districtIds : [];
    return {
        style: map.getStyle()?.name,
        layers: getReMapLayerIds(map),
        color: map.getLayer('region›fill')
            ? map.getPaintProperty('region›fill', 'fill-color')
            : undefined,
        weights: [...new Set(ids.map((id) => map.getFeatureState({ source: 'region', id })?.weight))],
    };
}

function animateRadius(timestamp: number) {
    return { 'circle-radius': 6 + 3 * Math.sin(timestamp / 200) };
}

// Layer props, feature state and an animation that change around a style switch
export function Default() {
    const [mapStyle, setMapStyle] = useState(lightStyle);
    const [color, setColor] = useState('#a9bedc');
    const [attributes, setAttributes] = useState(initialAttributes);
    const [animated, setAnimated] = useState(false);

    const fillLayerOptions = useMemo(
        (): Omit<FillLayerSpecification, 'id' | 'source'> => ({
            type: 'fill',
            paint: { 'fill-color': color },
        }),
        [color],
    );

    // Outside a React event handler, React 17 commits each step on its own
    const runSteps = useCallback(
        (...steps: (() => void)[]) => {
            window.setTimeout(() => steps.forEach((step) => step()), 0);
        },
        [],
    );
    const handleDarkThenRecolor = useCallback(
        () => runSteps(() => setMapStyle(darkStyle), () => setColor('#e0a030')),
        [runSteps],
    );
    const handleDarkThenUpdateValues = useCallback(
        () => runSteps(() => setMapStyle(darkStyle), () => setAttributes(updatedAttributes)),
        [runSteps],
    );
    const handleAnimatedChange = useCallback(
        (event: React.ChangeEvent<HTMLInputElement>) => {
            setAnimated(event.target.checked);
        },
        [],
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
                <MapSource
                    sourceKey="region"
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={nepalGeoJson}
                >
                    <MapLayer
                        layerKey="fill"
                        layerOptions={fillLayerOptions}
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
                        onAnimationFrame={animated ? animateRadius : undefined}
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
            <div className={styles.controls}>
                <StoryButton
                    name={darkStyle}
                    onClick={setMapStyle}
                >
                    Dark
                </StoryButton>
                <button
                    type="button"
                    onClick={handleDarkThenRecolor}
                >
                    Dark then recolor
                </button>
                <button
                    type="button"
                    onClick={handleDarkThenUpdateValues}
                >
                    Dark then update values
                </button>
                <label>
                    <input
                        type="checkbox"
                        checked={animated}
                        onChange={handleAnimatedChange}
                    />
                    Animate
                </label>
            </div>
        </div>
    );
}

export default {
    title: 'Adversarial/Style Switch Updates',
};
