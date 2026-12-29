import React, { useCallback, useState } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { GeoJSONFeature, Map as MapboxMap, StyleSpecification } from 'mapbox-gl';

import {
    countUnique,
    getDistrictName,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
    regionFillLayerOptions,
} from './common';
import {
    EventLog, MapStatus, StoryButton, useEventLog,
} from './helpers';
import styles from './styles.module.css';

const districtIds = nepalGeoJson.features.map((feature) => Number(feature.id));

// A style that brings its own source and a filtered layer, only Karnali (6)
function createStyle(name: string, color: string): StyleSpecification {
    return {
        version: 8,
        name,
        sources: {
            'style-region': { type: 'geojson', data: nepalGeoJson },
        },
        layers: [
            {
                id: 'background',
                type: 'background',
                paint: { 'background-color': color },
            },
            {
                ...regionFillLayerOptions,
                id: 'style-fill',
                type: 'fill',
                source: 'style-region',
                filter: ['==', ['get', 'ADM1_EN'], '6'],
            },
        ],
    };
}

const lightStyle = createStyle('Light', '#f2efe9');
const darkStyle = createStyle('Dark', '#2b2b2b');

function read(map: MapboxMap) {
    // NOTE: getFeatureState logs an error until the source is added
    const ids = map.getSource('style-region') ? districtIds : [];
    return {
        style: map.getStyle()?.name,
        layers: (map.getStyle()?.layers ?? []).map((layer) => layer.id),
        sources: Object.keys(map.getStyle()?.sources ?? {}),
        hovered: ids.filter(
            (id) => map.getFeatureState({ source: 'style-region', id })?.hovered,
        ),
        rendered: map.getLayer('style-fill')
            ? countUnique(map.queryRenderedFeatures({ layers: ['style-fill'] }))
            : 0,
    };
}

export function Default() {
    const [events, log] = useEventLog();
    const [mapStyle, setMapStyle] = useState(lightStyle);
    const [sourceShown, setSourceShown] = useState(true);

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
                {sourceShown && (
                    <MapSource
                        sourceKey="style-region"
                        managed={false}
                    >
                        <MapLayer
                            layerKey="style-fill"
                            layerOptions={{ type: 'fill' }}
                            onClick={handleClick}
                            hoverable
                        />
                    </MapSource>
                )}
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
                <StoryButton
                    name={!sourceShown}
                    onClick={setSourceShown}
                >
                    Toggle source
                </StoryButton>
            </div>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Adversarial/Unmanaged Source',
};
