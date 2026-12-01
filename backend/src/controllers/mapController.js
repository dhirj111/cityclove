// ============================================================
// CityClove — Map & 3D GeoJSON Controller
// Serves city map configs, Indore 85 wards, Nagar Nigam boundary,
// 25km metro radius, editable ward persistence, and 24h GPS posts.
// ============================================================

const fs = require('fs');
const path = require('path');
const turf = require('@turf/turf');
const postRepository = require('../repositories/postRepository');
const { enrichPosts } = require('../services/feedService');
const { success, badRequest } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

const DATA_DIR = path.join(__dirname, '../data');
const ORIGINAL_WARDS_PATH = path.join(DATA_DIR, 'wards_indore.geojson');
const CUSTOM_WARDS_PATH = path.join(DATA_DIR, 'wards_indore.custom.geojson');

const CITY_CENTERS = {
  Indore: { lng: 75.8577, lat: 22.7196, zoom: 11.8, pitch: 0, bearing: 0, hasWards: true },
  Bhopal: { lng: 77.4126, lat: 23.2599, zoom: 12.0, pitch: 0, bearing: 0, hasWards: false },
  Ujjain: { lng: 75.7849, lat: 23.1765, zoom: 12.4, pitch: 0, bearing: 0, hasWards: false },
  Dewas: { lng: 76.0534, lat: 22.9676, zoom: 12.4, pitch: 0, bearing: 0, hasWards: false },
};

let cachedNagarNigam = null;

const loadIndoreWards = () => {
  const filePath = fs.existsSync(CUSTOM_WARDS_PATH) ? CUSTOM_WARDS_PATH : ORIGINAL_WARDS_PATH;
  const raw = fs.readFileSync(filePath, 'utf8');
  const geojson = JSON.parse(raw);

  // Normalize properties for consistent frontend display & editing
  geojson.features = geojson.features.map((f, idx) => {
    const props = f.properties || {};
    const wardNo = String(props.wardNumber || props.sourcewardcode || idx + 1);
    const wardName = props.wardName || props.ward_lgd_name || `Ward ${wardNo}`;
    return {
      ...f,
      id: f.id || `ward-${wardNo}`,
      properties: {
        ...props,
        wardNumber: wardNo,
        wardName,
        label: `Ward ${wardNo}: ${wardName}`,
      },
    };
  });

  return geojson;
};

const computeNagarNigamBoundary = (wardsGeoJson) => {
  if (cachedNagarNigam) return cachedNagarNigam;
  try {
    // Dissolve all 85 ward polygons into one outer Indore Nagar Nigam (IMC) boundary
    let merged = wardsGeoJson.features[0];
    for (let i = 1; i < wardsGeoJson.features.length; i++) {
      try {
        const res = turf.union(turf.featureCollection([merged, wardsGeoJson.features[i]]));
        if (res) merged = res;
      } catch {
        // Skip invalid individual geometry ring if any
      }
    }
    cachedNagarNigam = {
      type: 'FeatureCollection',
      features: [
        {
          ...merged,
          properties: {
            name: 'Indore Municipal Corporation (Nagar Nigam)',
            shortName: 'IMC Boundary',
            totalWards: wardsGeoJson.features.length,
          },
        },
      ],
    };
  } catch {
    // Fallback to convex hull of all ward vertices
    const hull = turf.convex(wardsGeoJson);
    cachedNagarNigam = {
      type: 'FeatureCollection',
      features: hull
        ? [{ ...hull, properties: { name: 'Indore Municipal Corporation (Nagar Nigam)', shortName: 'IMC Boundary' } }]
        : [],
    };
  }
  return cachedNagarNigam;
};

const getMapConfig = asyncWrapper(async (req, res) => {
  const { city } = req.params;
  const config = CITY_CENTERS[city];
  if (!config) return badRequest(res, `Unsupported city: ${city}`);

  return success(res, {
    city,
    ...config,
    isEdited: city === 'Indore' && fs.existsSync(CUSTOM_WARDS_PATH),
  });
});

