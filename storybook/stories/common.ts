import type {
    FillLayerSpecification,
    GeoJSONSourceSpecification,
    LineLayerSpecification,
    LngLatBoundsLike,
    Map as MapboxMap,
    MapOptions,
    StyleSpecification,
} from 'mapbox-gl';

import nepal from './nepal.geo.json';
import points from './points.geo.json';

// Inline styles so the stories need neither a Mapbox token nor the network
function createStyle(name: string, color: string): StyleSpecification {
    return {
        version: 8,
        name,
        sources: {},
        layers: [
            {
                id: 'background',
                type: 'background',
                paint: { 'background-color': color },
            },
        ],
    };
}

export const lightStyle = createStyle('Light', '#f2efe9');
export const darkStyle = createStyle('Dark', '#2b2b2b');

export const mapOptions: Omit<MapOptions, 'style' | 'container'> = {
    logoPosition: 'bottom-left',
    zoom: 1.5,
    minZoom: 1,
    maxZoom: 18,
};

export const nepalBounds: LngLatBoundsLike = [
    80.0884245137, 26.3978980576, 88.1748043151, 30.4227169866,
];

export const geoJsonSourceOptions: Omit<GeoJSONSourceSpecification, 'data'> = {
    type: 'geojson',
};

export const nepalGeoJson = nepal as GeoJSON.FeatureCollection<GeoJSON.Polygon>;
export const pointsGeoJson = points as GeoJSON.FeatureCollection<GeoJSON.Point>;

export const regionFillLayerOptions: Omit<FillLayerSpecification, 'id' | 'source'> = {
    type: 'fill',
    paint: {
        'fill-opacity': ['case', ['boolean', ['feature-state', 'hovered'], false], 0.9, 0.5],
        'fill-color': '#a9bedc',
    },
};

export const regionLineLayerOptions: Omit<LineLayerSpecification, 'id' | 'source'> = {
    type: 'line',
    paint: {
        'line-color': '#1a3ed0',
        'line-width': ['case', ['boolean', ['feature-state', 'hovered'], false], 4, 1],
    },
};

export function getDistrictName(feature: GeoJSON.Feature) {
    return String(feature.properties?.DIST_EN);
}

// Layers added by re-map are named `<sourceKey>›<layerKey>`
export function getReMapLayerIds(map: MapboxMap) {
    return (map.getStyle()?.layers ?? [])
        .map((layer) => layer.id)
        .filter((id) => id.includes('›'));
}

export function countUnique(features: { id?: string | number }[]) {
    return new Set(features.map((feature) => feature.id)).size;
}
