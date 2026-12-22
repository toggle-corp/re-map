import React, { useCallback } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { GeoJSONFeature, Map as MapboxMap } from 'mapbox-gl';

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

const districtIds = nepalGeoJson.features.map((feature) => Number(feature.id));

function read(map: MapboxMap) {
    // NOTE: getFeatureState logs an error until the source is added
    const ids = map.getSource('region') ? districtIds : [];
    return {
        hovered: ids.filter(
            (id) => map.getFeatureState({ source: 'region', id })?.hovered,
        ),
    };
}

export function Default() {
    const [events, log] = useEventLog();

    const handleMouseEnter = useCallback(
        (feature: GeoJSONFeature) => {
            log(`enter: ${getDistrictName(feature)}`);
        },
        [log],
    );

    const handleMouseLeave = useCallback(
        () => {
            log('leave');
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
                        onMouseEnter={handleMouseEnter}
                        onMouseLeave={handleMouseLeave}
                        hoverable
                    />
                    <MapLayer
                        layerKey="line"
                        layerOptions={regionLineLayerOptions}
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Basic/With Hover Interaction',
};
