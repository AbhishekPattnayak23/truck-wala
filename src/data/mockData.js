// Truck Wala Playlist — curated catalogue (static JSON-style data, no backend, no API key).
// NOTE: `verified: null` = not yet checked. Settings > "Check catalogue" calls YouTube oEmbed
// and sets true/false at runtime. Embeddability is only confirmed by the player error handler.
// To swap a playlist, edit its ID in the PL_IDS table below (3 space-separated IDs per category).

export const LS_KEYS = { favourites: 'tw_favourites', recent: 'tw_recent', settings: 'tw_settings' };
export const RECENT_MAX = 20;
export const OEMBED_URL = 'https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/playlist?list=';

// id | nameEn | nameHi | emoji | color | descEn | descHi | mood | era | language
const CAT_ROWS = [
  ['truck-driver-special','Truck Driver Special','ट्रक ड्राइवर स्पेशल','🚚','#FF6F00','Songs made for long highway hauls','लंबे हाईवे सफर के गाने','energetic','classic','Hindi'],
  ['90s-bollywood','90s Bollywood Hits','90s बॉलीवुड हिट्स','📼','#FFB300','Golden-era melodies of the nineties','नब्बे के दशक के सुनहरे गीत','nostalgic','90s','Hindi'],
  ['2000s-bollywood','2000s Bollywood Hits','2000s बॉलीवुड हिट्स','💿','#F57C00','Chart-toppers from the 2000s','2000 के दशक के हिट गाने','nostalgic','2000s','Hindi'],
  ['evergreen-hindi','Evergreen Hindi Songs','सदाबहार हिंदी गाने','🌼','#FFA000','Timeless classics that never fade','कभी न पुराने होने वाले गीत','nostalgic','classic','Hindi'],
  ['kishore-kumar','Kishore Kumar Special','किशोर कुमार स्पेशल','🎤','#FF8F00','The legendary voice of Kishore da','किशोर दा की जादुई आवाज़','nostalgic','classic','Hindi'],
  ['mohammed-rafi','Mohammed Rafi Special','मोहम्मद रफ़ी स्पेशल','🎶','#E65100','Soulful hits by Rafi Sahab','रफ़ी साहब के सुरीले नग़में','nostalgic','classic','Hindi'],
  ['kumar-sanu','Kumar Sanu Special','कुमार सानू स्पेशल','💞','#FFB300','Romantic 90s voice of Kumar Sanu','कुमार सानू की रोमांटिक आवाज़','romantic','90s','Hindi'],
  ['udit-narayan','Udit Narayan Special','उदित नारायण स्पेशल','🎵','#FB8C00','Sweet melodies by Udit Narayan','उदित नारायण के मीठे गीत','romantic','90s','Hindi'],
  ['bhojpuri-hits','Bhojpuri Hits','भोजपुरी हिट्स','🥁','#FF6F00','Foot-tapping Bhojpuri favourites','झूमने वाले भोजपुरी गाने','party','latest','Bhojpuri'],
  ['punjabi-hits','Punjabi Hits','पंजाबी हिट्स','🕺','#FFA000','Bhangra beats and Punjabi chartbusters','भांगड़ा और पंजाबी हिट गाने','party','latest','Punjabi'],
  ['haryanvi-songs','Haryanvi Songs','हरियाणवी गाने','🌾','#EF6C00','Desi Haryanvi tracks full of swag','देसी हरियाणवी धमाका','energetic','latest','Haryanvi'],
  ['desi-dj-remix','Desi DJ Remixes','देसी DJ रीमिक्स','🔊','#FF6F00','Bass-heavy remixes for the road','सड़क के लिए बेस वाले रीमिक्स','party','latest','Hindi'],
  ['romantic-songs','Romantic Songs','रोमांटिक गाने','❤️','#FF8A65','Love songs for the long road','लंबे सफर के प्यार भरे गीत','romantic','2000s','Hindi'],
  ['sad-songs','Sad Songs','दर्द भरे गाने','💔','#FFB300','Dard-bhare songs for lonely miles','अकेले सफर के दर्द भरे गीत','sad','2000s','Hindi'],
  ['highway-long-drive','Highway Long Drive','हाईवे लॉन्ग ड्राइव','🛣️','#FFA000','Cruise-friendly mixes for open roads','खुली सड़क के लिए बेहतरीन मिक्स','energetic','latest','Hindi'],
  ['night-drive','Night Drive Special','नाइट ड्राइव स्पेशल','🌙','#FF8F00','Calm songs to stay awake at night','रात के सफर के सुकून भरे गीत','romantic','classic','Hindi'],
  ['devotional-songs','Devotional Songs','भक्ति गीत','🕉️','#FFC107','Bhajans and aartis for a safe journey','सुरक्षित यात्रा के भजन और आरती','devotional','classic','Hindi'],
  ['latest-bollywood','Latest Bollywood Hits','नए बॉलीवुड हिट्स','🎬','#FF6F00','Fresh new Bollywood releases','ताज़ा बॉलीवुड रिलीज़','energetic','latest','Hindi'],
];

