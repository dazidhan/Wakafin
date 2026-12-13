import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowRight,
  ArrowSquareOut,
  Crosshair,
  Info,
  MapPin,
  MapTrifold,
  SealCheck,
} from '@phosphor-icons/react';
import { MOCK_CAMPAIGNS } from '../mocks/mockData.js';
import { fetchCampaigns } from '../services/campaignApi.js';
import { formatRupiah, hitungPersen, STATUS_META } from '../utils/formatters.js';
import {
  INDONESIA_CENTER,
  INDONESIA_DEFAULT_ZOOM,
  STATUS_PIN_META,
  buildGoogleMapsUrl,
  buildPinSvg,
  escapeHtml,
  filterMappableCampaigns,
} from '../utils/mapHelpers.js';

const MAP_FILTERS = [
  { key: 'ALL', label: 'Semua Wilayah' },
  { key: 'PENGGALANGAN', label: 'Sedang Berjalan' },
  { key: 'TERDANAI', label: 'Tahap Pengadaan' },
  { key: 'AKTIF', label: 'Aset Beroperasi' },
  { key: 'DITUTUP', label: 'Ditutup' },
];

function buildPopupHtml(campaign) {
  const persen = hitungPersen(campaign.collected_amount, campaign.target_amount);
  const statusLabel = STATUS_META[campaign.status]?.label || campaign.status;
  const pinColor = STATUS_PIN_META[campaign.status]?.color || '#9A6B16';
  const safeTitle = escapeHtml(campaign.title);
  const safeLocation = escapeHtml(campaign.location_name || 'Indonesia');
  const safeNazhir = escapeHtml(campaign.nazhir?.organization_name || 'Nazhir Amanah Nusantara');
  const safeBanner = escapeHtml(campaign.banner_url || '');
  const safeSlug = encodeURIComponent(campaign.slug);
  const googleMapsUrl = buildGoogleMapsUrl(campaign.latitude, campaign.longitude);

  return `
    <div style="width:240px;font-family:'DM Sans',system-ui,sans-serif;color:#1C1917;">
      ${
        safeBanner
          ? `<img src="${safeBanner}" alt="${safeTitle}" style="width:100%;height:108px;object-fit:cover;border-radius:8px;margin-bottom:8px;border:1px solid #E6DFD1;" />`
          : ''
      }
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
        <span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:${pinColor};"></span>
        <span style="font-size:11px;font-weight:700;color:${pinColor};">${escapeHtml(statusLabel)}</span>
      </div>
      <div style="font-size:13px;font-weight:800;line-height:1.3;margin-bottom:4px;">${safeTitle}</div>
      <div style="font-size:11px;color:#047857;font-weight:600;margin-bottom:2px;">Nazhir: ${safeNazhir}</div>
      <div style="font-size:11px;color:#57534E;margin-bottom:8px;">${safeLocation}</div>
      <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;margin-bottom:4px;">
        <span style="color:#9A6B16;">${escapeHtml(formatRupiah(campaign.collected_amount))}</span>
        <span>${persen}%</span>
      </div>
      <div style="height:6px;width:100%;background:#F2ECE0;border-radius:9999px;overflow:hidden;margin-bottom:10px;">
        <div style="height:100%;width:${persen}%;background:${pinColor};border-radius:9999px;"></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        <a href="/campaigns/${safeSlug}" style="display:block;text-align:center;background:#9A6B16;color:#FFFFFF;font-size:12px;font-weight:700;padding:8px 10px;border-radius:8px;text-decoration:none;">
          Lihat Program &amp; Wakaf
        </a>
        ${
          googleMapsUrl
            ? `<a href="${escapeHtml(googleMapsUrl)}" target="_blank" rel="noopener noreferrer" style="display:block;text-align:center;background:#FAF7F0;color:#1C1917;border:1px solid #E6DFD1;font-size:11px;font-weight:600;padding:6px 10px;border-radius:8px;text-decoration:none;">Buka di Google Maps ↗</a>`
            : ''
        }
      </div>
    </div>
  `;
}

