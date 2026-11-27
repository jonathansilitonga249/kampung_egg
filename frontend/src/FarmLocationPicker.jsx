import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, Tooltip, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const farmIcon = L.divIcon({
  className: "farm-pin farm-pin--selected",
  html: '<span class="farm-pin__dot"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function MapPickerEvents({ location, onSelect, pointLabel }) {
  const map = useMapEvents({
    click(event) {
      onSelect({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  useEffect(() => {
    map.setView([location.lat, location.lng], Math.max(map.getZoom(), 13));
  }, [map, location.lat, location.lng]);
  return <Marker position={[location.lat, location.lng]} icon={farmIcon}><Tooltip permanent>{pointLabel}: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}</Tooltip></Marker>;
}

export default function FarmLocationPicker({ location, onSelect, language, pointLabel }) {
  const instruction = pointLabel
    ? language === "ID" ? `Klik peta untuk memilih ${pointLabel.toLowerCase()}.` : `Click the map to choose ${pointLabel.toLowerCase()}.`
    : language === "ID" ? "Klik peta untuk memindahkan titik peternakan." : "Click the map to move your farm location.";
  return (
    <div className="farm-location-picker">
      <MapContainer center={[location.lat, location.lng]} zoom={13} scrollWheelZoom className="farm-location-map">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapPickerEvents location={location} onSelect={onSelect} pointLabel={pointLabel || (language === "ID" ? "Peternakan" : "Farm")} />
      </MapContainer>
      <span>{instruction}</span>
    </div>
  );
}