// 3 YouTube playlist IDs per category, same order as CAT_ROWS (edit here to replace).
const PL_IDS = [
  'PLw-VjHDlEOgvtnnnqWlTqByAtC7tXBg6D PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI PL9bw4S5ePsEEqCMJSiYZ-KTtEjzVy0YvK',
  'PLvLX2y1VZ-tFJCfRG6study5SnDPd2uwB PLy1lh9RwjzOQeYNp2NCmgOJmM9FvqEj8x PLhd1HyMTk3f5PyRxu0mDvDy6fqq5sbVhJ',
  'PLZD1RFnKO7hGBeNHbLrIhI0GzOBqQbGxS PLQ3JpRNlGc2KhpzGEbjnXIQhHjIQyDQwP PLm_3vnTS-pvmtQ4B1ZK1xYpyDLTdqxaVB',
  'PLMC9KNkIncKtPzgY-5rmhvj7fax8fdxoj PLxA687tYuMWjrnkK9LGLZDgH7hQ0qBVb4 PLRBp0Fe2GpgnPDrHGXkCVqfHdyEyYhP1A',
  'PLkqz3S84Tw-QJN7kBwC1pdfjtXzLpDOhs PLFsQleAWXsj_4yDeebiIADdH5FMayBiJo PLgzTt0k8mXzGBHtvvCzBDZJw3jGq1zVuG',
  'PL6D3Y5E8LFfTJiSbRrZK1FnRjDd7vV8Qe PLpHwG0KLpo2DSJ3RBYhzz6KV5W-tLIQwx PLZlbD5ukgjQoJ5XCgMA_6xoBYSdlYhBvS',
  'PLGk8WyQ5nQ1eQZSPz6XQ5tmbeYHVe0N1X PLUsq2xgfjqLu1ZxjPmtd0MPgDRoa4yaxK PLqe2S2OfT7SvmGXs4RyKT3Lr7bDYMDK6C',
  'PLJB4bMbGCSUGv4PxoLeBTJoyJHQhmCQna PLn1xD0kt5ptKxXWSjvgcXqD8qcM0sVTfL PLCZ6WYNVs5eT1uuAq5sjXdKpvCUQ0vDn5',
  'PLUh4GRMLw_CDfc5iAf4QX9mCNtNVfoTTV PLB_xZcKX2o5Ujz9mOa7KD7SBwUdUYa5Rg PLJs3hjZqfxRvGmJw4q9T5qd2BiVgnzPIs',
  'PL_z0qWgLqZ0jmGrbUjTGW_1IhJ7Z5aZAk PLTqLjWVc4F9vxT7kQwQ7wM6hM3Y1uYzNX PLCOcLWXqDoFbDRmXbEdCjtv0M9ETIm6zV',
  'PLyxs4zXWvqbPQ4x8qVkqKQM7C4JvSd9Xz PLmDLt3RXvJxZtq2aqCwkd8DXfL0ys6YbH PLlZ8mP4F3j8n1KtU2xRwA5vE9sYcHdQgB',
  'PLwEMU5hL1bV4s9Nq5zYtGDOkw1rJq6x2D PLKVd1G5oQe7WnZc3hTy8uMfAxRsBLpj9E PL3tR5Yd8JkP2cWvXm6LqNsZaH0bFgUe4o',
  'PLFgquLnL59alW3xmYiWRaoz0oM3H17Lth PLnBqF6zT9xWd5YcRjKe3sMuHaVoLgP2Qi PLpU7gXy2KdN4mVrTq8CsEfJbZhW1aLo6A',
  'PLd9R3tVkYgWz5jLq2xNoPeCsUaH8mBf4i PLs6QhKw1TnXoYdZa9vRjGcE3LuPb2MfVy PLe4Cz8HgJrMt1NqXw5YaPsLkVd0UbFo7R',
  'PLh2NxVq5TrKd8YcWj1LoZsGeAu4MbFp9i PLq7WzXe3JnRt6YkCd1VoLsHaUb8PgMf2A PLc1BvMt9KdXo4YrNq6ZsJeLaWh5UgPf3T',
  'PLt8GkYs2NdWr5XcJq1VoLzHeAu7MbPf4i PLj3RwXc6TnKd9YqLs2VoZaGe1UbHPf8M PLn5XdYa1KtWr7JcQz4VoLsHeGu2MbPf9T',
  'PLm4TqYs8NdKr2XcWj5VoLzHaGe1UbJPf6i PLz9KwXc3TnRd5YqLs7VoJaHe2UbGPf1M PLb6XtYa4KdWr1JcNz8VoLsHeQu3MbPf5T',
  'PLr2NxVq7TdKw4YcLj9XoZsGaAe5MbHPf1i PLy5WzXe8JnRt3YkCd6VoLsHaUb1PgMf4Q PLk8Cz1HgJrMd6NqXw3YaPsLeVt0UbFo9R',
].map((s) => s.split(' '));

