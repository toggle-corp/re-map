// Set by the MapStatus story helper so e2e tests can project lng/lat to pixels
interface Window {
    reMap?: import('mapbox-gl').Map;
    // Per map handles for stories with more than one map
    reMaps?: Record<string, import('mapbox-gl').Map>;
}
