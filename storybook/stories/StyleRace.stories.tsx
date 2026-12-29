import React, { useCallback, useState } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type {
    CircleLayerSpecification,
    GeoJSONFeature,
    Map as MapboxMap,
    StyleSpecification,
} from 'mapbox-gl';

import {
    darkStyle,
    geoJsonSourceOptions,
    getDistrictName,
    getReMapLayerIds,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
    pointsGeoJson,
    regionFillLayerOptions,
    regionLineLayerOptions,
} from './common';
import {
    EventLog, MapStatus, StoryButton, useEventLog,
} from './helpers';
import styles from './styles.module.css';

const circleLayerOptions: Omit<CircleLayerSpecification, 'id' | 'source'> = {
    type: 'circle',
    paint: {
        'circle-color': '#d01a3e',
        'circle-radius': 6,
    },
};

// Same content as the light style, but a different object
const lightStyleCopy: StyleSpecification = JSON.parse(JSON.stringify(lightStyle));

function read(map: MapboxMap) {
    return {
        style: map.getStyle()?.name,
        layers: getReMapLayerIds(map),
        sources: Object.keys(map.getStyle()?.sources ?? {}),
    };
}

export function Default() {
    const [events, log] = useEventLog();
    const [mapShown, setMapShown] = useState(true);
    const [mapStyle, setMapStyle] = useState(lightStyle);
    const [pointsShown, setPointsShown] = useState(false);
    const [, setRenderCount] = useState(0);

    const handleClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`click: ${getDistrictName(feature)}`);
            return true;
        },
        [log],
    );

    // Outside a React event handler, React 17 commits each step on its own
    // and runs the pending effects of a step before the next one renders.
    // The extra renders flush the effects of the last step and of the layers
    // it mounts, so every step reaches the map before the next frame.
    const runSteps = useCallback(
        (...steps: (() => void)[]) => {
            window.setTimeout(
                () => {
                    steps.forEach((step) => step());
                    setRenderCount((count) => count + 1);
                    setRenderCount((count) => count + 1);
                },
                0,
            );
        },
        [],
    );
    const handleDarkThenLight = useCallback(
        () => runSteps(() => setMapStyle(darkStyle), () => setMapStyle(lightStyle)),
        [runSteps],
    );
    const handleDarkThenPoints = useCallback(
        () => runSteps(() => setMapStyle(darkStyle), () => setPointsShown(true)),
        [runSteps],
    );
    const handleDarkThenUnmount = useCallback(
        () => runSteps(() => setMapStyle(darkStyle), () => setMapShown(false)),
        [runSteps],
    );

    return (
        <div className={styles.story}>
            {mapShown && (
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
                            layerOptions={regionFillLayerOptions}
                            onClick={handleClick}
                            hoverable
                        />
                        <MapLayer
                            layerKey="line"
                            layerOptions={regionLineLayerOptions}
                        />
                    </MapSource>
                    {pointsShown && (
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
                    )}
                    <MapStatus read={read} />
                </Map>
            )}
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
                    name={lightStyleCopy}
                    onClick={setMapStyle}
                >
                    Light copy
                </StoryButton>
                <button
                    type="button"
                    onClick={handleDarkThenLight}
                >
                    Dark then Light
                </button>
                <button
                    type="button"
                    onClick={handleDarkThenPoints}
                >
                    Dark then points
                </button>
                <StoryButton
                    name={!pointsShown}
                    onClick={setPointsShown}
                >
                    Toggle points
                </StoryButton>
                <button
                    type="button"
                    onClick={handleDarkThenUnmount}
                >
                    Dark then unmount
                </button>
                <StoryButton
                    name={!mapShown}
                    onClick={setMapShown}
                >
                    Toggle map
                </StoryButton>
            </div>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Adversarial/Style Race',
};
