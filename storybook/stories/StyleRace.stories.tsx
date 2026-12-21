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
import { EventLog, MapStatus, useEventLog } from './helpers';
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
    const runSteps = (...steps: (() => void)[]) => {
        window.setTimeout(
            () => {
                steps.forEach((step) => step());
                setRenderCount((count) => count + 1);
                setRenderCount((count) => count + 1);
            },
            0,
        );
    };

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
                <button type="button" onClick={() => setMapStyle(lightStyle)}>
                    Light
                </button>
                <button type="button" onClick={() => setMapStyle(darkStyle)}>
                    Dark
                </button>
                <button type="button" onClick={() => setMapStyle(lightStyleCopy)}>
                    Light copy
                </button>
                <button
                    type="button"
                    onClick={() => runSteps(
                        () => setMapStyle(darkStyle),
                        () => setMapStyle(lightStyle),
                    )}
                >
                    Dark then Light
                </button>
                <button
                    type="button"
                    onClick={() => runSteps(
                        () => setMapStyle(darkStyle),
                        () => setPointsShown(true),
                    )}
                >
                    Dark then points
                </button>
                <button type="button" onClick={() => setPointsShown((value) => !value)}>
                    Toggle points
                </button>
                <button
                    type="button"
                    onClick={() => runSteps(
                        () => setMapStyle(darkStyle),
                        () => setMapShown(false),
                    )}
                >
                    Dark then unmount
                </button>
                <button type="button" onClick={() => setMapShown((value) => !value)}>
                    Toggle map
                </button>
            </div>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Adversarial/Style Race',
};
