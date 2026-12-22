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
import { MapStatus } from './helpers';
import styles from './styles.module.css';

const tooltipOptions: PopupOptions = {
    closeOnClick: false,
    closeButton: false,
    offset: 12,
};

export function Default() {
    const [hovered, setHovered] = useState<{ name: string, lngLat: LngLat }>();

    const handleMouseEnter = useCallback(
        (feature: GeoJSONFeature, lngLat: LngLat) => {
            setHovered({ name: getDistrictName(feature), lngLat });
        },
        [],
    );

    const handleMouseLeave = useCallback(
        () => {
            setHovered(undefined);
        },
        [],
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
                {hovered && (
                    <MapPopup
                        coordinates={hovered.lngLat}
                        popupOptions={tooltipOptions}
                        trackPointer
                        hidden={false}
                    >
                        <div>{hovered.name}</div>
                    </MapPopup>
                )}
                <MapStatus />
            </Map>
        </div>
    );
}

export default {
    title: 'Basic/With Hover Interaction and Popup',
};