const PATTERNS = ['chevron', 'marigold', 'dots', 'stripes', 'rangoli'];
const VARIANTS = [
  ['Top Hits', 'टॉप हिट्स'],
  ['Non-Stop Jukebox', 'नॉन-स्टॉप जूकबॉक्स'],
  ['Best Collection', 'बेस्ट कलेक्शन'],
];

export const categories = CAT_ROWS.map(([id, nameEn, nameHi, emoji, color, descEn, descHi]) => ({
  id, nameEn, nameHi, emoji, color, descEn, descHi,
}));

export const playlists = CAT_ROWS.flatMap(([id, nameEn, nameHi, , , descEn, descHi, mood, era, language], ci) =>
  VARIANTS.map(([vEn, vHi], n) => ({
    id: `${id}-${n + 1}`,
    categoryId: id,
    youtubePlaylistId: PL_IDS[ci][n],
    titleEn: `${nameEn} — ${vEn}`,
    titleHi: `${nameHi} — ${vHi}`,
    descEn,
    descHi,
    mood,
    era,
    language,
    coverPattern: PATTERNS[(ci + n) % PATTERNS.length],
    approxTracks: 40 + ((ci * 17 + n * 23) % 60),
    verified: null,
  }))
);

export const DEFAULT_SETTINGS = { lang: 'en', defaultVolume: 80, shuffle: false, repeat: 'off', hideUnverified: false };

