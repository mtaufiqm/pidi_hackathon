import { Box, Button, VStack, HStack, Card, Center } from "@chakra-ui/react";
import type { JSX } from "react";
import { useState, useCallback, useRef, useEffect } from "react";
import {
    MapContainer,
    GeoJSON,
    ZoomControl,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// GeoJSON namespace for type definitions
namespace GeoJSON {
    export interface GeoJsonObject {
        type: string;
    }
    export interface Feature<G extends Geometry = Geometry, P = any> {
        type: "Feature";
        geometry: G;
        properties: P;
    }
    export type Geometry =
        | Point
        | LineString
        | Polygon
        | MultiPoint
        | MultiLineString
        | MultiPolygon;
    export interface Point {
        type: "Point";
        coordinates: [number, number];
    }
    export interface LineString {
        type: "LineString";
        coordinates: [number, number][];
    }
    export interface Polygon {
        type: "Polygon";
        coordinates: [number, number][][];
    }
    export interface MultiPoint {
        type: "MultiPoint";
        coordinates: [number, number][];
    }
    export interface MultiLineString {
        type: "MultiLineString";
        coordinates: [number, number][][];
    }
    export interface MultiPolygon {
        type: "MultiPolygon";
        coordinates: [number, number][][][];
    }
}

const MAP_GEOJSON_URL = "/petakabkot.json";

interface GeographyProperties {
    name?: string;
    [key: string]: any;
}

interface Feature extends GeoJSON.Feature<GeoJSON.Geometry, GeographyProperties> {}

interface GeoJSONData {
    type: "FeatureCollection";
    features?: GeoJSON.Feature<GeoJSON.Geometry, GeographyProperties>[];
}

const geographyColors = {
    default: "#E8E8F0",
    hover: "#FF6B3B",
    selected: "#E64A1F",
};

export function DashboardPage(): JSX.Element {
    const mapRef = useRef<L.Map>(null);
    const geoJsonRef = useRef<L.GeoJSON>(null);
    const [selectedRegion, setSelectedRegion] = useState<GeographyProperties | null>(null);
    const [geoJsonData, setGeoJsonData] = useState<GeoJSONData | null>(null);
    // const [mapReady, setMapReady] = useState(false);

    // Auto-fit map to show all regions
    useEffect(() => {
        if (mapRef.current && geoJsonRef.current && geoJsonData) {
            try {
                const bounds = geoJsonRef.current.getBounds();
                if (bounds.isValid()) {
                    mapRef.current.fitBounds(bounds, { padding: [50, 50] });
                }
            } catch (err) {
                console.error("Error fitting bounds:", err);
            }
        }
    }, [geoJsonData]);

    // Load GeoJSON data
    useEffect(() => {
        console.log("Fetching GeoJSON from:", MAP_GEOJSON_URL);
        fetch(MAP_GEOJSON_URL)
            .then((res) => {
                console.log("Response status:", res.status);
                return res.json();
            })
            .then((data) => {
                console.log("GeoJSON loaded:", {
                    type: data.type,
                    featureCount: data.features?.length,
                    firstFeature: data.features?.[0],
                });
                setGeoJsonData(data);
            })
            .catch((err) => console.error("Failed to load GeoJSON:", err));
    }, []);

    const handleZoomIn = useCallback(() => {
        if (mapRef.current) {
            mapRef.current.zoomIn();
        }
    }, []);

    const handleZoomOut = useCallback(() => {
        if (mapRef.current) {
            mapRef.current.zoomOut();
        }
    }, []);

    const handleResetZoom = useCallback(() => {
        if (mapRef.current) {
            mapRef.current.setView([0, 113.9], 4);
        }
    }, []);

    const handleEachFeature = useCallback(
        (feature: Feature, layer: L.Layer) => {
            // Get region name from WADMKK field and code
            const regionName: string = feature.properties?.WADMKK??feature.properties?.name??"Unknown";
            const regionCode: string = feature.properties?.KDPKAB??"Unknown";

            // Add tooltip on hover
            layer.bindTooltip(`${regionName} (${regionCode})`, {
                permanent: false,
                direction: "top",
                className: "leaflet-tooltip-custom",
            });

            // Add popup on click
            const popupContent = `
                <div style="font-family: Arial; padding: 8px;">
                    <strong>${regionName}</strong><br/>
                    ${regionCode ? `Code: ${regionCode}` : ""}
                </div>
            `;
            layer.bindPopup(popupContent, {
                closeButton: false
            });

            // Set default style
            if (layer instanceof L.Path) {
                layer.setStyle({
                    fillColor: geographyColors.default,
                    color: "#FFFFFF",
                    weight: 1,
                    opacity: 1,
                    fillOpacity: 0.7,
                });
            }

            // Click event
            layer.on("click", () => {
                setSelectedRegion(feature.properties || null);
                console.log("Selected region:", {
                    name: regionName,
                    code: regionCode,
                    properties: feature.properties,
                });
                if (layer instanceof L.Path) {
                    layer.setStyle({
                        fillColor: geographyColors.selected,
                        fillOpacity: 0.9,
                    });
                }
            });

            // Hover events
            layer.on("mouseover", () => {
                if (layer instanceof L.Path) {
                    layer.setStyle({
                        fillColor: geographyColors.hover,
                        fillOpacity: 0.9,
                        weight: 2,
                    });
                }
            });

            layer.on("mouseout", () => {
                if (layer instanceof L.Path) {
                    layer.setStyle({
                        fillColor: geographyColors.default,
                        fillOpacity: 0.7,
                        weight: 1,
                    });
                }
            });
        },
        []
    );

    return (
        <Box w="full" h="100vh" p={4}>
            <Card.Root w="full" h="full" shadow="md" display="flex" flexDirection="column">
                <Card.Body p={6} flex={1} display="flex" flexDirection="column" overflow="hidden">
                    <VStack gap={4} w="full" h="full" align="stretch">
                        {/* Header */}
                        <Box flexShrink={0}>
                            <Card.Title mb={2}><Center>Rice Intelligent System</Center></Card.Title>
                            <Card.Description>
                                {selectedRegion?.WADMKK
                                    ? `Selected: ${selectedRegion.WADMKK}`
                                    : "Click on regions to view details"}
                            </Card.Description>
                        </Box>

                        {/* Controls */}
                        <HStack gap={2} flexShrink={0}>
                            <Button
                                onClick={handleZoomIn}
                                colorScheme="blue"
                                size="sm"
                                variant="solid"
                            >
                                + Zoom In
                            </Button>
                            <Button
                                onClick={handleZoomOut}
                                colorScheme="blue"
                                size="sm"
                                variant="outline"
                            >
                                - Zoom Out
                            </Button>
                            <Button
                                onClick={handleResetZoom}
                                colorScheme="gray"
                                size="sm"
                                variant="outline"
                            >
                                Reset
                            </Button>
                        </HStack>

                        {/* Map Container */}
                        <Box
                            w="full"
                            h={"full"}
                            flex={1}
                            bg="white"
                            borderRadius="md"
                            border="1px solid"
                            borderColor="gray.300"
                            overflow="hidden"
                            position="relative"
                        >
                            <MapContainer
                                ref={mapRef}
                                bounds={undefined}
                                zoom={4}
                                style={{ width: "100%", height: "100%", position: "absolute" }}
                                zoomControl={false}
                                zoomAnimation={true}
                                fadeAnimation={true}
                            >
                                {geoJsonData && (
                                    <GeoJSON
                                        ref={geoJsonRef}
                                        data={geoJsonData}
                                        onEachFeature={handleEachFeature}
                                    />
                                )}
                                <ZoomControl position="bottomright" />
                            </MapContainer>
                        </Box>
                    </VStack>
                </Card.Body>
            </Card.Root>
        </Box>
    );
}