import React, { useCallback, useState } from 'react';
import Map, {
    MapContainer,
    MapLayer,
    MapSource,
    MapBounds,
} from '@togglecorp/re-map';
import type { CircleLayerSpecification, GeoJSONFeature, Map as MapboxMap } from 'mapbox-gl';

import {
    geoJsonSourceOptions,
    getDistrictName,
    lightStyle,
    mapOptions,
    nepalBounds,
    nepalGeoJson,
    pointsGeoJson,
    regionFillLayerOptions,
} from './common';
import { EventLog, MapStatus, useEventLog } from './helpers';
import styles from './styles.module.css';

const circleLayerOptions: Omit<CircleLayerSpecification, 'id' | 'source'> = {
    type: 'circle',
    paint: {
        'circle-color': ['case', ['boolean', ['feature-state', 'hovered'], false], '#000000', '#d01a3e'],
        'circle-radius': 10,
    },
};

const districtIds = nepalGeoJson.features.map((feature) => Number(feature.id));
const pointIds = pointsGeoJson.features.map((feature) => Number(feature.id));

function hoveredIds(map: MapboxMap, source: string, ids: number[]) {
    // NOTE: getFeatureState logs an error until the source is added
    if (!map.getSource(source)) {
        return [];
    }
    return ids.filter((id) => map.getFeatureState({ source, id })?.hovered);
}

function read(map: MapboxMap) {
    return {
        regions: hoveredIds(map, 'region', districtIds),
        points: hoveredIds(map, 'points', pointIds),
    };
}

// A district fill with clickable, hoverable points drawn above it
export function Default() {
    const [events, log] = useEventLog();
    const [pointsStop, setPointsStop] = useState(false);

    const handleRegionClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`click fill: ${getDistrictName(feature)}`);
            return false;
        },
        [log],
    );
    const handlePointClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`click point: ${feature.id}`);
            return pointsStop;
        },
        [log, pointsStop],
    );
    const handleRegionDoubleClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`dblclick fill: ${getDistrictName(feature)}`);
            return false;
        },
        [log],
    );
    const handlePointDoubleClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`dblclick point: ${feature.id}`);
            return pointsStop;
        },
        [log, pointsStop],
    );
    const handleRegionEnter = useCallback(
        (feature: GeoJSONFeature) => log(`enter fill: ${getDistrictName(feature)}`),
        [log],
    );
    const handlePointEnter = useCallback(
        (feature: GeoJSONFeature) => log(`enter point: ${feature.id}`),
        [log],
    );
    const handleRegionLeave = useCallback(() => log('leave fill'), [log]);
    const handlePointLeave = useCallback(() => log('leave point'), [log]);
    const handlePointsStopChange = useCallback(
        (event: React.ChangeEvent<HTMLInputElement>) => {
            setPointsStop(event.target.checked);
        },
        [],
    );

    return (
        <div className={styles.story}>
            <Map
                mapStyle={lightStyle}
                mapOptions={{ ...mapOptions, doubleClickZoom: false }}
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
                        onClick={handleRegionClick}
                        onDoubleClick={handleRegionDoubleClick}
                        onMouseEnter={handleRegionEnter}
                        onMouseLeave={handleRegionLeave}
                        hoverable
                    />
                </MapSource>
                <MapSource
                    sourceKey="points"
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={pointsGeoJson}
                >
                    <MapLayer
                        layerKey="circle"
                        layerOptions={circleLayerOptions}
                        onClick={handlePointClick}
                        onDoubleClick={handlePointDoubleClick}
                        onMouseEnter={handlePointEnter}
                        onMouseLeave={handlePointLeave}
                        hoverable
                    />
                </MapSource>
                <MapStatus read={read} />
            </Map>
            <div className={styles.controls}>
                <label>
                    <input
                        type="checkbox"
                        checked={pointsStop}
                        onChange={handlePointsStopChange}
                    />
                    Points stop propagation
                </label>
            </div>
            <EventLog events={events} />
        </div>
    );
}

// A clickable layer whose beneath layer does not exist, so it is never added
export function MissingBeneath() {
    const [events, log] = useEventLog();

    const handleRegionClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`click fill: ${getDistrictName(feature)}`);
            return true;
        },
        [log],
    );
    const handlePointClick = useCallback(
        (feature: GeoJSONFeature) => {
            log(`click point: ${feature.id}`);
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
                        onClick={handleRegionClick}
                    />
                </MapSource>
                <MapSource
                    sourceKey="points"
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={pointsGeoJson}
                >
                    <MapLayer
                        layerKey="circle"
                        layerOptions={circleLayerOptions}
                        onClick={handlePointClick}
                        beneath="does-not-exist"
                    />
                </MapSource>
                <MapStatus />
            </Map>
            <EventLog events={events} />
        </div>
    );
}

export default {
    title: 'Adversarial/Overlapping Layers',
};
