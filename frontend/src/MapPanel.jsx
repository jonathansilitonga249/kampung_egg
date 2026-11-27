import { useEffect, useMemo } from "react";
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, Tooltip, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const center = [-2.1291, 106.1096];
const farmIcon = L.divIcon({
  className: "farm-pin",
  html: '<span class="farm-pin__dot"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});
const selectedFarmIcon = L.divIcon({
  className: "farm-pin farm-pin--selected",
  html: '<span class="farm-pin__dot"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});
const buyerIcon = L.divIcon({
  className: "buyer-pin",
  html: '<span class="buyer-pin__dot"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});
const savedBuyerIcon = L.divIcon({
  className: "buyer-pin buyer-pin--saved",
  html: '<span class="buyer-pin__dot"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function ClickToPlace({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

function Recenter({ location }) {
  const map = useMapEvents({});
  useEffect(() => {
    if (location) map.setView([location.lat, location.lng], Math.max(map.getZoom(), 12));
  }, [map, location?.lat, location?.lng]);
  return null;
}

export default function MapPanel({ farms, location, savedLocation, onSelect, language, t, selectedFarmId, onOpenFarm }) {
  const mapCenter = location
    ? [location.lat, location.lng]
    : savedLocation ? [savedLocation.lat, savedLocation.lng] : center;
  const locationIsSaved = Boolean(location && savedLocation &&
    Math.abs(location.lat - savedLocation.lat) < 0.000001 &&
    Math.abs(location.lng - savedLocation.lng) < 0.000001);
  const formatDistance = (meters) => meters == null ? "" : `${(meters / 1000).toFixed(1)} km`;
  const markers = useMemo(() => farms.filter((farm) => Number.isFinite(Number(farm.lat)) && Number.isFinite(Number(farm.lng))), [farms]);
  return (
    <div className="map-frame">
      <MapContainer center={mapCenter} zoom={12} scrollWheelZoom className="map-canvas">
        <Recenter location={location} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickToPlace onSelect={onSelect} />
        {markers.map((farm) => (
          <Marker
            key={farm.farm_id}
            position={[Number(farm.lat), Number(farm.lng)]}
            icon={selectedFarmId === farm.farm_id ? selectedFarmIcon : farmIcon}
          >
            <Popup className="farm-popup">
              <div className="farm-popup__content">
                <strong>{farm.farm_name}</strong>
                <span>{farm.distance_m == null ? t.distanceUnavailable : `${t.distance}: ${formatDistance(farm.distance_m)}`}</span>
                <span>{farm.product_count} {t.productsAvailable}</span>
                <button type="button" className="button button--small" onClick={(event) => {
                  event.stopPropagation();
                  onOpenFarm(farm);
                }}>{t.viewFarmProducts}</button>
              </div>
            </Popup>
            <Tooltip>{farm.farmer_name}</Tooltip>
          </Marker>
        ))}
        {savedLocation && !locationIsSaved && (
          <Marker position={[savedLocation.lat, savedLocation.lng]} icon={savedBuyerIcon}>
            <Tooltip>{t.savedLocation}</Tooltip>
          </Marker>
        )}
        {location && (
          <Marker position={[location.lat, location.lng]} icon={locationIsSaved ? savedBuyerIcon : buyerIcon}>
            <Tooltip>{locationIsSaved ? t.savedLocation : t.searchLocation}</Tooltip>
          </Marker>
        )}
        {location && <CircleMarker center={[location.lat, location.lng]} radius={9} pathOptions={{ color: "#00916E", fillOpacity: 0.1 }} />}
      </MapContainer>
      <div className="map-legend">
        <span><i className="legend-dot legend-dot--farm" /> {language === "ID" ? "Peternak" : "Farmers"}</span>
        <span><i className="legend-dot legend-dot--buyer" /> {language === "ID" ? "Lokasi Anda" : "Your location"}</span>
      </div>
    </div>
  );
}
