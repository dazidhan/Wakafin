import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowSquareOut,
  CheckCircle,
  Crosshair,
  MagnifyingGlass,
  MapPin,
  Trash,
} from '@phosphor-icons/react';
import {
  INDONESIA_CENTER,
  INDONESIA_DEFAULT_ZOOM,
  buildGoogleMapsUrl,
  buildPinSvg,
  formatNominatimAddress,
  hasValidCoordinates,
  parseCoordinateOrMapsUrl,
} from '../../utils/mapHelpers.js';

export function LocationPickerMap({ latitude, longitude, onPickLocation, onClearLocation }) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [results, setResults] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onPickRef = useRef(onPickLocation);

  useEffect(() => {
    onPickRef.current = onPickLocation;
  }, [onPickLocation]);

  const hasPin = hasValidCoordinates({ latitude, longitude });

  const reverseGeocode = useCallback(async (lat, lng) => {
    setResolvingAddress(true);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&accept-language=id&addressdetails=1`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return null;
      const data = await res.json();
      return formatNominatimAddress(data) || null;
    } catch {
      return null;
    } finally {
      setResolvingAddress(false);
    }
  }, []);

  const placeOrMovePin = useCallback(
    async (lat, lng, { presetAddress = null, zoom = null, shouldReverse = true } = {}) => {
      const cleanLat = Number(Number(lat).toFixed(6));
      const cleanLng = Number(Number(lng).toFixed(6));

      onPickRef.current({
        latitude: cleanLat,
        longitude: cleanLng,
        suggestedAddress: presetAddress,
      });

      const map = mapRef.current;
      if (map && zoom) {
        map.flyTo([cleanLat, cleanLng], zoom, { duration: 0.65 });
      }

      if (!presetAddress && shouldReverse) {
        const address = await reverseGeocode(cleanLat, cleanLng);
        if (address) {
          onPickRef.current({
            latitude: cleanLat,
            longitude: cleanLng,
            suggestedAddress: address,
          });
        }
      }
    },
    [reverseGeocode]
  );

  // Initialize Leaflet mini-map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return undefined;

    const initialHasPin = hasValidCoordinates({ latitude, longitude });
    const startCenter = initialHasPin
      ? [Number(latitude), Number(longitude)]
      : INDONESIA_CENTER;
    const startZoom = initialHasPin ? 15 : INDONESIA_DEFAULT_ZOOM;

    const map = L.map(mapContainerRef.current, {
      center: startCenter,
      zoom: startZoom,
      minZoom: 4,
      maxZoom: 19,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      maxNativeZoom: 19,
    }).addTo(map);

    map.on('click', (e) => {
      setResults([]);
      setStatusMessage('');
      placeOrMovePin(e.latlng.lat, e.latlng.lng, { shouldReverse: true });
    });

    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Mount once per modal open; prop updates are synced in the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep draggable marker synchronized with latitude/longitude props
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasPin) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const latLng = [Number(latitude), Number(longitude)];

    if (!markerRef.current) {
      const icon = L.divIcon({
        className: 'wakafin-map-pin',
        html: buildPinSvg('#9A6B16', true),
        iconSize: [38, 38],
        iconAnchor: [19, 38],
      });

      const marker = L.marker(latLng, {
        icon,
        draggable: true,
        riseOnHover: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        setResults([]);
        setStatusMessage('');
        placeOrMovePin(pos.lat, pos.lng, { shouldReverse: true });
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(latLng);
    }
  }, [hasPin, latitude, longitude, placeOrMovePin]);

  const handleSearch = async () => {
    const trimmed = query.trim();
    setStatusMessage('');
    setResults([]);

    if (!trimmed) {
      setStatusMessage('Ketik nama masjid, desa, kecamatan, atau tempel tautan Google Maps');
      return;
    }

    // 1. Direct coordinate pair or desktop Google Maps URL
    const parsed = parseCoordinateOrMapsUrl(trimmed);
    if (parsed) {
      await placeOrMovePin(parsed.latitude, parsed.longitude, {
        zoom: 16,
        shouldReverse: true,
      });
      setStatusMessage('Titik lokasi dari koordinat/tautan Google Maps berhasil ditandai');
      return;
    }

    // 2. Nominatim OpenStreetMap search restricted to Indonesia
    setSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=id&addressdetails=1&limit=5&accept-language=id&q=${encodeURIComponent(
        trimmed
      )}`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error('Search failed');
      }
      const list = await res.json();
      if (!Array.isArray(list) || list.length === 0) {
        setStatusMessage(
          'Lokasi tidak ditemukan di pencarian, coba nama kecamatan/kota lalu klik atau geser pin langsung di peta'
        );
      } else {
        setResults(list);
      }
    } catch {
      setStatusMessage(
        'Layanan pencarian sedang sibuk, Anda tetap bisa klik langsung titik lokasi di peta mini di bawah'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSuggestion = (item) => {
    const suggestedAddress = formatNominatimAddress(item);
    setResults([]);
    setStatusMessage('');
    placeOrMovePin(Number(item.lat), Number(item.lon), {
      presetAddress: suggestedAddress,
      zoom: 16,
      shouldReverse: false,
    });
  };

  const handleUseCurrentLocation = () => {
    setStatusMessage('');
    setResults([]);
    if (!navigator?.geolocation) {
      setStatusMessage('Perangkat atau browser Anda belum mendukung deteksi lokasi otomatis');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        placeOrMovePin(pos.coords.latitude, pos.coords.longitude, {
          zoom: 16,
          shouldReverse: true,
        });
      },
      () => {
        setLocating(false);
        setStatusMessage(
          'Izin akses lokasi tidak aktif, silakan cari nama wilayah atau klik langsung titiknya di peta'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const googleMapsUrl = buildGoogleMapsUrl(latitude, longitude);

  return (
    <div className="space-y-3">
      {/* Search & GPS controls */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <MagnifyingGlass
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch();
              }
            }}
            placeholder="Cari masjid, desa, kecamatan, atau tempel tautan Google Maps"
            aria-label="Cari lokasi program di peta"
            className="min-h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSearch}
            disabled={searching}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {searching ? 'Mencari...' : 'Cari'}
          </button>

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            title="Deteksi lokasi perangkat saat ini"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-brand-border hover:text-brand disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Crosshair size={14} className="text-brand" aria-hidden="true" />
            <span>{locating ? 'Mendeteksi...' : 'Lokasi Saya'}</span>
          </button>
        </div>
      </div>

      {/* Search results list */}
      {results.length > 0 && (
        <ul
          className="divide-y divide-border overflow-hidden rounded-lg border border-brand-border bg-surface shadow-sm"
          aria-label="Hasil pencarian lokasi"
        >
          {results.map((item) => {
            const concise = formatNominatimAddress(item);
            return (
              <li key={item.place_id}>
                <button
                  type="button"
                  onClick={() => handleSelectSuggestion(item)}
                  className="flex w-full items-start gap-2 px-3 py-2.5 text-left text-xs hover:bg-brand-soft/60 transition-colors cursor-pointer"
                >
                  <MapPin
                    size={14}
                    weight="fill"
                    className="mt-0.5 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{concise || item.display_name}</span>
                    {item.display_name && item.display_name !== concise && (
                      <span className="block truncate text-[11px] text-ink-muted">
                        {item.display_name}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {statusMessage && (
        <p className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink-secondary">
          {statusMessage}
        </p>
      )}

      {/* Interactive mini-map */}
      <div className="isolate overflow-hidden rounded-xl border border-border bg-surface">
        <div
          ref={mapContainerRef}
          className="wakafin-osm-map h-[230px] w-full"
          aria-label="Peta mini interaktif untuk memilih titik lokasi program wakaf"
        />
      </div>

      {/* Pin status & actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        {hasPin ? (
          <>
            <span className="inline-flex items-center gap-1.5 font-medium text-status-success-text">
              <CheckCircle size={15} weight="fill" aria-hidden="true" />
              <span>
                {resolvingAddress
                  ? 'Titik ditandai · Mengambil saran alamat...'
                  : 'Titik lokasi sudah ditandai · Geser pin untuk menyesuaikan'}
              </span>
            </span>
            <div className="flex items-center gap-2">
              {googleMapsUrl && (
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                >
                  <span>Cek Google Maps</span>
                  <ArrowSquareOut size={13} aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setStatusMessage('');
                  onClearLocation?.();
                }}
                className="inline-flex items-center gap-1 font-semibold text-danger hover:underline cursor-pointer"
              >
                <Trash size={13} aria-hidden="true" />
                <span>Hapus Titik</span>
              </button>
            </div>
          </>
        ) : (
          <p className="text-ink-muted">
            Cari nama wilayah di atas atau klik langsung di peta untuk menandai titik lokasi aset
          </p>
        )}
      </div>
    </div>
  );
}
