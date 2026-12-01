import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
import { TerraDraw, TerraDrawSelectMode, TerraDrawPolygonMode } from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import apiClient from '../../api/axios';
import useUIStore from '../../store/uiStore';
import useAuthStore from '../../store/authStore';
import { formatRelativeTime } from '../../utils/formatDate';
import { SHOP_CATEGORY_MAP } from '../../utils/constants';

const SATELLITE_STYLE = {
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
      attribution: 'Esri, Maxar, Earthstar Geographics',
    },
    'esri-labels': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 19,
    },
    openmaptiles: {
      type: 'vector',
      url: 'https://tiles.openfreemap.org/planet',
    },
  },
  layers: [
    {
      id: 'satellite-base',
      type: 'raster',
      source: 'esri-satellite',
      minzoom: 0,
      maxzoom: 20,
    },
    {
      id: '3d-buildings',
      type: 'fill-extrusion',
      source: 'openmaptiles',
      'source-layer': 'building',
      minzoom: 14,
      layout: {
        visibility: 'none',
      },
      paint: {
        'fill-extrusion-color': '#cbd5e1',
        'fill-extrusion-height': [
          'interpolate',
          ['linear'],
          ['zoom'],
          14,
          0,
          15.2,
          ['coalesce', ['get', 'render_height'], 12],
        ],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-opacity': 0.78,
      },
    },
    {
      id: 'satellite-labels',
      type: 'raster',
      source: 'esri-labels',
      minzoom: 0,
      maxzoom: 20,
      paint: {
        'raster-opacity': 0.9,
      },
    },
  ],
};

// Convert MultiPolygon to largest Polygon for TerraDraw compatibility
const toEditablePolygons = (featureCollection) => {
  if (!featureCollection?.features) return [];
  const out = [];
  featureCollection.features.forEach((f, idx) => {
    if (!f.geometry) return;
    let coords = null;
    if (f.geometry.type === 'Polygon') {
      coords = f.geometry.coordinates;
    } else if (f.geometry.type === 'MultiPolygon' && f.geometry.coordinates.length > 0) {
      let largest = f.geometry.coordinates[0];
      let maxLen = largest[0]?.length || 0;
      for (const poly of f.geometry.coordinates) {
        if ((poly[0]?.length || 0) > maxLen) {
          largest = poly;
          maxLen = poly[0].length;
        }
      }
      coords = largest;
    }
    if (coords) {
      out.push({
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: coords },
        properties: {
          ...f.properties,
          _origIndex: idx,
        },
      });
    }
  });
  return out;
};

const CITY_CONFIG_FALLBACK = {
  Indore: { lng: 75.8577, lat: 22.7196, zoom: 11.8 },
  Bhopal: { lng: 77.4126, lat: 23.2599, zoom: 12.0 },
  Ujjain: { lng: 75.7849, lat: 23.1765, zoom: 12.4 },
  Dewas: { lng: 76.0534, lat: 22.9676, zoom: 12.4 },
};

