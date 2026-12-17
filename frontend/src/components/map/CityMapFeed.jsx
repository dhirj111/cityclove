import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import apiClient from '../../api/axios';
import useUIStore from '../../store/uiStore';
import { formatRelativeTime } from '../../utils/formatDate';
import { SHOP_CATEGORY_MAP } from '../../utils/constants';

const CITY_CONFIG_FALLBACK = {
  Indore: { lng: 75.8577, lat: 22.7196, zoom: 12 },
  Bhopal: { lng: 77.4126, lat: 23.2599, zoom: 12 },
  Ujjain: { lng: 75.7849, lat: 23.1765, zoom: 12 },
  Dewas: { lng: 76.0534, lat: 22.9676, zoom: 12 },
};

const SHOP_COLORS = {
  milk_supply: '#0284c7',
  goods_by_farmer: '#d97706',
  vegetable_farms: '#16a34a',
  msme_industries: '#7c3aed',
  shop: '#ea580c',
};

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const getFirstWords = (text = '', maxWords = 7) => {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'New local update';
  return words.length > maxWords ? `${words.slice(0, maxWords).join(' ')}…` : words.join(' ');
};

const CityMapFeed = () => {
  const { activeCity } = useUIStore();
  const navigate = useNavigate();

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const baseLayerRef = useRef(null);
  const labelsLayerRef = useRef(null);
  const wardsLayerRef = useRef(null);
  const activeWardLayerRef = useRef(null);
  const wardLabelsLayerRef = useRef(null);
  const postsLayerRef = useRef(null);
  const spotlightLayerRef = useRef(null);
  const shopsLayerRef = useRef(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapStyle, setMapStyle] = useState('street'); // 'street' | 'satellite'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showWards, setShowWards] = useState(false);
  const [hasRequestedWards, setHasRequestedWards] = useState(false);
  const [showPosts, setShowPosts] = useState(true);
  const [showShops, setShowShops] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(12);

  const [hoveredWard, setHoveredWard] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [selectedShop, setSelectedShop] = useState(null);

  useEffect(() => {
    setShowWards(false);
    setHasRequestedWards(false);
    setHoveredWard(null);
  }, [activeCity]);

  const { data: configRes } = useQuery({
    queryKey: ['map-config', activeCity],
    queryFn: () => apiClient.get(`/map/config/${activeCity}`),
    enabled: !!activeCity,
  });

  const { data: layersRes, isLoading: layersLoading } = useQuery({
    queryKey: ['map-layers', activeCity],
    queryFn: () => apiClient.get(`/map/layers/${activeCity}`),
    enabled: !!activeCity && (showWards || hasRequestedWards),
  });

  const { data: postsRes } = useQuery({
    queryKey: ['map-posts-24h', activeCity],
    queryFn: () => apiClient.get(`/map/posts/${activeCity}`),
    enabled: !!activeCity,
    refetchInterval: 30000,
  });

  const { data: shopsRes } = useQuery({
    queryKey: ['city-shops', activeCity],
    queryFn: () => apiClient.get(`/shops/city/${activeCity}`),
    enabled: !!activeCity,
    refetchInterval: 30000,
  });

  const config = configRes?.data || CITY_CONFIG_FALLBACK[activeCity] || CITY_CONFIG_FALLBACK.Indore;
  const layers = layersRes?.data;
  const mapPosts = postsRes?.data?.posts || [];
  const mapShops = shopsRes?.data?.shops || [];

  // 1. Initialize Leaflet Satellite Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const initialZoom = Math.round(config.zoom || 12);
    const map = L.map(mapContainerRef.current, {
      center: [config.lat, config.lng],
      zoom: initialZoom,
      zoomSnap: 0.5,
      zoomControl: false,
      preferCanvas: true,
    });

    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);

    const streetBase = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution: 'OpenStreetMap',
      }
    );

    streetBase.addTo(map);

    baseLayerRef.current = streetBase;
    labelsLayerRef.current = null;

    wardsLayerRef.current = L.layerGroup();
    wardLabelsLayerRef.current = L.layerGroup();
    postsLayerRef.current = L.layerGroup().addTo(map);
    spotlightLayerRef.current = L.layerGroup().addTo(map);
    shopsLayerRef.current = L.layerGroup().addTo(map);

    const handleZoom = () => {
      const z = map.getZoom();
      setZoomLevel(z);
      if (z >= 12 && showWards) {
        if (!map.hasLayer(wardLabelsLayerRef.current)) {
          wardLabelsLayerRef.current.addTo(map);
        }
      } else if (map.hasLayer(wardLabelsLayerRef.current)) {
        map.removeLayer(wardLabelsLayerRef.current);
      }
    };

    map.on('zoomend', handleZoom);
    handleZoom();

    mapRef.current = map;
    setMapReady(true);

    return () => {
      setMapReady(false);
      map.off('zoomend', handleZoom);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCity]);

  // 2. Switch between Satellite View and Street View
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (baseLayerRef.current) map.removeLayer(baseLayerRef.current);
    if (labelsLayerRef.current) map.removeLayer(labelsLayerRef.current);

    if (mapStyle === 'satellite') {
      baseLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19, attribution: 'Esri, Maxar' }
      ).addTo(map);
      labelsLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19, opacity: 0.9 }
      ).addTo(map);
    } else {
      baseLayerRef.current = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        { maxZoom: 19, attribution: 'OpenStreetMap' }
      ).addTo(map);
      labelsLayerRef.current = null;
    }

    baseLayerRef.current.bringToBack();
  }, [mapStyle, mapReady]);

  // 3. Resize cleanly on fullscreen toggle
  useEffect(() => {
    if (mapRef.current) {
      setTimeout(() => mapRef.current?.invalidateSize(), 60);
    }
  }, [isFullscreen]);

  // 4. Render 25km Metro Belt, Nagar Nigam Boundary & 85 Wards
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !layers) return;

    wardsLayerRef.current?.clearLayers();
    wardLabelsLayerRef.current?.clearLayers();

    if (layers.wards) {
      activeWardLayerRef.current = null;
      const defaultWardStyle = {
        color: 'transparent',
        weight: 0,
        opacity: 0,
        fill: true,
        fillColor: '#38bdf8',
        fillOpacity: 0,
      };
      const highlightWardStyle = {
        color: '#7dd3fc',
        weight: 1.8,
        opacity: 0.95,
        fill: true,
        fillColor: '#38bdf8',
        fillOpacity: 0.28,
      };

      L.geoJSON(layers.wards, {
        style: defaultWardStyle,
        onEachFeature: (feature, layer) => {
          const props = feature.properties || {};
          layer.on('mouseover', () => {
            if (activeWardLayerRef.current !== layer) {
              layer.setStyle(highlightWardStyle);
            }
            setHoveredWard({
              wardNumber: props.wardNumber,
              wardName: props.wardName,
            });
          });
          layer.on('mouseout', () => {
            if (activeWardLayerRef.current !== layer) {
              layer.setStyle(defaultWardStyle);
            }
            if (activeWardLayerRef.current) {
              const activeProps = activeWardLayerRef.current.feature?.properties || {};
              setHoveredWard({
                wardNumber: activeProps.wardNumber,
                wardName: activeProps.wardName,
              });
            } else {
              setHoveredWard(null);
            }
          });
          layer.on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            if (activeWardLayerRef.current && activeWardLayerRef.current !== layer) {
              activeWardLayerRef.current.setStyle(defaultWardStyle);
            }
            if (activeWardLayerRef.current === layer) {
              layer.setStyle(defaultWardStyle);
              activeWardLayerRef.current = null;
              setHoveredWard(null);
            } else {
              layer.setStyle(highlightWardStyle);
              activeWardLayerRef.current = layer;
              setHoveredWard({
                wardNumber: props.wardNumber,
                wardName: props.wardName,
              });
            }
          });

          try {
            const center = layer.getBounds().getCenter();
            if (center && props.wardNumber) {
              L.marker(center, {
                interactive: false,
                icon: L.divIcon({
                  className: 'ward-number-label',
                  html: `<div style="color:#ffffff;font-size:10px;font-weight:700;text-shadow:0 1px 3px #0f172a,0 0 2px #0f172a;white-space:nowrap;transform:translate(-50%,-50%);pointer-events:none;">W${props.wardNumber}</div>`,
                  iconSize: [0, 0],
                }),
              }).addTo(wardLabelsLayerRef.current);
            }
          } catch {
            // Skip label if bounds invalid
          }
        },
      }).addTo(wardsLayerRef.current);
    }
  }, [mapReady, layers]);

  // 5. Toggle layer group visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const syncGroup = (group, visible) => {
      if (!group) return;
      if (visible && !map.hasLayer(group)) group.addTo(map);
      if (!visible && map.hasLayer(group)) map.removeLayer(group);
    };

    syncGroup(wardsLayerRef.current, showWards);
    syncGroup(wardLabelsLayerRef.current, showWards && zoomLevel >= 12);
    syncGroup(postsLayerRef.current, showPosts);
    syncGroup(spotlightLayerRef.current, showPosts);
    syncGroup(shopsLayerRef.current, showShops);
  }, [mapReady, showWards, showPosts, showShops, zoomLevel]);

  // 6. Render GPS Post Pins
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !postsLayerRef.current) return;

    postsLayerRef.current.clearLayers();

    mapPosts.forEach((post) => {
      const lat = Number(post.location?.lat);
      const lng = Number(post.location?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const isBreaking = Boolean(post.isBreaking);
      const color = isBreaking ? '#dc2626' : '#0066cc';

      L.circleMarker([lat, lng], {
        radius: isBreaking ? 14 : 11,
        color: 'transparent',
        fillColor: color,
        fillOpacity: 0.25,
        interactive: false,
      }).addTo(postsLayerRef.current);

      const marker = L.circleMarker([lat, lng], {
        radius: isBreaking ? 8 : 6.5,
        color: '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      });

      const authorName = post.author?.displayName || post.author?.username || 'Citizen';
      marker.bindTooltip(authorName, {
        direction: 'bottom',
        offset: [0, 8],
        className: 'cityclove-map-tooltip',
      });

      marker.on('click', () => {
        setSelectedShop(null);
        setSelectedPost(post);
        map.flyTo([lat, lng], Math.max(map.getZoom(), 14), { duration: 0.5 });
      });

      marker.addTo(postsLayerRef.current);
    });
  }, [mapReady, mapPosts]);

  // 6b. Sequential Newest-to-Oldest 3D Glowing Post Pills (3 on screen, 9s each, memory friendly)
  useEffect(() => {
    const map = mapRef.current;
    const spotlightGroup = spotlightLayerRef.current;
    if (!map || !mapReady || !spotlightGroup) return;

    spotlightGroup.clearLayers();
    if (!showPosts) return;

    const orderedPosts = [...mapPosts]
      .filter((p) => Number.isFinite(Number(p.location?.lat)) && Number.isFinite(Number(p.location?.lng)))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    if (orderedPosts.length === 0) return;

    const maxVisible = Math.min(3, orderedPosts.length);
    const activeMarkers = [];
    let nextIdx = 0;

    const mountSpotlight = (idx) => {
      const post = orderedPosts[idx];
      if (!post) return;

      if (activeMarkers.length >= maxVisible) {
        const oldestMarker = activeMarkers.shift();
        if (oldestMarker) {
          oldestMarker.unbindTooltip();
          spotlightGroup.removeLayer(oldestMarker);
        }
      }

      const lat = Number(post.location.lat);
      const lng = Number(post.location.lng);
      const creatorName = escapeHtml(
        post.shop?.name || post.author?.displayName || post.author?.username || 'Citizen'
      );
      const snippet = escapeHtml(getFirstWords(post.content, 7));
      const isBreaking = Boolean(post.isBreaking);

      const pillMarker = L.circleMarker([lat, lng], {
        radius: 9,
        color: isBreaking ? '#fc7c78' : '#38bdf8',
        weight: 2.5,
        opacity: 0.95,
        fillColor: isBreaking ? '#dc2626' : '#10B981',
        fillOpacity: 0.45,
      });

      pillMarker.bindTooltip(
        `<div class="cityclove-glow-pill-wrap">
          <div class="cityclove-glow-pill ${isBreaking ? 'cityclove-glow-pill--breaking' : ''}">
            <div class="cityclove-glow-pill__author">
              <span class="cityclove-glow-pill__dot"></span>
              <span>${creatorName}</span>
            </div>
            <div class="cityclove-glow-pill__text">${snippet}</div>
          </div>
          <div class="cityclove-glow-pill__pin ${isBreaking ? 'cityclove-glow-pill__pin--breaking' : ''}"></div>
        </div>`,
        {
          permanent: true,
          direction: 'top',
          offset: [0, -8],
          interactive: true,
          className: 'cityclove-post-spotlight-tooltip',
        }
      );

      pillMarker.on('click', () => {
        setSelectedShop(null);
        setSelectedPost(post);
        map.flyTo([lat, lng], Math.max(map.getZoom(), 14), { duration: 0.5 });
      });

      pillMarker.addTo(spotlightGroup);
      activeMarkers.push(pillMarker);
    };

    for (let i = 0; i < maxVisible; i += 1) {
      mountSpotlight(nextIdx);
      nextIdx = (nextIdx + 1) % orderedPosts.length;
    }

    if (orderedPosts.length <= maxVisible) {
      return () => {
        activeMarkers.forEach((m) => m.unbindTooltip());
        activeMarkers.length = 0;
        spotlightGroup.clearLayers();
      };
    }

    // Step 1 slot every 3s => each of the 3 pills stays on screen for 9s (triple duration)
    const intervalId = setInterval(() => {
      if (document.hidden) return;
      mountSpotlight(nextIdx);
      nextIdx = (nextIdx + 1) % orderedPosts.length;
    }, 3000);

    return () => {
      clearInterval(intervalId);
      activeMarkers.forEach((m) => m.unbindTooltip());
      activeMarkers.length = 0;
      spotlightGroup.clearLayers();
    };
  }, [mapReady, mapPosts, showPosts]);

  // 7. Render Registered Seller Shop Pins (permanent labels only when zoomed in >= 13 so they don't stack)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !shopsLayerRef.current) return;

    shopsLayerRef.current.clearLayers();
    const showPermanentShopLabels = zoomLevel >= 13;

    mapShops.forEach((shop) => {
      const lat = Number(shop.location?.lat);
      const lng = Number(shop.location?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const color = SHOP_COLORS[shop.category] || '#ea580c';

      L.circleMarker([lat, lng], {
        radius: 13,
        color: 'transparent',
        fillColor: color,
        fillOpacity: 0.22,
        interactive: false,
      }).addTo(shopsLayerRef.current);

      const marker = L.circleMarker([lat, lng], {
        radius: 7.5,
        color: '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      });

      marker.bindTooltip(shop.name, {
        permanent: showPermanentShopLabels,
        direction: 'top',
        offset: [0, -9],
        className: 'cityclove-shop-label',
      });

      marker.on('click', () => {
        setSelectedPost(null);
        setSelectedShop(shop);
        map.flyTo([lat, lng], Math.max(map.getZoom(), 14), { duration: 0.5 });
      });

      marker.addTo(shopsLayerRef.current);
    });
  }, [mapReady, mapShops, zoomLevel]);

  const handleRecenter = () => {
    if (mapRef.current) {
      mapRef.current.flyTo([config.lat, config.lng], Math.round(config.zoom || 12), {
        duration: 0.5,
      });
    }
  };

  return (
    <div
      className={`flex flex-col bg-surface-container-lowest border border-outline-variant/40 overflow-hidden shadow-sm ${
        isFullscreen
          ? 'fixed inset-0 z-[9999] rounded-none'
          : 'relative w-full h-[calc(100dvh-194px)] md:h-[calc(100dvh-128px)] min-h-[460px] rounded-xl'
      }`}
    >
      {/* Inline styling for CityClove-themed Leaflet controls & tooltips */}
      <style>{`
        .cityclove-shop-label {
          background: #ffffff;
          border: 1px solid #cbd5e1;
          color: #0f172a;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 6px;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.14);
          white-space: nowrap;
        }
        .cityclove-shop-label::before {
          border-top-color: #ffffff !important;
        }
        .cityclove-map-tooltip {
          background: #0f172a;
          border: 1px solid rgba(255, 255, 255, 0.15);
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 6px;
        }
        .cityclove-post-spotlight-tooltip {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .cityclove-post-spotlight-tooltip::before {
          display: none !important;
        }
        @keyframes cityclovePillEnter {
          0% {
            opacity: 0;
            transform: translateY(8px) scale(0.92);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .cityclove-glow-pill-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          animation: cityclovePillEnter 260ms cubic-bezier(0.2, 0, 0, 1) forwards;
        }
        .cityclove-glow-pill {
          width: max-content;
          max-width: 224px;
          padding: 7px 12px;
          border-radius: 14px;
          background: linear-gradient(135deg, rgba(11, 29, 22, 0.88) 0%, rgba(0, 74, 52, 0.84) 55%, rgba(12, 74, 110, 0.82) 100%);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border-top: 1.5px solid rgba(110, 231, 183, 0.85);
          border-left: 1px solid rgba(56, 189, 248, 0.65);
          border-right: 1px solid rgba(16, 185, 129, 0.55);
          border-bottom: 3px solid #10B981;
          box-shadow:
            0 5px 0 rgba(0, 66, 43, 0.88),
            0 10px 22px rgba(0, 0, 0, 0.42),
            0 0 18px rgba(56, 189, 248, 0.35),
            inset 0 1px 0 rgba(255, 255, 255, 0.25);
          color: #ffffff;
          white-space: normal;
          cursor: pointer;
          transform: perspective(500px) rotateX(4deg);
        }
        .cityclove-glow-pill--breaking {
          background: linear-gradient(135deg, rgba(45, 10, 14, 0.9) 0%, rgba(127, 29, 29, 0.86) 55%, rgba(146, 64, 14, 0.84) 100%);
          border-top: 1.5px solid rgba(254, 202, 202, 0.85);
          border-left: 1px solid rgba(251, 191, 36, 0.7);
          border-right: 1px solid rgba(248, 113, 113, 0.6);
          border-bottom: 3px solid #f59e0b;
          box-shadow:
            0 5px 0 rgba(127, 29, 29, 0.9),
            0 10px 22px rgba(0, 0, 0, 0.45),
            0 0 18px rgba(245, 158, 11, 0.42),
            inset 0 1px 0 rgba(255, 255, 255, 0.24);
        }
        .cityclove-glow-pill__pin {
          width: 0;
          height: 0;
          margin-top: -1px;
          border-left: 7px solid transparent;
          border-right: 7px solid transparent;
          border-top: 9px solid #10B981;
          filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.45));
        }
        .cityclove-glow-pill__pin--breaking {
          border-top-color: #f59e0b;
        }
        .cityclove-glow-pill__author {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          font-weight: 700;
          color: #4EDEA3;
          line-height: 1.2;
          margin-bottom: 2px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .cityclove-glow-pill--breaking .cityclove-glow-pill__author {
          color: #FFB3AF;
        }
        .cityclove-glow-pill__dot {
          width: 6px;
          height: 6px;
          border-radius: 9999px;
          background: currentColor;
          box-shadow: 0 0 6px currentColor;
          flex-shrink: 0;
        }
        .cityclove-glow-pill__text {
          font-size: 11px;
          font-weight: 500;
          line-height: 1.3;
          color: rgba(255, 255, 255, 0.94);
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .leaflet-container {
          background: #e2e8f0;
          font-family: inherit;
        }
        .leaflet-bar a {
          background-color: #ffffff !important;
          color: #1e293b !important;
          border-color: #e2e8f0 !important;
        }
        .leaflet-bar a:hover {
          background-color: #f1f5f9 !important;
        }
      `}</style>

      {/* CityClove-Themed Light Top Toolbar (Never Overlaps Navbar) */}
      <div className="bg-surface-container-lowest border-b border-outline-variant/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Left: Base Map Switcher + Layer Filter Selector */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full">
          {/* Segmented Street / Satellite Selector */}
          <div className="inline-flex p-0.5 rounded-lg bg-surface-container-low border border-outline-variant/40 shrink-0">
            <button
              type="button"
              onClick={() => setMapStyle('street')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                mapStyle === 'street'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Street
            </button>
            <button
              type="button"
              onClick={() => setMapStyle('satellite')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                mapStyle === 'satellite'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Satellite
            </button>
          </div>

          <div className="h-4 w-px bg-outline-variant/40 shrink-0" />

          {/* Clean Layer Selector Chips */}
          {activeCity === 'Indore' && (
            <button
              type="button"
              onClick={() => {
                setHasRequestedWards(true);
                setShowWards((v) => !v);
              }}
              aria-pressed={showWards}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                showWards
                  ? 'bg-light-primary text-light-on-primary border-light-primary shadow-xs'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant/60 hover:text-light-on-surface'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  showWards ? 'bg-light-on-primary' : 'bg-light-outline/50'
                }`}
              />
              <span>{layersLoading ? 'Loading Wards…' : '85 Wards'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowPosts((v) => !v)}
            aria-pressed={showPosts}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              showPosts
                ? 'bg-light-primary text-light-on-primary border-light-primary shadow-xs'
                : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant/60 hover:text-light-on-surface'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                showPosts ? 'bg-light-on-primary' : 'bg-light-outline/50'
              }`}
            />
            <span>Posts (<span className="tabular-nums">{mapPosts.length}</span>)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShops((v) => !v)}
            aria-pressed={showShops}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              showShops
                ? 'bg-light-primary text-light-on-primary border-light-primary shadow-xs'
                : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant/60 hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">storefront</span>
            <span>Shops (<span className="tabular-nums">{mapShops.length}</span>)</span>
          </button>
        </div>
      </div>

      {/* Map Canvas Container (Takes 100% of Remaining Space) */}
      <div className="relative flex-1 w-full min-h-0">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Floating Map Controls on Map: Full Width / Exit, Zoom +/-, Focus */}
        <div className="absolute top-3 right-3 z-[400] flex flex-col items-end gap-2">
          {/* Full Width / Undo Full Width */}
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            aria-label={isFullscreen ? 'Exit full width' : 'Full width map'}
            title={isFullscreen ? 'Exit full width' : 'Full width map'}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-full backdrop-blur-md border shadow-md font-label text-label-md transition duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              isFullscreen
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface-container-lowest/90 text-light-on-surface border-light-outline-variant/60 hover:bg-light-surface-container-low'
            }`}
          >
            <span
              className="material-symbols-outlined text-[18px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
            </span>
            <span>{isFullscreen ? 'Exit' : 'Full'}</span>
          </button>

          {/* Zoom + / - Stack */}
          <div className="flex flex-col rounded-full bg-light-surface-container-lowest/90 backdrop-blur-md border border-light-outline-variant/60 shadow-md overflow-hidden">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              aria-label="Zoom in"
              title="Zoom in"
              className="w-10 h-10 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low active:scale-95 transition duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">add</span>
            </button>
            <div className="h-px w-full bg-light-outline-variant/50" />
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              aria-label="Zoom out"
              title="Zoom out"
              className="w-10 h-10 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low active:scale-95 transition duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">remove</span>
            </button>
          </div>

          {/* Focus / Recenter */}
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Focus city center"
            title="Focus city center"
            className="w-10 h-10 rounded-full bg-light-surface-container-lowest/90 backdrop-blur-md border border-light-outline-variant/60 text-light-primary shadow-md flex items-center justify-center hover:bg-light-surface-container-low active:scale-95 transition duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              my_location
            </span>
          </button>
        </div>

        {/* Hovered Ward Pill */}
        {hoveredWard && (
          <div className="absolute top-3 left-3 z-[400] bg-surface-container-lowest/95 backdrop-blur-sm text-on-surface px-3 py-1.5 rounded-lg border border-outline-variant/50 text-xs font-semibold shadow-md pointer-events-none">
            Ward {hoveredWard.wardNumber} · <span className="text-primary">{hoveredWard.wardName}</span>
          </div>
        )}

        {/* Loading Indicator (only while Ward GeoJSON is fetching) */}
        {layersLoading && (
          <div className="absolute bottom-4 left-4 z-[400] bg-surface-container-lowest/95 text-on-surface px-3 py-2 rounded-lg border border-outline-variant/50 flex items-center gap-2 text-xs shadow-md pointer-events-none">
            <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span>Loading wards...</span>
          </div>
        )}

        {/* Selected GPS Post Floating Preview Card */}
        {selectedPost && (
          <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-[500] bg-surface-container-lowest/95 backdrop-blur-md text-on-surface rounded-xl p-4 shadow-xl border border-outline-variant/50">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={selectedPost.author?.avatar}
                  alt=""
                  className="w-9 h-9 rounded-lg object-cover border border-outline-variant/40"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm">{selectedPost.author?.displayName}</span>
                    {selectedPost.isBreaking && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold bg-error text-on-error rounded">
                        BREAKING
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-on-surface-variant">
                    {selectedPost.location?.label || activeCity} · {formatRelativeTime(selectedPost.createdAt)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="p-1 text-on-surface-variant hover:text-on-surface rounded-md"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <p className="text-sm text-on-surface line-clamp-3 mb-3">{selectedPost.content}</p>

            <div className="flex items-center justify-between text-xs text-on-surface-variant">
              <div className="flex items-center gap-3 font-medium">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-error">favorite</span>
                  <span className="tabular-nums font-semibold">{selectedPost.likeCount || 0}</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">chat_bubble</span>
                  <span className="tabular-nums font-semibold">{selectedPost.commentCount || 0}</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/post/${selectedPost._id}`)}
                className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90 transition-opacity flex items-center gap-1"
              >
                <span>Open thread</span>
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </button>
            </div>
          </div>
        )}

        {/* Selected Shop Floating Preview Card */}
        {selectedShop && (
          <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-[500] bg-surface-container-lowest/95 backdrop-blur-md text-on-surface rounded-xl p-4 shadow-xl border border-outline-variant/50">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary-container text-on-primary-container flex items-center gap-1">
                    <span className="material-symbols-outlined text-[12px]">storefront</span>
                    <span>{SHOP_CATEGORY_MAP[selectedShop.category]?.label || 'Shop'}</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${selectedShop.isOpen ? 'bg-emerald-500/15 text-emerald-700' : 'bg-error-container text-on-error-container'}`}>
                    {selectedShop.isOpen ? 'Open' : 'Closed'}
                  </span>
                </div>
                <h3 className="font-bold text-base leading-tight">{selectedShop.name}</h3>
                <p className="text-[11px] font-mono text-primary">cityclove.com/shop/{selectedShop.slug}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShop(null)}
                className="p-1 text-on-surface-variant hover:text-on-surface rounded-md"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <p className="text-xs text-on-surface-variant mb-2">
              By <span className="font-semibold text-on-surface">@{selectedShop.owner?.username}</span> ·{' '}
              {selectedShop.location?.address || selectedShop.location?.wardName || activeCity}
            </p>

            <div className="flex items-center justify-between text-xs pt-2 border-t border-outline-variant/20">
              <span className="font-semibold text-amber-700 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">star</span>
                <span className="tabular-nums">{selectedShop.ratingAverage ? selectedShop.ratingAverage.toFixed(1) : 'New'}</span>
                <span className="text-on-surface-variant text-[11px]">({selectedShop.ratingCount || 0})</span>
              </span>
              <button
                type="button"
                onClick={() => navigate(`/shop/${selectedShop.slug}`)}
                className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90 flex items-center gap-1"
              >
                <span>Visit shop</span>
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CityMapFeed;
