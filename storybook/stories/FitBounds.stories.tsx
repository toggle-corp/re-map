import React, { useState } from 'react';
import Map, { MapContainer, MapBounds } from '@togglecorp/re-map';
import type { LngLatBoundsLike, Map as MapboxMap } from 'mapbox-gl';

import { lightStyle, mapOptions, nepalBounds } from './common';
import { MapStatus, StoryButton } from './helpers';
import styles from './styles.module.css';

const valleyBounds: LngLatBoundsLike = [85.18, 27.55, 85.55, 27.82];

function read(map: MapboxMap) {
    const bounds = map.getBounds();
    return {
        bounds: bounds?.toArray().flat().map((value) => +value.toFixed(2)),
        zoom: +map.getZoom().toFixed(2),
    };
}

export function Default() {
    const [bounds, setBounds] = useState(nepalBounds);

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
                    bounds={bounds}
                    padding={10}
                    duration={0}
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
                <StoryButton
                    name={valleyBounds}
                    onClick={setBounds}
                >
                    Kathmandu valley
                </StoryButton>
            </div>
        </div>
    );
}

export default {
    title: 'Basic/Fit Bounds',
};
