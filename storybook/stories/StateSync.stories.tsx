import React, { useCallback, useState } from 'react';
import Map, {
    MapContainer,
    MapImage,
    MapSource,
    MapBounds,
    MapPopup,
    MapState,
} from '@togglecorp/re-map';
import type { LngLatLike, Map as MapboxMap, PopupOptions } from 'mapbox-gl';

import {
    darkStyle,
    geoJsonSourceOptions,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
} from './common';
import {
    EventLog,
    MapStatus,
    StoryButton,
    useEventLog,
} from './helpers';
import pinUrl from './pin.png?no-inline';
import styles from './styles.module.css';

const popupOptions: PopupOptions = {
    closeButton: true,
    closeOnClick: false,
};

const dolpa: LngLatLike = [83.032, 29.202];
const mustang: LngLatLike = [83.942, 29.067];

// A popup whose handler, content, position and visibility change
export function Popup() {
    const [events, log] = useEventLog();
    const [renderCount, setRenderCount] = useState(1);
    const [hidden, setHidden] = useState(false);
    const [coordinates, setCoordinates] = useState(dolpa);

    const handleHide = useCallback(
        () => log(`hide ${renderCount}`),
        [log, renderCount],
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
                <MapPopup
                    coordinates={coordinates}
                    popupOptions={popupOptions}
                    onHide={handleHide}
                    hidden={hidden}
                    trackPointer={false}
                >
                    <div>{`Content ${renderCount}`}</div>
                </MapPopup>
                <MapStatus />
            </Map>
            <div className={styles.controls}>
                <StoryButton
                    name={renderCount + 1}
                    onClick={setRenderCount}
                >
                    Update
                </StoryButton>
                <StoryButton
                    name={!hidden}
                    onClick={setHidden}
                >
                    Toggle hidden
                </StoryButton>
                <StoryButton
                    name={mustang}
                    onClick={setCoordinates}
                >
                    Move to Mustang
                </StoryButton>
            </div>
            <EventLog events={events} />
        </div>
    );
}

function readImage(map: MapboxMap) {
    return { style: map.getStyle()?.name, image: map.hasImage('pin') };
}

// A url image whose handler and style change
export function Image() {
    const [events, log] = useEventLog();
    const [renderCount, setRenderCount] = useState(1);
    const [mapStyle, setMapStyle] = useState(lightStyle);

    const handleLoad = useCallback(
        (loaded: boolean) => log(`${loaded ? 'loaded' : 'removed'} ${renderCount}`),
        [log, renderCount],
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
                <MapImage
                    name="pin"
                    url={pinUrl}
                    onLoad={handleLoad}
                />
                <MapStatus read={readImage} />
            </Map>
            <div className={styles.controls}>
                <StoryButton
                    name={renderCount + 1}
                    onClick={setRenderCount}
                >
                    {`Update ${renderCount}`}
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

const initialAttributes = [{ id: 1, value: 10 }, { id: 2, value: 20 }];
const updatedAttributes = [{ id: 2, value: 200 }, { id: 3, value: 300 }];

function readStates(map: MapboxMap) {
    // NOTE: getFeatureState logs an error until the source is added
    if (!map.getSource('region')) {
        return undefined;
    }
    return [1, 2, 3].map((id) => map.getFeatureState({ source: 'region', id }) ?? {});
}

// Feature state whose attributes and key change before it unmounts
export function State() {
    const [attributes, setAttributes] = useState(initialAttributes);
    const [attributeKey, setAttributeKey] = useState('weight');
    const [stateShown, setStateShown] = useState(true);

    return (
        <div className={styles.story}>
            <Map
                mapStyle={lightStyle}
                mapOptions={mapOptions}
                scaleControlShown
                navControlShown
            >
                <MapContainer className={styles.map} />
                <MapSource
                    sourceKey="region"
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={nepalGeoJson}
                >
                    {stateShown && (
                        <MapState
                            attributes={attributes}
                            attributeKey={attributeKey}
                        />
                    )}
                </MapSource>
                <MapStatus read={readStates} />
            </Map>
            <div className={styles.controls}>
                <StoryButton
                    name={updatedAttributes}
                    onClick={setAttributes}
                >
                    Update values
                </StoryButton>
                <StoryButton
                    name="size"
                    onClick={setAttributeKey}
                >
                    Rename key
                </StoryButton>
                <StoryButton
                    name={!stateShown}
                    onClick={setStateShown}
                >
                    Toggle state
                </StoryButton>
            </div>
        </div>
    );
}

export default {
    title: 'Adversarial/State Sync',
};