export function ProjectMapPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);
  const [activeStatus, setActiveStatus] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const markerByIdRef = useRef(new Map());
  const cardRefs = useRef(new Map());

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const list = await fetchCampaigns();
        if (!cancelled) {
          setCampaigns(list);
          setUsingMock(false);
        }
      } catch {
        if (!cancelled) {
          setCampaigns(MOCK_CAMPAIGNS);
          setUsingMock(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const mappableCampaigns = useMemo(
    () => filterMappableCampaigns(campaigns, activeStatus),
    [campaigns, activeStatus]
  );

  // Initialize Leaflet map instance once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return undefined;

    const map = L.map(mapContainerRef.current, {
      center: INDONESIA_CENTER,
      zoom: INDONESIA_DEFAULT_ZOOM,
      minZoom: 4,
      maxZoom: 19,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      maxNativeZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      markerByIdRef.current.clear();
    };
  }, []);

  // Re-render markers whenever filtered campaigns or selection change
  useEffect(() => {
    const layerGroup = markersLayerRef.current;
    if (!layerGroup) return;

    layerGroup.clearLayers();
    markerByIdRef.current.clear();

    for (const campaign of mappableCampaigns) {
      const pinColor = STATUS_PIN_META[campaign.status]?.color || '#9A6B16';
      const isSelected = campaign.id === selectedId;
      const iconSize = isSelected ? 38 : 32;

      const icon = L.divIcon({
        className: 'wakafin-map-pin',
        html: buildPinSvg(pinColor, isSelected),
        iconSize: [iconSize, iconSize],
        iconAnchor: [iconSize / 2, iconSize],
        popupAnchor: [0, -iconSize + 4],
      });

      const marker = L.marker([Number(campaign.latitude), Number(campaign.longitude)], {
        icon,
        title: campaign.title,
        riseOnHover: true,
        zIndexOffset: isSelected ? 500 : 0,
      });

      marker.bindPopup(buildPopupHtml(campaign), {
        maxWidth: 260,
        closeButton: true,
      });

      marker.on('click', () => {
        setSelectedId(campaign.id);
        const cardEl = cardRefs.current.get(campaign.id);
        if (cardEl && typeof cardEl.scrollIntoView === 'function') {
          cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });

      marker.addTo(layerGroup);
      markerByIdRef.current.set(campaign.id, marker);
    }
  }, [mappableCampaigns, selectedId]);

  // Auto-fit map viewport whenever filtered locations change (without hijacking user zoom on pin click)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (mappableCampaigns.length === 0) {
      map.setView(INDONESIA_CENTER, INDONESIA_DEFAULT_ZOOM);
      return;
    }

    if (mappableCampaigns.length === 1) {
      const only = mappableCampaigns[0];
      map.flyTo([Number(only.latitude), Number(only.longitude)], 14, { duration: 0.65 });
      return;
    }

    const bounds = L.latLngBounds(
      mappableCampaigns.map((c) => [Number(c.latitude), Number(c.longitude)])
    );
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
  }, [mappableCampaigns]);

  const handleFocusCampaign = (campaign) => {
    setSelectedId(campaign.id);
    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([Number(campaign.latitude), Number(campaign.longitude)], 14, {
        duration: 0.75,
      });
    }
    const marker = markerByIdRef.current.get(campaign.id);
    if (marker) {
      marker.openPopup();
    }
  };

  const handleResetIndonesia = () => {
    setSelectedId(null);
    const map = mapInstanceRef.current;
    if (map) {
      map.closePopup();
      map.flyTo(INDONESIA_CENTER, INDONESIA_DEFAULT_ZOOM, { duration: 0.75 });
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header & Filter */}
      <section className="rounded-2xl border border-border bg-surface-subtle p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
              <MapTrifold size={14} weight="bold" aria-hidden="true" />
              Sebaran Aset Nusantara
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Peta Sebaran Program Wakaf
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Jelajahi titik lokasi aset wakaf di seluruh Indonesia, klik pin atau daftar lokasi
              untuk melihat progres dan mulai berpartisipasi
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetIndonesia}
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-lg border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-surface-muted/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Crosshair size={16} className="text-brand" aria-hidden="true" />
            Tampilkan Seluruh Indonesia
          </button>
        </div>

        {/* Filter Status & Legenda Warna Pin */}
        <div className="mt-5 flex flex-col gap-4 border-t border-border pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter status peta program">
            {MAP_FILTERS.map((filter) => {
              const active = activeStatus === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveStatus(filter.key)}
                  className={`min-h-10 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand text-white'
                      : 'border border-border bg-surface text-ink-secondary hover:text-ink'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3.5 text-xs text-ink-secondary">
            {Object.entries(STATUS_PIN_META).map(([key, meta]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: meta.color }}
                  aria-hidden="true"
                />
                {meta.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {usingMock && (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-2.5 text-xs text-ink-secondary">
          <Info size={16} className="shrink-0 text-brand" aria-hidden="true" />
          <span>
            Koneksi ke server sedang terganggu, menampilkan titik peta dari arsip program sementara
          </span>
        </div>
      )}

      {/* Map + Interactive Location List */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="isolate overflow-hidden rounded-2xl border border-border bg-surface-subtle lg:col-span-8">
          <div
            ref={mapContainerRef}
            className="wakafin-osm-map h-[420px] w-full sm:h-[520px]"
            aria-label="Peta interaktif lokasi program wakaf Indonesia"
          />
        </div>

        <aside className="rounded-2xl border border-border bg-surface p-5 lg:col-span-4">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5">
            <h2 className="text-base font-bold text-ink">Daftar Lokasi Program</h2>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand tabular-nums border border-brand-border">
              {mappableCampaigns.length} titik
            </span>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              <div className="h-24 animate-pulse rounded-xl bg-surface-muted" />
              <div className="h-24 animate-pulse rounded-xl bg-surface-muted" />
              <div className="h-24 animate-pulse rounded-xl bg-surface-muted" />
            </div>
          ) : mappableCampaigns.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-border bg-surface-subtle p-6 text-center text-xs text-ink-muted">
              Belum ada titik lokasi program untuk kategori status ini
            </div>
          ) : (
            <ul className="mt-4 max-h-[440px] space-y-3 overflow-y-auto pr-1">
              {mappableCampaigns.map((item) => {
                const statusInfo = STATUS_META[item.status] || STATUS_META.PENGGALANGAN;
                const persen = hitungPersen(item.collected_amount, item.target_amount);
                const isSelected = item.id === selectedId;

                return (
                  <li
                    key={item.id}
                    ref={(el) => {
                      if (el) cardRefs.current.set(item.id, el);
                      else cardRefs.current.delete(item.id);
                    }}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      isSelected
                        ? 'border-brand bg-brand-soft/60'
                        : 'border-border bg-surface-subtle hover:border-brand-border'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleFocusCampaign(item)}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                        <span className="text-xs font-bold text-brand tabular-nums">
                          {persen}%
                        </span>
                      </div>

                      <p className="mt-2 text-sm font-bold leading-snug text-ink line-clamp-2">
                        {item.title}
                      </p>

                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-ink">
                        <SealCheck
                          size={13}
                          weight="fill"
                          className="shrink-0 text-status-success-text"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {item.nazhir?.organization_name || 'Nazhir Amanah Nusantara'}
                        </span>
                      </p>

                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-secondary">
                        <MapPin size={13} weight="fill" className="text-brand shrink-0" aria-hidden="true" />
                        <span>{item.location_name || 'Indonesia'}</span>
                      </p>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${persen}%` }}
                        />
                      </div>

                      <p className="mt-1.5 font-display text-sm font-bold text-ink tabular-nums">
                        {formatRupiah(item.collected_amount)}{' '}
                        <span className="font-sans text-xs font-normal text-ink-muted">
                          dari {formatRupiah(item.target_amount)}
                        </span>
                      </p>
                    </button>

                    <div className="mt-3 flex items-center gap-2 border-t border-border/80 pt-2.5">
                      <Link
                        to={`/campaigns/${item.slug}`}
                        className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-hover transition-colors"
                      >
                        Lihat Program
                        <ArrowRight size={14} weight="bold" aria-hidden="true" />
                      </Link>
                      {buildGoogleMapsUrl(item.latitude, item.longitude) && (
                        <a
                          href={buildGoogleMapsUrl(item.latitude, item.longitude)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Buka titik lokasi di Google Maps"
                          className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-ink hover:border-brand-border hover:text-brand transition-colors"
                        >
                          <span>Google Maps</span>
                          <ArrowSquareOut size={14} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </section>
    </main>
  );
}
