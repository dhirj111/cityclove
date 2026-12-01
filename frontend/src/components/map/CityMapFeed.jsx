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

const CityMapFeed = () => {
  const { activeCity } = useUIStore();
  const navigate = useNavigate();

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const baseLayerRef = useRef(null);
  const labelsLayerRef = useRef(null);
  const beltLayerRef = useRef(null);
  const imcLayerRef = useRef(null);
  const wardsLayerRef = useRef(null);
  const wardLabelsLayerRef = useRef(null);
  const postsLayerRef = useRef(null);
  const shopsLayerRef = useRef(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapStyle, setMapStyle] = useState('satellite'); // 'satellite' | 'street'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showWards, setShowWards] = useState(true);
  const [showNagarNigam, setShowNagarNigam] = useState(true);
  const [show25km, setShow25km] = useState(true);
  const [showPosts, setShowPosts] = useState(true);
  const [showShops, setShowShops] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(12);

  const [hoveredWard, setHoveredWard] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [selectedShop, setSelectedShop] = useState(null);

  const { data: configRes } = useQuery({
    queryKey: ['map-config', activeCity],
    queryFn: () => apiClient.get(`/map/config/${activeCity}`),
    enabled: !!activeCity,
  });

  const { data: layersRes, isLoading: layersLoading } = useQuery({
    queryKey: ['map-layers', activeCity],
    queryFn: () => apiClient.get(`/map/layers/${activeCity}`),
    enabled: !!activeCity,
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

    L.control.zoom({ position: 'topright' }).addTo(map);
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);

    const satBase = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: 'Esri, Maxar',
      }
    );

    const satLabels = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        opacity: 0.9,
      }
    );

    satBase.addTo(map);
    satLabels.addTo(map);

    baseLayerRef.current = satBase;
    labelsLayerRef.current = satLabels;

    beltLayerRef.current = L.layerGroup().addTo(map);
    imcLayerRef.current = L.layerGroup().addTo(map);
    wardsLayerRef.current = L.layerGroup().addTo(map);
    wardLabelsLayerRef.current = L.layerGroup();
    postsLayerRef.current = L.layerGroup().addTo(map);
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

    beltLayerRef.current?.clearLayers();
    imcLayerRef.current?.clearLayers();
    wardsLayerRef.current?.clearLayers();
    wardLabelsLayerRef.current?.clearLayers();

    if (layers.metroRadius25km) {
      L.geoJSON(layers.metroRadius25km, {
        style: {
          color: '#f59e0b',
          weight: 2,
          dashArray: '6, 4',
          fillColor: '#f59e0b',
          fillOpacity: 0.04,
        },
        interactive: false,
      }).addTo(beltLayerRef.current);
    }

    if (layers.nagarNigam) {
      L.geoJSON(layers.nagarNigam, {
        style: {
          color: '#06b6d4',
          weight: 2.8,
          opacity: 0.95,
          fill: false,
        },
        interactive: false,
      }).addTo(imcLayerRef.current);
    }

    if (layers.wards) {
      L.geoJSON(layers.wards, {
        style: {
          color: '#93c5fd',
          weight: 1.4,
          opacity: 0.9,
          fillColor: '#0066cc',
          fillOpacity: 0.14,
        },
        onEachFeature: (feature, layer) => {
          const props = feature.properties || {};
          layer.on('mouseover', () => {
            layer.setStyle({
              fillColor: '#38bdf8',
              fillOpacity: 0.35,
              weight: 2.2,
            });
            setHoveredWard({
              wardNumber: props.wardNumber,
              wardName: props.wardName,
            });
          });
          layer.on('mouseout', () => {
            layer.setStyle({
              fillColor: '#0066cc',
              fillOpacity: 0.14,
              weight: 1.4,
            });
            setHoveredWard(null);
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

    syncGroup(beltLayerRef.current, show25km);
    syncGroup(imcLayerRef.current, showNagarNigam);
    syncGroup(wardsLayerRef.current, showWards);
    syncGroup(wardLabelsLayerRef.current, showWards && zoomLevel >= 12);
    syncGroup(postsLayerRef.current, showPosts);
    syncGroup(shopsLayerRef.current, showShops);
  }, [mapReady, show25km, showNagarNigam, showWards, showPosts, showShops, zoomLevel]);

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
          : 'relative w-full h-[calc(100dvh-194px)] md:h-[calc(100dvh-132px)] min-h-[460px] rounded-xl'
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
          {/* Segmented Satellite / Street Selector */}
          <div className="inline-flex p-0.5 rounded-lg bg-surface-container-low border border-outline-variant/40 shrink-0">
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
          </div>

          <div className="h-4 w-px bg-outline-variant/40 shrink-0" />

          {/* Clean Layer Selector Chips */}
          {activeCity === 'Indore' && (
            <>
              <button
                type="button"
                onClick={() => setShowWards((v) => !v)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                  showWards
                    ? 'bg-primary-container text-on-primary-container border-primary/30'
                    : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:text-on-surface'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span>85 Wards</span>
              </button>

              <button
                type="button"
                onClick={() => setShowNagarNigam((v) => !v)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                  showNagarNigam
                    ? 'bg-primary-container text-on-primary-container border-primary/30'
                    : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:text-on-surface'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-cyan-500" />
                <span>Nagar Nigam</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShow25km((v) => !v)}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
              show25km
                ? 'bg-primary-container text-on-primary-container border-primary/30'
                : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:text-on-surface'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>25km Belt</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPosts((v) => !v)}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
              showPosts
                ? 'bg-primary-container text-on-primary-container border-primary/30'
                : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:text-on-surface'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-blue-600" />
            <span>Posts (<span className="tabular-nums">{mapPosts.length}</span>)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShops((v) => !v)}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
              showShops
                ? 'bg-primary-container text-on-primary-container border-primary/30'
                : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">storefront</span>
            <span>Shops (<span className="tabular-nums">{mapShops.length}</span>)</span>
          </button>
        </div>

        {/* Right: Recenter & Fullscreen */}
        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          <button
            type="button"
            onClick={handleRecenter}
            className="px-2.5 py-1 rounded-md bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 text-xs font-semibold text-on-surface flex items-center gap-1 transition-colors"
            title="Recenter map"
          >
            <span className="material-symbols-outlined text-[15px] text-primary">my_location</span>
            <span className="hidden sm:inline">Center</span>
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="px-2.5 py-1 rounded-md bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 text-xs font-semibold text-on-surface flex items-center gap-1 transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            <span className="material-symbols-outlined text-[15px]">
              {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
            </span>
            <span>{isFullscreen ? 'Exit' : 'Full'}</span>
          </button>
        </div>
      </div>

      {/* Map Canvas Container (Takes 100% of Remaining Space) */}
      <div className="relative flex-1 w-full min-h-0">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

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
