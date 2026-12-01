import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
import apiClient from '../../api/axios';
import { SHOP_CATEGORIES } from '../../utils/constants';
import useAuthStore from '../../store/authStore';

const MINI_MAP_STYLE = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    'esri-satellite': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 19,
    },
    'esri-labels': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 19,
    },
  },
  layers: [
    { id: 'sat', type: 'raster', source: 'esri-satellite' },
    { id: 'lbl', type: 'raster', source: 'esri-labels', paint: { 'raster-opacity': 0.9 } },
  ],
};

const toSlug = (val) =>
  String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

const ShopRegisterModal = ({ initialCategory = 'shop', city = 'Indore', onClose, onCreated }) => {
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuthStore();

  const [category, setCategory] = useState(initialCategory);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [about, setAbout] = useState('');
  const [servicesInput, setServicesInput] = useState('');
  const [address, setAddress] = useState('');

  // Store Creator exact location
  const [location, setLocation] = useState({
    lat: city === 'Bhopal' ? 23.2599 : city === 'Ujjain' ? 23.1765 : city === 'Dewas' ? 22.9676 : 22.7196,
    lng: city === 'Bhopal' ? 77.4126 : city === 'Ujjain' ? 75.7849 : city === 'Dewas' ? 76.0534 : 75.8577,
    wardNumber: '',
    wardName: '',
  });

  // Areas covered
  const [allAreas, setAllAreas] = useState(false);
  const [selectedWards, setSelectedWards] = useState([]); // [{ wardNumber, wardName }]

  // Optional registration numbers (revealed by buttons)
  const [showKiranaInput, setShowKiranaInput] = useState(false);
  const [kiranaNumber, setKiranaNumber] = useState('');
  const [showMsmeInput, setShowMsmeInput] = useState(category === 'msme_industries');
  const [msmeNumber, setMsmeNumber] = useState('');

  // Map mode: 'pin' (creator location) | 'wards' (ward coverage selector)
  const [mapMode, setMapMode] = useState('pin');
  const [errorMsg, setErrorMsg] = useState('');

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);

  // Sync slug with shop title unless user manually edited slug
  useEffect(() => {
    if (!slugTouched) {
      setSlug(toSlug(name));
    }
  }, [name, slugTouched]);

  useEffect(() => {
    if (category === 'msme_industries') setShowMsmeInput(true);
  }, [category]);

  // Live slug check
  const { data: slugCheck } = useQuery({
    queryKey: ['check-shop-slug', slug],
    queryFn: () => apiClient.get('/shops/check-slug', { params: { slug } }),
    enabled: slug.length >= 3,
  });

  // Load city wards for interactive ward selector
  const { data: layersRes } = useQuery({
    queryKey: ['map-layers', city],
    queryFn: () => apiClient.get(`/map/layers/${city}`),
    enabled: !!city,
  });
  const wardsGeo = layersRes?.data?.wards;

  // Keep refs for map click handlers
  const mapModeRef = useRef(mapMode);
  mapModeRef.current = mapMode;
  const allAreasRef = useRef(allAreas);
  allAreasRef.current = allAreas;

  // Initialize interactive satellite picker map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    setMapReady(false);

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: MINI_MAP_STYLE,
      center: [location.lng, location.lat],
      zoom: 12,
      pitch: 0,
      bearing: 0,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    const marker = new maplibregl.Marker({ color: '#f97316', draggable: true })
      .setLngLat([location.lng, location.lat])
      .addTo(map);

    marker.on('dragend', () => {
      const lngLat = marker.getLngLat();
      setLocation((prev) => ({ ...prev, lat: Number(lngLat.lat.toFixed(6)), lng: Number(lngLat.lng.toFixed(6)) }));
    });

    map.on('style.load', () => {
      setMapReady(true);
    });

    map.on('click', (e) => {
      if (mapModeRef.current === 'pin') {
        const { lng, lat } = e.lngLat;
        marker.setLngLat([lng, lat]);
        let detectedWardNo = '';
        let detectedWardName = '';
        if (map.getLayer('picker-wards-fill')) {
          const feats = map.queryRenderedFeatures(e.point, { layers: ['picker-wards-fill'] });
          if (feats?.length) {
            detectedWardNo = String(feats[0].properties?.wardNumber || '');
            detectedWardName = feats[0].properties?.wardName || '';
          }
        }
        setLocation((prev) => ({
          ...prev,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          wardNumber: detectedWardNo || prev.wardNumber,
          wardName: detectedWardName || prev.wardName,
        }));
      } else if (mapModeRef.current === 'wards' && !allAreasRef.current) {
        if (map.getLayer('picker-wards-fill')) {
          const feats = map.queryRenderedFeatures(e.point, { layers: ['picker-wards-fill'] });
          if (feats?.length) {
            const wardNumber = String(feats[0].properties?.wardNumber || '');
            const wardName = feats[0].properties?.wardName || `Ward ${wardNumber}`;
            if (wardNumber) {
              setSelectedWards((prev) => {
                const exists = prev.some((w) => w.wardNumber === wardNumber);
                if (exists) return prev.filter((w) => w.wardNumber !== wardNumber);
                return [...prev, { wardNumber, wardName }];
              });
            }
          }
        }
      }
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city]);

  // Render wards on picker map & highlight selected wards
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !wardsGeo) return;

    ['picker-wards-fill', 'picker-wards-line', 'picker-wards-label'].forEach((id) => {
      if (map.getLayer(id)) map.removeLayer(id);
    });
    if (map.getSource('picker-wards-src')) map.removeSource('picker-wards-src');

    const selectedNums = selectedWards.map((w) => w.wardNumber);

    map.addSource('picker-wards-src', { type: 'geojson', data: wardsGeo });
    map.addLayer({
      id: 'picker-wards-fill',
      type: 'fill',
      source: 'picker-wards-src',
      paint: {
        'fill-color': allAreas
          ? '#22c55e'
          : [
              'case',
              ['in', ['get', 'wardNumber'], ['literal', selectedNums]],
              '#22c55e',
              '#4f6ef7',
            ],
        'fill-opacity': allAreas
          ? 0.28
          : [
              'case',
              ['in', ['get', 'wardNumber'], ['literal', selectedNums]],
              0.45,
              0.12,
            ],
      },
    });
    map.addLayer({
      id: 'picker-wards-line',
      type: 'line',
      source: 'picker-wards-src',
      paint: {
        'line-color': '#93c5fd',
        'line-width': 1.1,
      },
    });
    map.addLayer({
      id: 'picker-wards-label',
      type: 'symbol',
      source: 'picker-wards-src',
      minzoom: 12,
      layout: {
        'text-field': ['concat', 'W', ['get', 'wardNumber']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 10,
      },
      paint: {
        'text-color': '#ffffff',
        'text-halo-color': '#0f172a',
        'text-halo-width': 1.2,
      },
    });
  }, [mapReady, wardsGeo, selectedWards, allAreas]);

  const handleUseMyGPS = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLocation((prev) => ({ ...prev, lat, lng }));
        markerRef.current?.setLngLat([lng, lat]);
        mapRef.current?.flyTo({ center: [lng, lat], zoom: 14.5 });
      },
      () => setErrorMsg('Could not get browser GPS; click on the map to place your pin.')
    );
  };

  const createShopMutation = useMutation({
    mutationFn: (payload) => apiClient.post('/shops', payload),
    onSuccess: (res) => {
      if (user) {
        updateUser({
          isSeller: true,
          defaultArea: location.wardName ? `Ward ${location.wardNumber} · ${location.wardName}` : address || user.defaultArea,
        });
      }
      queryClient.invalidateQueries({ queryKey: ['userShops'] });
      queryClient.invalidateQueries({ queryKey: ['city-shops'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      onCreated?.(res.data.shop);
      onClose();
    },
    onError: (err) => {
      setErrorMsg(err?.error || err?.message || 'Failed to register shop');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim()) return setErrorMsg('Please enter your shop title');
    if (slug.length < 3) return setErrorMsg('Unique shop link must be at least 3 characters');

    createShopMutation.mutate({
      name: name.trim(),
      slug,
      category,
      about,
      servicesOffered: servicesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      city,
      location: {
        ...location,
        address: address.trim(),
      },
      areasCovered: {
        allAreas,
        wards: allAreas ? [] : selectedWards,
      },
      registrations: {
        kiranaVyapariSanghNumber: showKiranaInput ? kiranaNumber.trim() : '',
        msmeNumber: showMsmeInput ? msmeNumber.trim() : '',
      },
    });
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-surface-container-lowest text-on-surface rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl border border-outline-variant/40 p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3 mb-4">
          <div>
            <h2 className="text-xl font-bold">Register & Open Seller Shop</h2>
            <p className="text-xs text-on-surface-variant">
              Your public storefront will be live at <span className="font-semibold text-primary">cityclove.com/shop/{slug || 'your-shop'}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-surface-container text-on-surface-variant">
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-error-container text-on-error-container text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2">
              Shop Category
            </label>
            <div className="flex flex-wrap gap-2">
              {SHOP_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-all ${
                    category === cat.id
                      ? 'bg-primary text-on-primary border-primary shadow-sm'
                      : 'bg-surface-container text-on-surface-variant border-outline-variant/40 hover:bg-surface-variant'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Title & Unique Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1">Title of Shop *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Malwa Pure Dairy"
                className="w-full rounded-xl border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1">Unique Shop Link *</label>
              <div className="flex items-center rounded-xl border border-outline-variant bg-surface overflow-hidden focus-within:border-primary">
                <span className="px-2.5 py-2 text-[11px] font-semibold bg-surface-container text-on-surface-variant whitespace-nowrap">
                  cityclove.com/shop/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(toSlug(e.target.value));
                  }}
                  placeholder="malwa-dairy"
                  className="w-full px-2 py-2 text-sm bg-transparent text-on-surface outline-none"
                  required
                />
              </div>
              {slug.length >= 3 && slugCheck?.data && (
                <p className={`text-[11px] mt-1 font-semibold ${slugCheck.data.available ? 'text-emerald-600' : 'text-error'}`}>
                  {slugCheck.data.available ? '✓ Link is available' : '✕ Link is already taken'}
                </p>
              )}
            </div>
          </div>

          {/* About & Services Offered */}
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1">About Shop</label>
            <textarea
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Describe what you supply, timings, freshness guarantee..."
              rows={2}
              className="w-full rounded-xl border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1">
              Services Offered <span className="font-normal">(comma separated)</span>
            </label>
            <input
              type="text"
              value={servicesInput}
              onChange={(e) => setServicesInput(e.target.value)}
              placeholder="Home Delivery, Wholesale Supply, Organic Produce"
              className="w-full rounded-xl border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface outline-none focus:border-primary"
            />
          </div>

          {/* Registration Buttons: Kirana Vyapari Sangh & MSME Number */}
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowKiranaInput((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                  showKiranaInput
                    ? 'bg-amber-500/15 border-amber-500 text-amber-800'
                    : 'bg-surface-container border-outline-variant text-on-surface-variant hover:bg-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">badge</span>
                <span>{showKiranaInput ? 'Hide Kirana Vyapari Sangh No.' : '+ Kirana Shop No. (Vyapari Sangh)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowMsmeInput((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                  showMsmeInput
                    ? 'bg-indigo-500/15 border-indigo-500 text-indigo-800'
                    : 'bg-surface-container border-outline-variant text-on-surface-variant hover:bg-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">factory</span>
                <span>{showMsmeInput ? 'Hide MSME Number' : '+ Add MSME / Udyam Number'}</span>
              </button>
            </div>

            {showKiranaInput && (
              <input
                type="text"
                value={kiranaNumber}
                onChange={(e) => setKiranaNumber(e.target.value)}
                placeholder="Enter Kirana Shop Number of Vyapari Sangh (e.g. IND-KVS-2026-1024)"
                className="w-full rounded-xl border border-amber-400/60 bg-surface px-3 py-2 text-sm text-on-surface outline-none focus:border-amber-500"
              />
            )}

            {showMsmeInput && (
              <input
                type="text"
                value={msmeNumber}
                onChange={(e) => setMsmeNumber(e.target.value)}
                placeholder="Enter MSME / Udyam Registration Number (e.g. UDYAM-MP-23-0012345)"
                className="w-full rounded-xl border border-indigo-400/60 bg-surface px-3 py-2 text-sm text-on-surface outline-none focus:border-indigo-500"
              />
            )}
          </div>

          {/* Interactive Map: Store Location + Ward Coverage Selector + All Areas */}
          <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-low p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMapMode('pin')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 ${
                    mapMode === 'pin' ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">location_on</span>
                  <span>Set Store Location</span>
                </button>
                {city === 'Indore' && (
                  <button
                    type="button"
                    onClick={() => setMapMode('wards')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 ${
                      mapMode === 'wards' ? 'bg-emerald-600 text-white' : 'bg-surface text-on-surface-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">map</span>
                    <span>Select Covered Wards (<span className="tabular-nums">{selectedWards.length}</span>)</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUseMyGPS}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold bg-surface border border-outline-variant hover:bg-surface-variant inline-flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">my_location</span>
                  <span>My GPS</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAllAreas((v) => !v)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold border inline-flex items-center gap-1 ${
                    allAreas
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-surface text-on-surface border-outline-variant'
                  }`}
                >
                  {allAreas && <span className="material-symbols-outlined text-[14px]">check</span>}
                  <span>{allAreas ? 'All Areas Covered' : 'All Areas'}</span>
                </button>
              </div>
            </div>

            <div ref={mapContainerRef} className="w-full h-56 rounded-xl overflow-hidden border border-outline-variant/40 bg-slate-900" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-surface px-2.5 py-1.5 rounded-lg border border-outline-variant/30">
                <span className="font-bold text-on-surface-variant">Pinned GPS: </span>
                <span className="font-mono">{location.lat}, {location.lng}</span>
                {location.wardNumber && (
                  <span className="ml-1.5 text-primary font-semibold">
                    (Ward {location.wardNumber} · {location.wardName})
                  </span>
                )}
              </div>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop Landmark / Street Address"
                className="bg-surface px-2.5 py-1.5 rounded-lg border border-outline-variant/50 text-on-surface outline-none focus:border-primary"
              />
            </div>

            {!allAreas && selectedWards.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedWards.map((w) => (
                  <span
                    key={w.wardNumber}
                    onClick={() => setSelectedWards((prev) => prev.filter((x) => x.wardNumber !== w.wardNumber))}
                    className="px-2 py-0.5 rounded-full bg-emerald-600/15 text-emerald-700 border border-emerald-500/30 text-[11px] font-semibold cursor-pointer hover:bg-rose-500/15 hover:text-rose-700"
                    title="Click to remove"
                  >
                    Ward {w.wardNumber} · {w.wardName} ✕
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-surface-container text-on-surface-variant hover:bg-surface-variant"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createShopMutation.isPending}
              className="px-6 py-2 rounded-xl text-sm font-bold bg-primary text-on-primary hover:opacity-90 disabled:opacity-50"
            >
              {createShopMutation.isPending ? 'Opening Shop...' : 'Open Shop Now'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ShopRegisterModal;
