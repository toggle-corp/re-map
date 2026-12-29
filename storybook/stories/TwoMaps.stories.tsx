import React, {
    useCallback, useContext, useEffect, useState,
} from 'react';
import Map, {
    MapChildContext,
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { GeoJSONFeature } from 'mapbox-gl';

import {
    darkStyle,
    geoJsonSourceOptions,
    getDistrictName,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
    regionFillLayerOptions,
} from './common';
import { EventLog, StoryButton, useEventLog } from './helpers';
import styles from './styles.module.css';

// Exposes the map as window.reMaps[name] once its style is ready
function MapHandle(props: { name: string }) {
    const { name } = props;
    const { map, mapStyle } = useContext(MapChildContext);
    useEffect(
        () => {
            if (!map || !mapStyle) {
                return undefined;
            }
            window.reMaps = { ...window.reMaps, [name]: map };
            return () => {
                const { [name]: _, ...others } = window.reMaps ?? {};
                window.reMaps = others;
            };
        },
        [map, mapStyle, name],
    );
    return null;
}

interface DistrictMapProps {
    name: string;
    log: (event: string) => void;
}

function DistrictMap(props: DistrictMapProps) {
    const { name, log } = props;

    const handleClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`${name} click: ${getDistrictName(feature)}`);
            return true;
        },
        [log, name],
    );
    const handleMouseEnter = useCallback(
        (feature: GeoJSONFeature) => log(`${name} enter: ${getDistrictName(feature)}`),
        [log, name],
    );

    return (
        <Map
            mapStyle={name === 'a' ? lightStyle : darkStyle}
            mapOptions={mapOptions}
            scaleControlShown
            navControlShown
        >
            <MapContainer className={styles.smallMap} />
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
                    onMouseEnter={handleMouseEnter}
                    hoverable
                />
            </MapSource>
            <MapHandle name={name} />
        </Map>
    );
}

// Two maps with the same source and layer keys on one page
export function Default() {
    const [events, log] = useEventLog();
    const [firstShown, setFirstShown] = useState(true);

    return (
        <div className={styles.story}>
            {firstShown && <DistrictMap name="a" log={log} />}
            <DistrictMap name="b" log={log} />
            <div className={styles.controls}>
                <StoryButton
                    name={!firstShown}
                    onClick={setFirstShown}
                >
                    Toggle first map
                </StoryButton>
            </div>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Adversarial/Two Maps',
};
