import React, { useCallback, useState } from 'react';
import Map, {
    MapContainer,
    MapImage,
    MapLayer,
    MapSource,
    MapBounds,
    MapPopup,
    MapState,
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
} from './common';
import {
    EventLog, MapStatus, StoryButton, useEventLog,
} from './helpers';
import pinUrl from './pin.png';
import styles from './styles.module.css';

const popupOptions: PopupOptions = {
    closeButton: true,
    closeOnClick: false,
};

const attributes = nepalGeoJson.features.map((feature) => ({ id: Number(feature.id), value: 1 }));

// A map with a popup, an image and feature state that can be unmounted at any time
export function Default() {
    const [events, log] = useEventLog();
    const [mapShown, setMapShown] = useState(true);
    const [mapKey, setMapKey] = useState(0);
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
    const handleImageLoad = useCallback(
        (loaded: boolean, name: string) => log(`${loaded ? 'loaded' : 'removed'}: ${name}`),
        [log],
    );

    // Mounts the map and unmounts it before its style can load
    const flashMap = useCallback(
        () => {
            setMapShown(true);
            window.setTimeout(() => setMapShown(false), 0);
        },
        [],
    );

    return (
        <div className={styles.story}>
            {mapShown && (
                <Map
                    key={mapKey}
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
                    <MapSource
                        sourceKey="region"
                        sourceOptions={geoJsonSourceOptions}
                        geoJson={nepalGeoJson}
                    >
                        <MapLayer
                            layerKey="fill"
                            layerOptions={regionFillLayerOptions}
                            onClick={handleClick}
                            hoverable
                        />
                        <MapState
                            attributes={attributes}
                            attributeKey="weight"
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
            )}
            <div className={styles.controls}>
                <StoryButton
                    name={!mapShown}
                    onClick={setMapShown}
                >
                    Toggle map
                </StoryButton>
                <button type="button" onClick={flashMap}>
                    Flash map
                </button>
                <StoryButton
                    name={mapKey + 1}
                    onClick={setMapKey}
                >
                    Remount
                </StoryButton>
            </div>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Adversarial/Map Unmount',
};
