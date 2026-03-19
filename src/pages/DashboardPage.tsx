import { Box, Button, VStack, HStack, Card, Text } from "@chakra-ui/react";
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
const DASHBOARD_SUMMARY_URL = "/mock/dashboard-summary-2025.json";
const SULAWESI_ANALYTICS_URL = "/mock/sulawesi-analytics-2025.json";

interface GeographyProperties {
    name?: string;
    [key: string]: any;
}

interface Feature extends GeoJSON.Feature<GeoJSON.Geometry, GeographyProperties> {}

interface GeoJSONData {
    type: "FeatureCollection";
    features?: GeoJSON.Feature<GeoJSON.Geometry, GeographyProperties>[];
}

interface DashboardSummary {
    month: string;
    totals: {
        total_rice_production_ton: number;
        total_monthly_consumption_ton: number;
        net_supply_ton: number;
        average_price_per_kg_idr: number;
    };
    alert_summary: {
        PRICE_ANOMALY: number;
        SUPPLY_DEFICIT: number;
    };
}

interface DashboardSummaryResponse {
    data: DashboardSummary[];
}

interface SulawesiAnalyticsItem {
    region_name: string;
    province_name: string;
    total_rice_production_ton: number;
    total_monthly_consumption_ton: number;
    net_supply_ton: number;
    average_price_per_kg_idr: number;
    price_anomaly_count: number;
    supply_deficit_count: number;
    severity: "LOW" | "MEDIUM" | "HIGH";
    pros: string[];
    cons: string[];
}

interface SulawesiAnalyticsResponse {
    month: string;
    data: SulawesiAnalyticsItem[];
}

const geographyColors = {
    default: "#E8E8F0",
    hover: "#FF6B3B",
    selected: "#E64A1F",
};

function normalizeRegionName(value: string): string {
    return value
        .toLowerCase()
        .replace(/^kabupaten\s+/i, "")
        .replace(/^kota\s+/i, "")
        .trim();
}

function formatTon(value: number): string {
    return `${value.toLocaleString("id-ID")} ton`;
}

function getSeverityColors(severity: "LOW" | "MEDIUM" | "HIGH"): { bg: string; color: string } {
    if (severity === "HIGH") {
        return { bg: "red.100", color: "red.700" };
    }
    if (severity === "MEDIUM") {
        return { bg: "orange.100", color: "orange.700" };
    }
    return { bg: "green.100", color: "green.700" };
}

