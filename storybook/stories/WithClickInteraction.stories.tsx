import React, { useCallback } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { GeoJSONFeature } from 'mapbox-gl';

import {
    geoJsonSourceOptions,
    getDistrictName,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
    regionFillLayerOptions,
    regionLineLayerOptions,
} from './common';
import { EventLog, MapStatus, useEventLog } from './helpers';
import styles from './styles.module.css';

export function Default() {
    const [events, log] = useEventLog();

    const handleClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`click: ${getDistrictName(feature)} (${feature.id})`);
            return true;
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
                <MapSource
                    sourceKey="region"
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={nepalGeoJson}
                >
                    <MapLayer
                        layerKey="fill"
                        layerOptions={regionFillLayerOptions}
                        onClick={handleClick}
                    />
                    <MapLayer
                        layerKey="line"
                        layerOptions={regionLineLayerOptions}
                    />
                </MapSource>
                <MapStatus />
            </Map>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Basic/With Click Interaction',
};
