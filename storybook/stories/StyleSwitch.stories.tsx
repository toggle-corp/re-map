import React, { useCallback, useState } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { GeoJSONFeature, Map as MapboxMap } from 'mapbox-gl';

import {
    darkStyle,
    geoJsonSourceOptions,
    getDistrictName,
    getReMapLayerIds,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
    regionFillLayerOptions,
    regionLineLayerOptions,
} from './common';
import {
    EventLog, MapStatus, StoryButton, useEventLog,
} from './helpers';
import styles from './styles.module.css';

function read(map: MapboxMap) {
    return {
        style: map.getStyle()?.name,
        layers: getReMapLayerIds(map),
        sources: Object.keys(map.getStyle()?.sources ?? {}),
    };
}

export function Default() {
    const [events, log] = useEventLog();
    const [mapStyle, setMapStyle] = useState(lightStyle);

    const handleClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`click: ${getDistrictName(feature)}`);
            return true;
        },
        [log],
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
                        layerOptions={regionFillLayerOptions}
                        onClick={handleClick}
                    />
                    <MapLayer
                        layerKey="line"
                        layerOptions={regionLineLayerOptions}
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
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
            </div>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Basic/Style Switch',
};