const getMapLayers = asyncWrapper(async (req, res) => {
  const { city } = req.params;
  const config = CITY_CENTERS[city];
  if (!config) return badRequest(res, `Unsupported city: ${city}`);

  // 25km radius buffer around city center
  const metroRadius25km = {
    type: 'FeatureCollection',
    features: [
      {
        ...turf.circle([config.lng, config.lat], 25, { steps: 96, units: 'kilometers' }),
        properties: {
          name: `${city} + 25 km Metro Region`,
          radiusKm: 25,
        },
      },
    ],
  };

  if (city !== 'Indore') {
    return success(res, {
      city,
      hasWards: false,
      wards: null,
      nagarNigam: null,
      metroRadius25km,
    });
  }

  const wards = loadIndoreWards();
  const nagarNigam = computeNagarNigamBoundary(wards);

  return success(res, {
    city: 'Indore',
    hasWards: true,
    isEdited: fs.existsSync(CUSTOM_WARDS_PATH),
    wards,
    nagarNigam,
    metroRadius25km,
  });
});

const updateIndoreWards = asyncWrapper(async (req, res) => {
  const { wards } = req.body;
  if (!wards || wards.type !== 'FeatureCollection' || !Array.isArray(wards.features)) {
    return badRequest(res, 'Valid GeoJSON FeatureCollection in "wards" is required');
  }

  fs.writeFileSync(CUSTOM_WARDS_PATH, JSON.stringify(wards, null, 2), 'utf8');
  cachedNagarNigam = null; // Invalidate IMC boundary cache so it recomputes

  return success(res, { count: wards.features.length, isEdited: true }, 'Indore ward boundaries saved');
});

const resetIndoreWards = asyncWrapper(async (req, res) => {
  if (fs.existsSync(CUSTOM_WARDS_PATH)) {
    fs.unlinkSync(CUSTOM_WARDS_PATH);
  }
  cachedNagarNigam = null;
  const wards = loadIndoreWards();
  return success(res, { wards, isEdited: false }, 'Indore ward boundaries reset to default');
});

const getRecentMapPosts = asyncWrapper(async (req, res) => {
  const { city } = req.params;
  if (!CITY_CENTERS[city]) return badRequest(res, `Unsupported city: ${city}`);

  const userId = req.user ? req.user.id : null;
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

  // Fetch recent city posts and filter to last 24h with valid GPS coordinates
  const recentPosts = await postRepository.findByCity(city, {
    sort: { createdAt: -1 },
    skip: 0,
    limit: 200,
  });

  const allGpsPosts = recentPosts.filter((p) => (
    p.location && typeof p.location.lat === 'number' && typeof p.location.lng === 'number'
  ));
  const recent24hPosts = allGpsPosts.filter((p) => new Date(p.createdAt) >= cutoff);
  const gpsPosts = recent24hPosts.length > 0 ? recent24hPosts : allGpsPosts.slice(0, 100);

  const enriched = await enrichPosts(gpsPosts, userId);

  const geojson = {
    type: 'FeatureCollection',
    features: enriched.map((post) => ({
      type: 'Feature',
      id: String(post._id),
      geometry: {
        type: 'Point',
        coordinates: [Number(post.location.lng), Number(post.location.lat)],
      },
      properties: {
        postId: String(post._id),
        type: String(post.type || 'text'),
        content: String(post.content || ''),
        isBreaking: Boolean(post.isBreaking),
        isAnonymous: Boolean(post.isAnonymous),
        likeCount: Number(post.likeCount || 0),
        commentCount: Number(post.commentCount || 0),
        createdAt: post.createdAt ? new Date(post.createdAt).toISOString() : new Date().toISOString(),
        wardNumber: post.location?.wardNumber ? String(post.location.wardNumber) : null,
        wardName: post.location?.wardName ? String(post.location.wardName) : null,
        locationLabel: String(post.location?.label || city),
        authorName: String(post.author?.displayName || post.author?.username || 'Citizen'),
        authorUsername: String(post.author?.username || 'anonymous'),
        authorAvatar: String(post.author?.avatar || ''),
        authorRole: String(post.author?.role || 'user'),
      },
    })),
  };

  return success(res, {
    city,
    count: enriched.length,
    posts: enriched,
    geojson,
  });
});

module.exports = {
  getMapConfig,
  getMapLayers,
  updateIndoreWards,
  resetIndoreWards,
  getRecentMapPosts,
};
