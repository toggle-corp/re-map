import React, { useCallback, useState } from 'react';
import Map, {
    MapContainer,
    MapImage,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { Map as MapboxMap, SymbolLayerSpecification } from 'mapbox-gl';

import {
    countUnique,
    geoJsonSourceOptions,
    lightStyle,
    mapOptions,
    nepalBounds,
    pointsGeoJson,
} from './common';
import { EventLog, MapStatus, useEventLog } from './helpers';
import pinUrl from './pin.png';
import styles from './styles.module.css';

// A 16x16 solid green square
const inlineImage = {
    width: 16,
    height: 16,
    data: new Uint8Array(16 * 16 * 4).map((_, index) => [0x2e, 0x9e, 0x4f, 0xff][index % 4]),
};

const iconLayerOptions: Omit<SymbolLayerSpecification, 'id' | 'source'> = {
    type: 'symbol',
    layout: {
        'icon-image': ['case', ['>', ['get', 'size'], 30], 'pin-url', 'pin-inline'],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
    },
};

function read(map: MapboxMap) {
    return {
        images: {
            'pin-url': map.hasImage('pin-url'),
            'pin-inline': map.hasImage('pin-inline'),
        },
        rendered: map.getLayer('points›icons')
            ? countUnique(map.queryRenderedFeatures({ layers: ['points›icons'] }))
            : 0,
    };
}

export function Default() {
    const [events, log] = useEventLog();
    const [loadedImages, setLoadedImages] = useState<string[]>([]);

    const handleImageLoad = useCallback(
        (loaded: boolean, name: string) => {
            log(`${loaded ? 'loaded' : 'removed'}: ${name}`);
            setLoadedImages((oldImages) => (
                loaded
                    ? [...oldImages, name]
                    : oldImages.filter((image) => image !== name)
            ));
        },
        [log],
    );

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
                {loadedImages.length === 2 && (
                    <MapSource
                        sourceKey="points"
                        sourceOptions={geoJsonSourceOptions}
                        geoJson={pointsGeoJson}
                    >
                        <MapLayer
                            layerKey="icons"
                            layerOptions={iconLayerOptions}
                        />
                    </MapSource>
                )}
                <MapStatus read={read} />
            </Map>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Basic/Map Image',
};