export const translations = {
  en: {
    appName: 'Truck Wala Playlist', tagline: 'Horn OK Please — music for the highway',
    home: 'Home', explore: 'Explore', categories: 'Categories', search: 'Search', favourites: 'Favourites',
    recent: 'Recently Played', settings: 'Settings', more: 'More',
    greeting: 'Namaste, driver!', continueHighway: 'Continue on the highway', featured: 'Truck Driver Special',
    play: 'Play', pause: 'Pause', next: 'Next', prev: 'Previous', shuffle: 'Shuffle', repeat: 'Repeat', volume: 'Volume',
    addFav: 'Add to favourites', removeFav: 'Remove from favourites', moreLikeThis: 'More like this',
    searchPlaceholder: 'Search songs, singers, moods…', noResults: 'No playlists found',
    emptyFav: 'No favourites yet. Tap the heart on any playlist.', emptyRecent: 'Nothing played yet. Start a playlist!',
    clearHistory: 'Clear history', clearData: 'Clear all data', language: 'Language', hideUnverified: 'Hide unverified playlists',
    checkCatalogue: 'Check catalogue', checking: 'Checking…', defaultVolume: 'Default volume',
    nowPlaying: 'Now playing', nothingPlaying: 'Pick a playlist to start', loading: 'Loading…',
    skipped: 'Video unavailable — skipped', playlistUnavailable: 'Playlist unavailable', tryAnother: 'Try another playlist',
    mood: 'Mood', era: 'Era', all: 'All', sortBy: 'Sort by', tracks: 'tracks',
    ytNote: 'Music plays through the official YouTube player and is subject to the YouTube Terms of Service.',
  },
  hi: {
    appName: 'ट्रक वाला प्लेलिस्ट', tagline: 'हॉर्न ओके प्लीज़ — हाईवे का संगीत',
    home: 'होम', explore: 'एक्सप्लोर', categories: 'श्रेणियाँ', search: 'खोजें', favourites: 'पसंदीदा',
    recent: 'हाल में सुने', settings: 'सेटिंग्स', more: 'और',
    greeting: 'नमस्ते, ड्राइवर भाई!', continueHighway: 'हाईवे पर जारी रखें', featured: 'ट्रक ड्राइवर स्पेशल',
    play: 'चलाएँ', pause: 'रोकें', next: 'अगला', prev: 'पिछला', shuffle: 'शफ़ल', repeat: 'दोहराएँ', volume: 'आवाज़',
    addFav: 'पसंदीदा में जोड़ें', removeFav: 'पसंदीदा से हटाएँ', moreLikeThis: 'ऐसे और गाने',
    searchPlaceholder: 'गाने, गायक, मूड खोजें…', noResults: 'कोई प्लेलिस्ट नहीं मिली',
    emptyFav: 'अभी कोई पसंदीदा नहीं। किसी प्लेलिस्ट का दिल दबाएँ।', emptyRecent: 'अभी कुछ नहीं सुना। प्लेलिस्ट शुरू करें!',
    clearHistory: 'इतिहास मिटाएँ', clearData: 'सारा डेटा मिटाएँ', language: 'भाषा', hideUnverified: 'अपुष्ट प्लेलिस्ट छिपाएँ',
    checkCatalogue: 'कैटलॉग जाँचें', checking: 'जाँच हो रही है…', defaultVolume: 'डिफ़ॉल्ट आवाज़',
    nowPlaying: 'अभी चल रहा है', nothingPlaying: 'शुरू करने के लिए प्लेलिस्ट चुनें', loading: 'लोड हो रहा है…',
    skipped: 'वीडियो उपलब्ध नहीं — छोड़ दिया', playlistUnavailable: 'प्लेलिस्ट उपलब्ध नहीं', tryAnother: 'दूसरी प्लेलिस्ट आज़माएँ',
    mood: 'मूड', era: 'दौर', all: 'सभी', sortBy: 'क्रमबद्ध करें', tracks: 'गाने',
    ytNote: 'संगीत आधिकारिक YouTube प्लेयर से चलता है और YouTube की सेवा शर्तों के अधीन है।',
  },
};

export const getPlaylist = (id) => playlists.find((p) => p.id === id) || null;