const CityMapFeed = () => {
  const { activeCity } = useUIStore();
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const drawRef = useRef(null);
  const postsLookupRef = useRef({});
  const shopsLookupRef = useRef({});

  const [mapReady, setMapReady] = useState(false);
  const [show3DBuildings, setShow3DBuildings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showWards, setShowWards] = useState(true);
  const [showNagarNigam, setShowNagarNigam] = useState(true);
  const [show25km, setShow25km] = useState(true);
  const [showPosts, setShowPosts] = useState(true);
  const [showShops, setShowShops] = useState(true);

  const [hoveredWard, setHoveredWard] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [selectedShop, setSelectedShop] = useState(null);

  // Edit mode state (for Indore wards)
  const [isEditMode, setIsEditMode] = useState(false);
  const [drawTool, setDrawTool] = useState('select'); // 'select' | 'polygon'
  const [editingWardMeta, setEditingWardMeta] = useState(null);
  const [editToast, setEditToast] = useState('');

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
  const mapPostsGeoJson = postsRes?.data?.geojson || { type: 'FeatureCollection', features: [] };
  const mapShops = shopsRes?.data?.shops || [];
  const mapShopsGeoJson = shopsRes?.data?.geojson || { type: 'FeatureCollection', features: [] };

  // Keep lookup map of postId -> full post object for instant click preview
  useEffect(() => {
    const lookup = {};
    mapPosts.forEach((p) => {
      lookup[p._id] = p;
    });
    postsLookupRef.current = lookup;
  }, [mapPosts]);

  // Keep lookup map of shopId -> full shop object for instant click preview
  useEffect(() => {
    const lookup = {};
    mapShops.forEach((s) => {
      lookup[s._id] = s;
    });
    shopsLookupRef.current = lookup;
  }, [mapShops]);

  const saveWardsMutation = useMutation({
    mutationFn: (wardsGeoJson) => apiClient.put('/map/layers/Indore/wards', { wards: wardsGeoJson }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['map-layers', 'Indore'] });
      setEditToast('Wards saved to server!');
      setTimeout(() => setEditToast(''), 3500);
    },
    onError: (err) => {
      setEditToast(err?.message || 'Sign in required to save edits');
      setTimeout(() => setEditToast(''), 4000);
    },
  });

  const resetWardsMutation = useMutation({
    mutationFn: () => apiClient.post('/map/layers/Indore/wards/reset'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['map-layers', 'Indore'] });
      setIsEditMode(false);
      setEditToast('Wards reset to official IMC boundaries');
      setTimeout(() => setEditToast(''), 3500);
    },
  });

  // Initialize MapLibre GL JS in 2D top-down view (pitch: 0, bearing: 0)
  useEffect(() => {
    if (!mapContainerRef.current || !config) return;

    setMapReady(false);
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: SATELLITE_STYLE,
      center: [config.lng, config.lat],
      zoom: config.zoom || 11.8,
      pitch: 0,
      bearing: 0,
      maxPitch: 60,
      antialias: true,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' }), 'bottom-left');

    const markReady = () => {
      if (map.style?._loaded || map.isStyleLoaded() || map.loaded()) {
        setMapReady(true);
      }
    };

    map.on('load', () => setMapReady(true));
    map.on('style.load', () => setMapReady(true));
    map.on('styledata', markReady);
    map.on('sourcedata', markReady);
    map.once('render', markReady);

    // Synchronous object styles set style._loaded immediately inside new maplibregl.Map()
    if (map.style?._loaded || map.isStyleLoaded() || map.loaded()) {
      setMapReady(true);
    }

    // Safety fallback: if style object is present after mount, unlock mapReady
    const readyTimer = setTimeout(() => {
      if (map.style?._loaded || map.getStyle()) {
        setMapReady(true);
      }
    }, 600);

    map.on('error', (e) => {
      console.warn('MapLibre notice:', e?.error || e);
    });

    mapRef.current = map;

    return () => {
      clearTimeout(readyTimer);
      if (drawRef.current) {
        try {
          drawRef.current.stop();
        } catch {}
        drawRef.current = null;
      }
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCity, config?.lng, config?.lat]);

  // Resize map cleanly when fullscreen changes
  useEffect(() => {
    if (mapRef.current) {
      setTimeout(() => mapRef.current?.resize(), 50);
    }
  }, [isFullscreen]);

  // Toggle 3D Buildings extrusion (without forced navigation view unless user enables 3D Buildings)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer('3d-buildings')) {
      map.setLayoutProperty('3d-buildings', 'visibility', show3DBuildings ? 'visible' : 'none');
    }
    if (show3DBuildings) {
      map.easeTo({
        pitch: 45,
        zoom: Math.max(map.getZoom(), 15),
        duration: 600,
      });
    } else {
      map.easeTo({
        pitch: 0,
        bearing: 0,
        duration: 500,
      });
    }
  }, [show3DBuildings, mapReady]);

  // Render GeoJSON Layers (25km Belt, Nagar Nigam, 85 Wards)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !layers) return;

    // 1. 25km Metro Radius
    if (layers.metroRadius25km) {
      const src = map.getSource('metro-25km-src');
      if (src) {
        src.setData(layers.metroRadius25km);
        if (map.getLayer('metro-25km-fill')) map.setLayoutProperty('metro-25km-fill', 'visibility', show25km ? 'visible' : 'none');
        if (map.getLayer('metro-25km-line')) map.setLayoutProperty('metro-25km-line', 'visibility', show25km ? 'visible' : 'none');
      } else {
        map.addSource('metro-25km-src', { type: 'geojson', data: layers.metroRadius25km });
        map.addLayer({
          id: 'metro-25km-fill',
          type: 'fill',
          source: 'metro-25km-src',
          layout: { visibility: show25km ? 'visible' : 'none' },
          paint: {
            'fill-color': '#f59e0b',
            'fill-opacity': 0.05,
          },
        });
        map.addLayer({
          id: 'metro-25km-line',
          type: 'line',
          source: 'metro-25km-src',
          layout: { visibility: show25km ? 'visible' : 'none' },
          paint: {
            'line-color': '#fbbf24',
            'line-width': 2.5,
            'line-dasharray': [4, 3],
            'line-opacity': 0.9,
          },
        });
      }
    }

    // 2. Indore Nagar Nigam (IMC) Boundary
    if (layers.nagarNigam) {
      const src = map.getSource('nagar-nigam-src');
      if (src) {
        src.setData(layers.nagarNigam);
        if (map.getLayer('nagar-nigam-glow')) map.setLayoutProperty('nagar-nigam-glow', 'visibility', showNagarNigam ? 'visible' : 'none');
        if (map.getLayer('nagar-nigam-line')) map.setLayoutProperty('nagar-nigam-line', 'visibility', showNagarNigam ? 'visible' : 'none');
      } else {
        map.addSource('nagar-nigam-src', { type: 'geojson', data: layers.nagarNigam });
        map.addLayer({
          id: 'nagar-nigam-glow',
          type: 'line',
          source: 'nagar-nigam-src',
          layout: { visibility: showNagarNigam ? 'visible' : 'none' },
          paint: {
            'line-color': '#22d3ee',
            'line-width': 6,
            'line-opacity': 0.35,
            'line-blur': 4,
          },
        });
        map.addLayer({
          id: 'nagar-nigam-line',
          type: 'line',
          source: 'nagar-nigam-src',
          layout: { visibility: showNagarNigam ? 'visible' : 'none' },
          paint: {
            'line-color': '#06b6d4',
            'line-width': 2.8,
            'line-opacity': 0.95,
          },
        });
      }
    }

    // 3. Indore 85 Wards
    if (layers.wards && !isEditMode) {
      const src = map.getSource('wards-src');
      if (src) {
        src.setData(layers.wards);
        if (map.getLayer('wards-fill')) map.setLayoutProperty('wards-fill', 'visibility', showWards ? 'visible' : 'none');
        if (map.getLayer('wards-line')) map.setLayoutProperty('wards-line', 'visibility', showWards ? 'visible' : 'none');
        if (map.getLayer('wards-label')) map.setLayoutProperty('wards-label', 'visibility', showWards ? 'visible' : 'none');
      } else {
        map.addSource('wards-src', { type: 'geojson', data: layers.wards, generateId: true });
        map.addLayer({
          id: 'wards-fill',
          type: 'fill',
          source: 'wards-src',
          layout: { visibility: showWards ? 'visible' : 'none' },
          paint: {
            'fill-color': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              '#38bdf8',
              '#3b82f6',
            ],
            'fill-opacity': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              0.35,
              0.16,
            ],
          },
        });
        map.addLayer({
          id: 'wards-line',
          type: 'line',
          source: 'wards-src',
          layout: { visibility: showWards ? 'visible' : 'none' },
          paint: {
            'line-color': '#93c5fd',
            'line-width': 1.6,
            'line-opacity': 0.9,
          },
        });
        map.addLayer({
          id: 'wards-label',
          type: 'symbol',
          source: 'wards-src',
          minzoom: 11,
          layout: {
            visibility: showWards ? 'visible' : 'none',
            'text-field': ['concat', 'W', ['get', 'wardNumber']],
            'text-font': ['Noto Sans Regular'],
            'text-size': 11,
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': '#ffffff',
            'text-halo-color': '#0f172a',
            'text-halo-width': 1.5,
          },
        });

        let hoveredId = null;
        const onMouseMove = (e) => {
          if (e.features?.length > 0) {
            if (hoveredId !== null) {
              map.setFeatureState({ source: 'wards-src', id: hoveredId }, { hover: false });
            }
            hoveredId = e.features[0].id;
            map.setFeatureState({ source: 'wards-src', id: hoveredId }, { hover: true });
            const props = e.features[0].properties;
            setHoveredWard({
              wardNumber: props.wardNumber,
              wardName: props.wardName,
            });
            map.getCanvas().style.cursor = 'pointer';
          }
        };
        const onMouseLeave = () => {
          if (hoveredId !== null) {
            map.setFeatureState({ source: 'wards-src', id: hoveredId }, { hover: false });
          }
          hoveredId = null;
          setHoveredWard(null);
          map.getCanvas().style.cursor = '';
        };

        map.on('mousemove', 'wards-fill', onMouseMove);
        map.on('mouseleave', 'wards-fill', onMouseLeave);
      }
    } else if (isEditMode) {
      if (map.getLayer('wards-fill')) map.setLayoutProperty('wards-fill', 'visibility', 'none');
      if (map.getLayer('wards-line')) map.setLayoutProperty('wards-line', 'visibility', 'none');
      if (map.getLayer('wards-label')) map.setLayoutProperty('wards-label', 'visibility', 'none');
    }
  }, [mapReady, layers, isEditMode, showWards, showNagarNigam, show25km]);

  // Render Last 24h GPS Posts as Native WebGL GeoJSON Layers (100% locked to map pan/zoom)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const src = map.getSource('posts-src');
    if (src) {
      src.setData(mapPostsGeoJson);
      if (map.getLayer('posts-halo')) map.setLayoutProperty('posts-halo', 'visibility', showPosts ? 'visible' : 'none');
      if (map.getLayer('posts-circle')) map.setLayoutProperty('posts-circle', 'visibility', showPosts ? 'visible' : 'none');
      if (map.getLayer('posts-label')) map.setLayoutProperty('posts-label', 'visibility', showPosts ? 'visible' : 'none');
    } else {
      map.addSource('posts-src', {
        type: 'geojson',
        data: mapPostsGeoJson,
      });

      map.addLayer({
        id: 'posts-halo',
        type: 'circle',
        source: 'posts-src',
        layout: { visibility: showPosts ? 'visible' : 'none' },
        paint: {
          'circle-radius': ['case', ['boolean', ['get', 'isBreaking'], false], 20, 15],
          'circle-color': ['case', ['boolean', ['get', 'isBreaking'], false], '#ef4444', '#3b82f6'],
          'circle-opacity': 0.32,
        },
      });

      map.addLayer({
        id: 'posts-circle',
        type: 'circle',
        source: 'posts-src',
        layout: { visibility: showPosts ? 'visible' : 'none' },
        paint: {
          'circle-radius': ['case', ['boolean', ['get', 'isBreaking'], false], 10, 8],
          'circle-color': ['case', ['boolean', ['get', 'isBreaking'], false], '#ef4444', '#2563eb'],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      });

      map.addLayer({
        id: 'posts-label',
        type: 'symbol',
        source: 'posts-src',
        minzoom: 10.5,
        layout: {
          visibility: showPosts ? 'visible' : 'none',
          'text-field': ['get', 'authorName'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 11,
          'text-offset': [0, 1.4],
          'text-anchor': 'top',
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': '#0f172a',
          'text-halo-width': 1.6,
        },
      });

      const handlePostClick = (e) => {
        if (!e.features?.length) return;
        const feat = e.features[0];
        const postId = feat.properties?.postId;
        const fullPost = postsLookupRef.current[postId];
        if (fullPost) {
          setSelectedPost(fullPost);
          map.flyTo({
            center: feat.geometry.coordinates,
            zoom: Math.max(map.getZoom(), 14),
            duration: 550,
          });
        }
      };

      const handlePostEnter = () => {
        map.getCanvas().style.cursor = 'pointer';
      };
      const handlePostLeave = () => {
        map.getCanvas().style.cursor = '';
      };

      map.on('click', 'posts-circle', handlePostClick);
      map.on('mouseenter', 'posts-circle', handlePostEnter);
      map.on('mouseleave', 'posts-circle', handlePostLeave);

      return () => {
        map.off('click', 'posts-circle', handlePostClick);
        map.off('mouseenter', 'posts-circle', handlePostEnter);
        map.off('mouseleave', 'posts-circle', handlePostLeave);
      };
    }
  }, [mapReady, mapPostsGeoJson, showPosts]);

  // Render Registered Seller Shops as Native WebGL GeoJSON Layers (Location + Shop Name)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const src = map.getSource('shops-src');
    if (src) {
      src.setData(mapShopsGeoJson);
      if (map.getLayer('shops-halo')) map.setLayoutProperty('shops-halo', 'visibility', showShops ? 'visible' : 'none');
      if (map.getLayer('shops-circle')) map.setLayoutProperty('shops-circle', 'visibility', showShops ? 'visible' : 'none');
      if (map.getLayer('shops-label')) map.setLayoutProperty('shops-label', 'visibility', showShops ? 'visible' : 'none');
    } else {
      map.addSource('shops-src', {
        type: 'geojson',
        data: mapShopsGeoJson,
      });

      map.addLayer({
        id: 'shops-halo',
        type: 'circle',
        source: 'shops-src',
        layout: { visibility: showShops ? 'visible' : 'none' },
        paint: {
          'circle-radius': 18,
          'circle-color': '#f97316',
          'circle-opacity': 0.28,
        },
      });

      map.addLayer({
        id: 'shops-circle',
        type: 'circle',
        source: 'shops-src',
        layout: { visibility: showShops ? 'visible' : 'none' },
        paint: {
          'circle-radius': 9.5,
          'circle-color': [
            'match',
            ['get', 'category'],
            'milk_supply', '#0284c7',
            'goods_by_farmer', '#d97706',
            'vegetable_farms', '#16a34a',
            'msme_industries', '#7c3aed',
            '#ea580c',
          ],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      });

      map.addLayer({
        id: 'shops-label',
        type: 'symbol',
        source: 'shops-src',
        minzoom: 10.5,
        layout: {
          visibility: showShops ? 'visible' : 'none',
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12,
          'text-offset': [0, -1.6],
          'text-anchor': 'bottom',
          'text-allow-overlap': true,
        },
        paint: {
          'text-color': '#fef08a',
          'text-halo-color': '#0f172a',
          'text-halo-width': 2,
        },
      });

      const handleShopClick = (e) => {
        if (!e.features?.length) return;
        const feat = e.features[0];
        const shopId = feat.properties?.shopId;
        const fullShop = shopsLookupRef.current[shopId];
        if (fullShop) {
          setSelectedPost(null);
          setSelectedShop(fullShop);
          map.flyTo({
            center: feat.geometry.coordinates,
            zoom: Math.max(map.getZoom(), 14),
            duration: 550,
          });
        }
      };

      const handleShopEnter = () => {
        map.getCanvas().style.cursor = 'pointer';
      };
      const handleShopLeave = () => {
        map.getCanvas().style.cursor = '';
      };

      map.on('click', 'shops-circle', handleShopClick);
      map.on('click', 'shops-label', handleShopClick);
      map.on('mouseenter', 'shops-circle', handleShopEnter);
      map.on('mouseleave', 'shops-circle', handleShopLeave);

      return () => {
        map.off('click', 'shops-circle', handleShopClick);
        map.off('click', 'shops-label', handleShopClick);
        map.off('mouseenter', 'shops-circle', handleShopEnter);
        map.off('mouseleave', 'shops-circle', handleShopLeave);
      };
    }
  }, [mapReady, mapShopsGeoJson, showShops]);

  // Toggle layer visibility cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const setVis = (id, vis) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis ? 'visible' : 'none');
    };
    setVis('metro-25km-fill', show25km);
    setVis('metro-25km-line', show25km);
    setVis('nagar-nigam-glow', showNagarNigam);
    setVis('nagar-nigam-line', showNagarNigam);
    setVis('wards-fill', showWards && !isEditMode);
    setVis('wards-line', showWards && !isEditMode);
    setVis('wards-label', showWards && !isEditMode);
    setVis('posts-halo', showPosts);
    setVis('posts-circle', showPosts);
    setVis('posts-label', showPosts);
    setVis('shops-halo', showShops);
    setVis('shops-circle', showShops);
    setVis('shops-label', showShops);
  }, [mapReady, show25km, showNagarNigam, showWards, showPosts, showShops, isEditMode]);

  // TerraDraw Interactive Ward Editor (Indore)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !isEditMode || activeCity !== 'Indore' || !layers?.wards) {
      if (drawRef.current) {
        try {
          drawRef.current.stop();
        } catch {}
        drawRef.current = null;
      }
      setEditingWardMeta(null);
      return;
    }

    const draw = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({ map }),
      modes: [
        new TerraDrawSelectMode({
          flags: {
            polygon: {
              feature: {
                draggable: true,
                coordinates: {
                  midpoints: true,
                  draggable: true,
                  deletable: true,
                },
              },
            },
          },
        }),
        new TerraDrawPolygonMode(),
      ],
    });

    draw.start();
    draw.setMode(drawTool);

    const editableFeatures = toEditablePolygons(layers.wards);
    if (editableFeatures.length > 0) {
      draw.addFeatures(editableFeatures);
    }

    draw.on('select', (id) => {
      const snapshot = draw.getSnapshot();
      const feat = snapshot.find((f) => f.id === id);
      if (feat) {
        setEditingWardMeta({
          id: feat.id,
          wardNumber: feat.properties?.wardNumber || '',
          wardName: feat.properties?.wardName || '',
        });
      }
    });

    draw.on('deselect', () => {
      setEditingWardMeta(null);
    });

    drawRef.current = draw;

    return () => {
      try {
        draw.stop();
      } catch {}
      drawRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, mapReady, activeCity]);

  useEffect(() => {
    if (drawRef.current && isEditMode) {
      drawRef.current.setMode(drawTool);
    }
  }, [drawTool, isEditMode]);

  const handleApplyWardMeta = () => {
    if (!drawRef.current || !editingWardMeta) return;
    const snapshot = drawRef.current.getSnapshot();
    const feat = snapshot.find((f) => f.id === editingWardMeta.id);
    if (!feat) return;
    feat.properties = {
      ...feat.properties,
      wardNumber: editingWardMeta.wardNumber,
      wardName: editingWardMeta.wardName,
      label: `Ward ${editingWardMeta.wardNumber}: ${editingWardMeta.wardName}`,
    };
    setEditToast('Updated selected ward details — click Save to persist');
    setTimeout(() => setEditToast(''), 2500);
  };

  const handleSaveEdits = useCallback(() => {
    if (!drawRef.current) return;
    const snapshot = drawRef.current.getSnapshot();
    const cleaned = {
      type: 'FeatureCollection',
      features: snapshot
        .filter((f) => f.geometry?.type === 'Polygon')
        .map((f, idx) => ({
          type: 'Feature',
          id: f.id,
          geometry: f.geometry,
          properties: {
            ...f.properties,
            wardNumber: f.properties?.wardNumber || String(idx + 1),
            wardName: f.properties?.wardName || `Custom Ward ${idx + 1}`,
          },
        })),
    };
    saveWardsMutation.mutate(cleaned);
  }, [saveWardsMutation]);

  const handleExportGeoJson = () => {
    const data = drawRef.current
      ? { type: 'FeatureCollection', features: drawRef.current.getSnapshot() }
      : layers?.wards;
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCity.toLowerCase()}_wards.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-[9999] bg-slate-950'
          : 'relative w-full h-[calc(100vh-210px)] min-h-[540px] rounded-2xl overflow-hidden border border-outline-variant/40 shadow-xl bg-slate-950'
      }`}
    >
      {/* Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Top Left Status & Layer Controls */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 max-w-[calc(100%-64px)]">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/90 backdrop-blur-md text-white px-3 py-2 rounded-xl border border-white/15 shadow-xl text-xs">
          <span className="font-semibold text-cyan-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {activeCity} Satellite
          </span>
          <span className="text-white/30">|</span>
          <span className="text-white/80 font-medium tabular-nums">{mapPosts.length} posts (24h)</span>

          <button
            type="button"
            onClick={() => setShow3DBuildings((v) => !v)}
            className={`ml-1 px-2.5 py-1 rounded-md font-medium transition-colors ${
              show3DBuildings ? 'bg-cyan-500 text-slate-950 font-semibold shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
            title="Toggle 3D Buildings extrusion"
          >
            3D Buildings
          </button>

          <button
            type="button"
            onClick={() => setShow25km((v) => !v)}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              show25km ? 'bg-amber-400 text-slate-950 font-semibold shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            25km Belt
          </button>

          {activeCity === 'Indore' && (
            <>
              <button
                type="button"
                onClick={() => setShowNagarNigam((v) => !v)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  showNagarNigam ? 'bg-cyan-400 text-slate-950 font-semibold shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                Nagar Nigam
              </button>
              <button
                type="button"
                onClick={() => setShowWards((v) => !v)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  showWards ? 'bg-indigo-400 text-slate-950 font-semibold shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                85 Wards
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowPosts((v) => !v)}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              showPosts ? 'bg-emerald-400 text-slate-950 font-semibold shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            24h GPS
          </button>

          <button
            type="button"
            onClick={() => setShowShops((v) => !v)}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors flex items-center gap-1 ${
              showShops ? 'bg-orange-400 text-slate-950 font-semibold shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">storefront</span>
            <span>Shops (<span className="tabular-nums">{mapShops.length}</span>)</span>
          </button>

          {activeCity === 'Indore' && (
            <button
              type="button"
              onClick={() => setIsEditMode((v) => !v)}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors flex items-center gap-1 ${
                isEditMode
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]">
                {isEditMode ? 'close' : 'edit'}
              </span>
              <span>{isEditMode ? 'Exit Editor' : 'Edit Wards'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white font-medium flex items-center gap-1"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            <span className="material-symbols-outlined text-[14px]">
              {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
            </span>
            <span>{isFullscreen ? 'Exit' : 'Full'}</span>
          </button>
        </div>

        {/* Hovered Ward Pill */}
        {hoveredWard && !isEditMode && (
          <div className="self-start bg-slate-900/90 backdrop-blur-md text-white px-3 py-1.5 rounded-lg border border-indigo-400/40 text-xs font-semibold shadow-lg">
            Ward {hoveredWard.wardNumber} · <span className="text-indigo-300">{hoveredWard.wardName}</span>
          </div>
        )}

        {/* Ward Editor Toolbar */}
        {isEditMode && activeCity === 'Indore' && (
          <div className="bg-slate-900/95 backdrop-blur-md text-white p-3 rounded-xl border border-rose-400/40 shadow-xl flex flex-col gap-2.5 max-w-md">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setDrawTool('select')}
                className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1 ${
                  drawTool === 'select' ? 'bg-indigo-500 text-white shadow-sm' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">near_me</span>
                <span>Select / Reshape Ward</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawTool('polygon')}
                className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1 ${
                  drawTool === 'polygon' ? 'bg-indigo-500 text-white shadow-sm' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">polyline</span>
                <span>Draw New Ward</span>
              </button>
              <button
                type="button"
                onClick={handleSaveEdits}
                disabled={saveWardsMutation.isPending || !isAuthenticated}
                className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold disabled:opacity-50 flex items-center gap-1 shadow-sm"
              >
                <span className="material-symbols-outlined text-[14px]">save</span>
                <span>{saveWardsMutation.isPending ? 'Saving...' : 'Save'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportGeoJson}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-medium flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[14px]">download</span>
                <span>GeoJSON</span>
              </button>
              <button
                type="button"
                onClick={() => resetWardsMutation.mutate()}
                disabled={resetWardsMutation.isPending}
                className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-200 font-medium flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[14px]">refresh</span>
                <span>Reset</span>
              </button>
            </div>

            {editingWardMeta && (
              <div className="flex items-center gap-2 pt-1 border-t border-white/10 text-xs">
                <input
                  type="text"
                  value={editingWardMeta.wardNumber}
                  onChange={(e) => setEditingWardMeta({ ...editingWardMeta, wardNumber: e.target.value })}
                  placeholder="Ward #"
                  className="w-16 bg-slate-800 border border-white/20 rounded px-2 py-1 text-white"
                />
                <input
                  type="text"
                  value={editingWardMeta.wardName}
                  onChange={(e) => setEditingWardMeta({ ...editingWardMeta, wardName: e.target.value })}
                  placeholder="Ward Name"
                  className="flex-1 bg-slate-800 border border-white/20 rounded px-2 py-1 text-white"
                />
                <button
                  type="button"
                  onClick={handleApplyWardMeta}
                  className="px-2 py-1 rounded bg-cyan-500 text-slate-950 font-bold"
                >
                  Apply
                </button>
              </div>
            )}

            <p className="text-[11px] text-white/60">
              Click any ward polygon to drag vertices or move it. Draw new polygons or export GeoJSON anytime.
            </p>
          </div>
        )}

        {editToast && (
          <div className="self-start bg-emerald-500 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-bold shadow-lg">
            {editToast}
          </div>
        )}
      </div>

      {/* Loading Indicator */}
      {(!mapReady || layersLoading) && (
        <div className="absolute inset-0 z-10 bg-slate-950/70 backdrop-blur-sm flex flex-col items-center justify-center text-white gap-2 pointer-events-none">
          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold text-cyan-200">Loading Satellite Map & Wards...</span>
        </div>
      )}

      {/* Selected GPS Post Floating Preview Card */}
      {selectedPost && (
        <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-30 bg-surface-container-lowest/95 backdrop-blur-md text-on-surface rounded-2xl p-4 shadow-2xl border border-outline-variant/40">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5">
              <img
                src={selectedPost.author?.avatar}
                alt=""
                className="w-9 h-9 rounded-full object-cover border border-outline-variant/40"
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
              className="p-1 text-on-surface-variant hover:text-on-surface rounded-full"
            >
              ✕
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
              className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-90 transition-opacity flex items-center gap-1"
            >
              <span>Open thread</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </button>
          </div>
        </div>
      )}

      {/* Selected Shop Floating Preview Card */}
      {selectedShop && (
        <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-30 bg-surface-container-lowest/95 backdrop-blur-md text-on-surface rounded-2xl p-4 shadow-2xl border border-outline-variant/40">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary-container text-on-primary-container flex items-center gap-1">
                  <span className="material-symbols-outlined text-[12px]">storefront</span>
                  <span>{SHOP_CATEGORY_MAP[selectedShop.category]?.label || 'Shop'}</span>
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${selectedShop.isOpen ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-error-container text-on-error-container'}`}>
                  {selectedShop.isOpen ? 'Open' : 'Closed'}
                </span>
              </div>
              <h3 className="font-bold text-base leading-tight">{selectedShop.name}</h3>
              <p className="text-[11px] font-mono text-primary">cityclove.com/shop/{selectedShop.slug}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedShop(null)}
              className="p-1 text-on-surface-variant hover:text-on-surface rounded-full"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>

          <p className="text-xs text-on-surface-variant mb-2">
            By <span className="font-semibold text-on-surface">@{selectedShop.owner?.username}</span> ·{' '}
            {selectedShop.location?.address || selectedShop.location?.wardName || activeCity}
          </p>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-outline-variant/20">
            <span className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">star</span>
              <span className="tabular-nums">{selectedShop.ratingAverage ? selectedShop.ratingAverage.toFixed(1) : 'New'}</span>
              <span className="text-on-surface-variant text-[11px]">({selectedShop.ratingCount || 0})</span>
            </span>
            <button
              type="button"
              onClick={() => navigate(`/shop/${selectedShop.slug}`)}
              className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-90 flex items-center gap-1"
            >
              <span>Visit shop</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CityMapFeed;
