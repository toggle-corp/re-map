import React, { useCallback, useState } from 'react';
import Map, { MapContainer, MapBounds } from '@togglecorp/re-map';
import type { LngLatBoundsLike, Map as MapboxMap } from 'mapbox-gl';

import { lightStyle, mapOptions, nepalBounds } from './common';
import { MapStatus, StoryButton } from './helpers';
import styles from './styles.module.css';

const kathmanduBounds: LngLatBoundsLike = [85.18, 27.55, 85.55, 27.82];

function round(value: number) {
    return Math.round(value * 100) / 100;
}

function read(map: MapboxMap) {
    const bounds = map.getBounds();
    return {
        bounds: bounds
            ? [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()].map(round)
            : undefined,
        zoom: round(map.getZoom()),
    };
}

// Animated MapBounds whose bounds and container size can change mid flight
export function Default() {
    const [bounds, setBounds] = useState(nepalBounds);
    const [narrow, setNarrow] = useState(false);

    const flyTwice = useCallback(
        () => {
            setBounds(kathmanduBounds);
            window.setTimeout(() => setBounds(nepalBounds), 150);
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
                <MapContainer className={narrow ? styles.narrowMap : styles.map} />
                <MapBounds
                    bounds={bounds}
                    padding={{
                        top: 40, bottom: 10, left: 10, right: 10,
                    }}
                    duration={1000}
                />
                <MapStatus read={read} />
            </Map>
            <div className={styles.controls}>
                <StoryButton
                    name={nepalBounds}
                    onClick={setBounds}
                >
                    Nepal
                </StoryButton>
                <button type="button" onClick={flyTwice}>
                    Kathmandu then Nepal
                </button>
                <StoryButton
                    name={!narrow}
                    onClick={setNarrow}
                >
                    Toggle narrow
                </StoryButton>
            </div>
        </div>
    );
}

// The map is created in a hidden container and shown later
export function HiddenContainer() {
    const [shown, setShown] = useState(false);

    return (
        <div className={styles.story}>
            <Map
                mapStyle={lightStyle}
                mapOptions={mapOptions}
                scaleControlShown
                navControlShown
            >
                <MapContainer className={shown ? styles.map : styles.hiddenMap} />
                <MapBounds
                    bounds={nepalBounds}
                    padding={10}
                    duration={0}
                />
                <MapStatus read={read} />
            </Map>
            <div className={styles.controls}>
                <StoryButton
                    name
                    onClick={setShown}
                >
                    Show
                </StoryButton>
            </div>
        </div>
    );
}

export default {
    title: 'Adversarial/Map Bounds Edge Cases',
};
