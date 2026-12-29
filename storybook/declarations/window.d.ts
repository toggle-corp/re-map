// Set by the MapStatus story helper so e2e tests can project lng/lat to pixels
interface Window {
    reMap?: import('mapbox-gl').Map;
    // Counted by the e2e tests
    styleLoads?: number;
    // Map containers re-map observes, tracked by the e2e tests
    observedContainers?: Set<Element>;
    // Per map handles for stories with more than one map
    reMaps?: Record<string, import('mapbox-gl').Map>;
}