export function DashboardPage(): JSX.Element {
    const mapRef = useRef<L.Map>(null);
    const geoJsonRef = useRef<L.GeoJSON>(null);
    const [selectedRegion, setSelectedRegion] = useState<GeographyProperties | null>(null);
    const [geoJsonData, setGeoJsonData] = useState<GeoJSONData | null>(null);
    const [summaryData, setSummaryData] = useState<DashboardSummary | null>(null);
    const [sulawesiAnalytics, setSulawesiAnalytics] = useState<Record<string, SulawesiAnalyticsItem>>({});
    const [sulawesiAnalyticsList, setSulawesiAnalyticsList] = useState<SulawesiAnalyticsItem[]>([]);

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

    useEffect(() => {
        fetch(DASHBOARD_SUMMARY_URL)
            .then((res) => res.json())
            .then((data: DashboardSummaryResponse) => {
                const juneSummary = data.data.find((item) => item.month === "2025-06") ?? null;
                setSummaryData(juneSummary);
            })
            .catch((err) => console.error("Failed to load dashboard summary:", err));
    }, []);

    useEffect(() => {
        fetch(SULAWESI_ANALYTICS_URL)
            .then((res) => res.json())
            .then((data: SulawesiAnalyticsResponse) => {
                const analyticsMap = data.data.reduce<Record<string, SulawesiAnalyticsItem>>((acc, item) => {
                    acc[normalizeRegionName(item.region_name)] = item;
                    return acc;
                }, {});
                setSulawesiAnalyticsList(data.data);
                setSulawesiAnalytics(analyticsMap);
            })
            .catch((err) => console.error("Failed to load Sulawesi analytics:", err));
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
            const regionName: string = feature.properties?.WADMKK??feature.properties?.name??"Unknown";
            const regionCode: string = feature.properties?.KDPKAB??"Unknown";
            const provinceName: string = feature.properties?.WADMPR??"";

            layer.bindTooltip(`${regionName} (${regionCode})`, {
                permanent: false,
                direction: "top",
                className: "leaflet-tooltip-custom",
            });

            const basePopupContent = `
                <div style="font-family: Arial; padding: 8px;">
                    <strong>${regionName}</strong><br/>
                    <span>Provinsi: ${provinceName || "-"}</span><br/>
                    ${regionCode ? `Code: ${regionCode}` : ""}
                </div>
            `;
            layer.bindPopup(basePopupContent, {
                closeButton: false
            });

            if (layer instanceof L.Path) {
                layer.setStyle({
                    fillColor: geographyColors.default,
                    color: "#FFFFFF",
                    weight: 1,
                    opacity: 1,
                    fillOpacity: 0.7,
                });
            }

            layer.on("click", () => {
                setSelectedRegion(feature.properties || null);
                console.log("Selected region:", {
                    name: regionName,
                    province: provinceName,
                    code: regionCode,
                    properties: feature.properties,
                });
                const analytics = sulawesiAnalytics[normalizeRegionName(regionName)];
                if (analytics) {
                    const netSupplyLabel = analytics.net_supply_ton >= 0 ? "Surplus" : "Defisit";
                    const netSupplyValue = Math.abs(analytics.net_supply_ton).toLocaleString("id-ID");
                    const importCandidates = sulawesiAnalyticsList
                        .filter((item) => item.region_name !== analytics.region_name && item.net_supply_ton > 0)
                        .sort((a, b) => {
                            if (a.province_name === analytics.province_name && b.province_name !== analytics.province_name) {
                                return -1;
                            }
                            if (a.province_name !== analytics.province_name && b.province_name === analytics.province_name) {
                                return 1;
                            }
                            return b.net_supply_ton - a.net_supply_ton;
                        })
                        .slice(0, 3);
                    const prosHtml = analytics.pros.map((item) => `<li>${item}</li>`).join("");
                    const consHtml = analytics.cons.map((item) => `<li>${item}</li>`).join("");
                    const importHtml = analytics.net_supply_ton < 0
                        ? importCandidates.map((item) => `<li>${item.region_name} (${item.province_name}) • ${item.net_supply_ton.toLocaleString("id-ID")} ton surplus</li>`).join("")
                        : "";
                    const analyticsPopupContent = `
                        <div style="font-family: Arial; padding: 8px; min-width: 260px;">
                            <strong>${regionName}</strong><br/>
                            <span>Provinsi: ${analytics.province_name}</span><hr style="margin: 6px 0;" />
                            <strong>Analitik Sulawesi (${analytics.severity})</strong><br/>
                            <span>Produksi: ${analytics.total_rice_production_ton.toLocaleString("id-ID")} ton</span><br/>
                            <span>Konsumsi: ${analytics.total_monthly_consumption_ton.toLocaleString("id-ID")} ton</span><br/>
                            <span>${netSupplyLabel}: ${netSupplyValue} ton</span><br/>
                            <span>Harga Rata-rata: Rp${analytics.average_price_per_kg_idr.toLocaleString("id-ID")}/kg</span><br/>
                            <span>Price Anomaly: ${analytics.price_anomaly_count}</span><br/>
                            <span>Supply Deficit: ${analytics.supply_deficit_count}</span>
                            <hr style="margin: 6px 0;" />
                            <strong>Pros</strong>
                            <ul style="margin: 4px 0 6px 18px; padding: 0;">${prosHtml}</ul>
                            <strong>Cons</strong>
                            <ul style="margin: 4px 0 6px 18px; padding: 0;">${consHtml}</ul>
                            ${analytics.net_supply_ton < 0
                                ? `<strong>Recommended Supply Sources</strong>
                                   <ul style="margin: 4px 0 0 18px; padding: 0;">${importHtml || "<li>Tidak ada data pemasok surplus.</li>"}</ul>`
                                : ""}
                        </div>
                    `;
                    layer.setPopupContent(analyticsPopupContent);
                    layer.openPopup();
                } else {
                    layer.setPopupContent(basePopupContent);
                    layer.openPopup();
                }
                if (layer instanceof L.Path) {
                    layer.setStyle({
                        fillColor: geographyColors.selected,
                        fillOpacity: 0.9,
                    });
                }
            });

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
        [sulawesiAnalytics, sulawesiAnalyticsList]
    );

    const selectedRegionName = selectedRegion?.WADMKK ?? selectedRegion?.name ?? "";
    const selectedAnalytics = selectedRegionName
        ? sulawesiAnalytics[normalizeRegionName(selectedRegionName)] ?? null
        : null;
    const selectedSeverityColors = selectedAnalytics ? getSeverityColors(selectedAnalytics.severity) : null;

    return (
        <Box w="full" h="100vh" p={4} bgGradient="linear(to-br, blue.50, orange.50)">
            <Card.Root w="full" h="full" shadow="xl" borderRadius="2xl" overflow="hidden" display="flex" flexDirection="column">
                <Card.Body p={6} flex={1} display="flex" flexDirection="column" overflow="hidden">
                    <VStack gap={4} w="full" h="full" align="stretch">
                        <Box
                            flexShrink={0}
                            p={4}
                            borderRadius="xl"
                            bgGradient="linear(to-r, blue.700, cyan.600)"
                            color="white"
                            boxShadow="md"
                        >
                            <HStack justify="space-between" align="start" wrap="wrap" gap={4}>
                                <Box>
                                    <Card.Title fontSize="2xl" fontWeight="bold">
                                        Rice Intelligent System
                                    </Card.Title>
                                    <Card.Description color="whiteAlpha.900">
                                        {selectedRegionName
                                            ? `Selected region: ${selectedRegionName}`
                                            : "Click a region on the map to open analytics"}
                                    </Card.Description>
                                </Box>
                                {selectedAnalytics && selectedSeverityColors && (
                                    <Box
                                        px={3}
                                        py={1}
                                        borderRadius="full"
                                        bg={selectedSeverityColors.bg}
                                        color={selectedSeverityColors.color}
                                        fontWeight="bold"
                                        fontSize="xs"
                                    >
                                        Severity {selectedAnalytics.severity}
                                    </Box>
                                )}
                            </HStack>
                        </Box>

                        {summaryData && (
                            <HStack gap={3} flexShrink={0} align="stretch" wrap="wrap">
                                <Card.Root minW="220px" flex={1} bg="blue.50" border="1px solid" borderColor="blue.200">
                                    <Card.Body py={3}>
                                        <Text fontSize="xs" color="blue.700" fontWeight="bold">TOTAL PRODUCTION</Text>
                                        <Text fontSize="lg" fontWeight="bold" color="blue.800">{formatTon(summaryData.totals.total_rice_production_ton)}</Text>
                                    </Card.Body>
                                </Card.Root>
                                <Card.Root minW="220px" flex={1} bg="orange.50" border="1px solid" borderColor="orange.200">
                                    <Card.Body py={3}>
                                        <Text fontSize="xs" color="orange.700" fontWeight="bold">TOTAL CONSUMPTION</Text>
                                        <Text fontSize="lg" fontWeight="bold" color="orange.800">{formatTon(summaryData.totals.total_monthly_consumption_ton)}</Text>
                                    </Card.Body>
                                </Card.Root>
                                <Card.Root minW="220px" flex={1} bg="purple.50" border="1px solid" borderColor="purple.200">
                                    <Card.Body py={3}>
                                        <Text fontSize="xs" color="purple.700" fontWeight="bold">AVERAGE PRICE</Text>
                                        <Text fontSize="lg" fontWeight="bold" color="purple.800">Rp{summaryData.totals.average_price_per_kg_idr.toLocaleString("id-ID")}/kg</Text>
                                    </Card.Body>
                                </Card.Root>
                                <Card.Root minW="220px" flex={1} bg={summaryData.totals.net_supply_ton >= 0 ? "green.50" : "red.50"} border="1px solid" borderColor={summaryData.totals.net_supply_ton >= 0 ? "green.200" : "red.200"}>
                                    <Card.Body py={3}>
                                        <Text fontSize="xs" color={summaryData.totals.net_supply_ton >= 0 ? "green.700" : "red.700"} fontWeight="bold">NET SUPPLY</Text>
                                        <Text fontSize="lg" fontWeight="bold" color={summaryData.totals.net_supply_ton >= 0 ? "green.800" : "red.800"}>
                                            {summaryData.totals.net_supply_ton >= 0 ? "Surplus" : "Defisit"} {formatTon(Math.abs(summaryData.totals.net_supply_ton))}
                                        </Text>
                                    </Card.Body>
                                </Card.Root>
                            </HStack>
                        )}

                        <HStack gap={2} flexShrink={0} wrap="wrap">
                            <Button
                                onClick={handleZoomIn}
                                colorScheme="blue"
                                size="sm"
                                variant="solid"
                                borderRadius="full"
                            >
                                + Zoom In
                            </Button>
                            <Button
                                onClick={handleZoomOut}
                                colorScheme="blue"
                                size="sm"
                                variant="outline"
                                borderRadius="full"
                            >
                                - Zoom Out
                            </Button>
                            <Button
                                onClick={handleResetZoom}
                                colorScheme="gray"
                                size="sm"
                                variant="outline"
                                borderRadius="full"
                            >
                                Reset
                            </Button>
                        </HStack>

                        {selectedAnalytics && (
                            <Card.Root flexShrink={0} border="1px solid" borderColor="gray.200" bg="whiteAlpha.900">
                                <Card.Body py={3}>
                                    <HStack justify="space-between" align="start" wrap="wrap" gap={3}>
                                        <Box>
                                            <Text fontWeight="bold">{selectedAnalytics.region_name}, {selectedAnalytics.province_name}</Text>
                                            <Text fontSize="sm" color="gray.600">
                                                Produksi {formatTon(selectedAnalytics.total_rice_production_ton)} • Konsumsi {formatTon(selectedAnalytics.total_monthly_consumption_ton)}
                                            </Text>
                                        </Box>
                                        <HStack gap={2}>
                                            <Box px={2} py={1} borderRadius="md" bg="blue.50" color="blue.700" fontSize="xs" fontWeight="bold">
                                                Anomali Harga {selectedAnalytics.price_anomaly_count}
                                            </Box>
                                            <Box px={2} py={1} borderRadius="md" bg="orange.50" color="orange.700" fontSize="xs" fontWeight="bold">
                                                Defisit {selectedAnalytics.supply_deficit_count}
                                            </Box>
                                        </HStack>
                                    </HStack>
                                </Card.Body>
                            </Card.Root>
                        )}

                        <Box
                            w="full"
                            h={"full"}
                            flex={1}
                            bg="white"
                            borderRadius="xl"
                            border="1px solid"
                            borderColor="gray.200"
                            overflow="hidden"
                            position="relative"
                            boxShadow="sm"
                        >
                            <Box
                                position="absolute"
                                zIndex={500}
                                top={3}
                                left={3}
                                px={3}
                                py={2}
                                bg="whiteAlpha.900"
                                borderRadius="md"
                                boxShadow="sm"
                                border="1px solid"
                                borderColor="gray.200"
                                fontSize="xs"
                            >
                                <Text fontWeight="bold" color="gray.700">Interactive Tips</Text>
                                <Text color="gray.600">Click region to open analytics popup</Text>
                                <Text color="gray.600">Hover region to preview area name</Text>
                            </Box>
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
