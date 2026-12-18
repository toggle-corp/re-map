import React, { useCallback, useState } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
    MapPopup,
} from '@togglecorp/re-map';
import type { GeoJSONFeature, LngLat, PopupOptions } from 'mapbox-gl';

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

const popupOptions: PopupOptions = {
    closeButton: true,
    closeOnClick: false,
};

export function Default() {
    const [events, log] = useEventLog();
    const [clicked, setClicked] = useState<{ name: string, lngLat: LngLat }>();

    const handleClick = useCallback(
        (feature: GeoJSONFeature, lngLat: LngLat) => {
            const name = getDistrictName(feature);
            setClicked({ name, lngLat });
            log(`click: ${name}`);
            return true;
        },
        [log],
    );

    const handleHide = useCallback(
        () => {
            setClicked(undefined);
            log('hide');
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
                {clicked && (
                    <MapPopup
                        coordinates={clicked.lngLat}
                        popupOptions={popupOptions}
                        onHide={handleHide}
                        hidden={false}
                        trackPointer={false}
                    >
                        <div>{clicked.name}</div>
                    </MapPopup>
                )}
                <MapStatus />
            </Map>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Basic/With Click Interaction and Popup',
};
