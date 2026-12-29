import React, { useState } from 'react';
import Map, { MapContainer, MapCenter } from '@togglecorp/re-map';
import type { LngLatLike, Map as MapboxMap } from 'mapbox-gl';

import { lightStyle, mapOptions } from './common';
import { MapStatus, StoryButton } from './helpers';
import styles from './styles.module.css';

const kathmandu: LngLatLike = [85.324, 27.7172];
const pokhara: LngLatLike = [83.9856, 28.2096];

const centerOptions = {
    zoom: 6,
    duration: 300,
};

function read(map: MapboxMap) {
    const { lng, lat } = map.getCenter();
    return {
        center: [+lng.toFixed(2), +lat.toFixed(2)],
        zoom: +map.getZoom().toFixed(2),
    };
}

export function Default() {
    const [center, setCenter] = useState(kathmandu);

    return (
        <div className={styles.story}>
            <Map
                mapStyle={lightStyle}
                mapOptions={mapOptions}
                scaleControlShown
                navControlShown
            >
                <MapContainer className={styles.map} />
                <MapCenter
                    center={center}
                    centerOptions={centerOptions}
                />
                <MapStatus read={read} />
            </Map>
            <div className={styles.controls}>
                <StoryButton
                    name={kathmandu}
                    onClick={setCenter}
                >
                    Kathmandu
                </StoryButton>
                <StoryButton
                    name={pokhara}
                    onClick={setCenter}
                >
                    Pokhara
                </StoryButton>
            </div>
        </div>
    );
}

export default {
    title: 'Basic/Fly to Location',
};
