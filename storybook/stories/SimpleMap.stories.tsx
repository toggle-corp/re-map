import React from 'react';
import Map, { MapContainer } from '@togglecorp/re-map';
import type { Map as MapboxMap } from 'mapbox-gl';

import { lightStyle, mapOptions } from './common';
import { MapStatus } from './helpers';
import styles from './styles.module.css';

function read(map: MapboxMap) {
    return {
        loaded: map.loaded(),
        style: map.getStyle()?.name,
    };
}

export function Default() {
    return (
        <div className={styles.story}>
            <Map
                mapStyle={lightStyle}
                mapOptions={mapOptions}
                scaleControlShown
                navControlShown
            >
                <MapContainer className={styles.map} />
                <MapStatus read={read} />
            </Map>
        </div>
    );
}

export default {
    title: 'Basic/Simple Map',
};
