// Truck Wala Playlist — static configuration: categories, Explore groups, settings defaults and translations.
// Songs, playlists and artists are NOT stored here; they are fetched live from the Audius API (see src/services/audiusApi.js).
// Each category carries an Audius search `query` (tracks), a `playlistQuery` (playlists), a broader `fallbackQuery`
// and an optional Audius `genre` used for trending when a niche query returns too few streamable tracks.

export const LS_KEYS = {
  favourites: 'tw_fav_songs',
  recent: 'tw_recent_songs',
  settings: 'tw_settings',
  queue: 'tw_queue',
  player: 'tw_player_prefs',
  apiBase: 'tw_api_base',
};
export const RECENT_MAX = 20;

// id | nameEn | nameHi | emoji | color | descEn | descHi | query | playlistQuery | fallbackQuery | genre | mood | era | language
const CAT_ROWS = [
  ['truck-driver-special', 'Truck Driver Special', 'ट्रक ड्राइवर स्पेशल', '🚚', '#FF6F00', 'Songs made for long highway hauls', 'लंबे हाईवे सफर के गाने', 'truck driver', 'road trip', 'desi', 'World', 'energetic', 'classic', 'Hindi'],
  ['90s-bollywood', '90s Bollywood Hits', '90s बॉलीवुड हिट्स', '📼', '#FFB300', 'Golden-era melodies of the nineties', 'नब्बे के दशक के सुनहरे गीत', '90s bollywood', 'bollywood', 'bollywood', 'World', 'nostalgic', '90s', 'Hindi'],
  ['2000s-bollywood', '2000s Bollywood Hits', '2000s बॉलीवुड हिट्स', '💿', '#F57C00', 'Chart-toppers from the 2000s', '2000 के दशक के हिट गाने', '2000s bollywood', 'bollywood', 'bollywood', 'World', 'nostalgic', '2000s', 'Hindi'],
  ['evergreen-hindi', 'Evergreen Hindi Songs', 'सदाबहार हिंदी गाने', '🌼', '#FFA000', 'Timeless classics that never fade', 'कभी न पुराने होने वाले गीत', 'hindi classic', 'hindi', 'hindi', 'World', 'nostalgic', 'classic', 'Hindi'],
  ['kishore-kumar', 'Kishore Kumar Special', 'किशोर कुमार स्पेशल', '🎤', '#FF8F00', 'The legendary voice of Kishore da', 'किशोर दा की जादुई आवाज़', 'kishore kumar', 'kishore', 'old hindi', 'World', 'nostalgic', 'classic', 'Hindi'],
  ['mohammed-rafi', 'Mohammed Rafi Special', 'मोहम्मद रफ़ी स्पेशल', '🎶', '#E65100', 'Soulful hits by Rafi Sahab', 'रफ़ी साहब के सुरीले नग़में', 'mohammed rafi', 'rafi', 'old hindi', 'World', 'nostalgic', 'classic', 'Hindi'],
  ['kumar-sanu', 'Kumar Sanu Special', 'कुमार सानू स्पेशल', '💞', '#FFB300', 'Romantic 90s voice of Kumar Sanu', 'कुमार सानू की रोमांटिक आवाज़', 'kumar sanu', 'bollywood romantic', 'bollywood', 'World', 'romantic', '90s', 'Hindi'],
  ['udit-narayan', 'Udit Narayan Special', 'उदित नारायण स्पेशल', '🎵', '#FB8C00', 'Sweet melodies by Udit Narayan', 'उदित नारायण के मीठे गीत', 'udit narayan', 'bollywood romantic', 'bollywood', 'World', 'romantic', '90s', 'Hindi'],
  ['bhojpuri-hits', 'Bhojpuri Hits', 'भोजपुरी हिट्स', '🥁', '#FF6F00', 'Foot-tapping Bhojpuri favourites', 'झूमने वाले भोजपुरी गाने', 'bhojpuri', 'bhojpuri', 'desi', 'World', 'party', 'latest', 'Bhojpuri'],
  ['punjabi-hits', 'Punjabi Hits', 'पंजाबी हिट्स', '🕺', '#FFA000', 'Bhangra beats and Punjabi chartbusters', 'भांगड़ा और पंजाबी हिट गाने', 'punjabi', 'punjabi', 'bhangra', 'World', 'party', 'latest', 'Punjabi'],
  ['haryanvi-songs', 'Haryanvi Songs', 'हरियाणवी गाने', '🌾', '#EF6C00', 'Desi Haryanvi tracks full of swag', 'देसी हरियाणवी धमाका', 'haryanvi', 'haryanvi', 'desi', 'World', 'energetic', 'latest', 'Haryanvi'],
  ['desi-dj-remix', 'Desi DJ Remixes', 'देसी DJ रीमिक्स', '🔊', '#FF6F00', 'Bass-heavy remixes for the road', 'सड़क के लिए बेस वाले रीमिक्स', 'desi remix', 'desi', 'bollywood remix', 'Electronic', 'party', 'latest', 'Hindi'],
  ['romantic-songs', 'Romantic Songs', 'रोमांटिक गाने', '❤️', '#FF8A65', 'Love songs for the long road', 'लंबे सफर के प्यार भरे गीत', 'hindi romantic', 'romantic', 'hindi', 'Pop', 'romantic', '2000s', 'Hindi'],
  ['sad-songs', 'Sad Songs', 'दर्द भरे गाने', '💔', '#FFB300', 'Dard-bhare songs for lonely miles', 'अकेले सफर के दर्द भरे गीत', 'hindi sad', 'sad', 'hindi', 'Pop', 'sad', '2000s', 'Hindi'],
  ['highway-long-drive', 'Highway Long Drive', 'हाईवे लॉन्ग ड्राइव', '🛣️', '#FFA000', 'Cruise-friendly mixes for open roads', 'खुली सड़क के लिए बेहतरीन मिक्स', 'long drive', 'drive', 'chill', 'Electronic', 'energetic', 'latest', 'Hindi'],
  ['night-drive', 'Night Drive Special', 'नाइट ड्राइव स्पेशल', '🌙', '#FF8F00', 'Calm songs to stay awake at night', 'रात के सफर के सुकून भरे गीत', 'night drive', 'night', 'lofi', 'Lo-Fi', 'romantic', 'classic', 'Hindi'],
  ['devotional-songs', 'Devotional Songs', 'भक्ति गीत', '🕉️', '#FFC107', 'Bhajans and aartis for a safe journey', 'सुरक्षित यात्रा के भजन और आरती', 'bhajan', 'bhajan', 'devotional', 'Devotional', 'devotional', 'classic', 'Hindi'],
  ['latest-bollywood', 'Latest Bollywood Hits', 'नए बॉलीवुड हिट्स', '🎬', '#FF6F00', 'Fresh new Bollywood releases', 'ताज़ा बॉलीवुड रिलीज़', 'bollywood', 'bollywood', 'hindi', 'World', 'energetic', 'latest', 'Hindi'],
];

export const categories = CAT_ROWS.map(([id, nameEn, nameHi, emoji, color, descEn, descHi, query, playlistQuery, fallbackQuery, genre, mood, era, language]) => ({
  id, nameEn, nameHi, emoji, color, descEn, descHi, query, playlistQuery, fallbackQuery, genre, mood, era, language,
}));

export const getCategory = (id) => categories.find((c) => c.id === id) || null;

// Explore page: three tab groups. Each chip maps to an Audius track search `query`, with a `fallbackQuery`
// (and optional `genre`) used when the niche query returns fewer than ~5 streamable tracks.
export const exploreGroups = {
  mood: [
    { id: 'energetic', en: 'Energetic', hi: 'जोशीले', emoji: '⚡', query: 'hindi energetic', fallbackQuery: 'desi', genre: 'Electronic' },
    { id: 'romantic', en: 'Romantic', hi: 'रोमांटिक', emoji: '❤️', query: 'hindi romantic', fallbackQuery: 'romantic', genre: 'Pop' },
    { id: 'sad', en: 'Sad', hi: 'दर्द भरे', emoji: '💔', query: 'hindi sad', fallbackQuery: 'sad', genre: 'Pop' },
    { id: 'party', en: 'Party', hi: 'पार्टी', emoji: '🎉', query: 'desi party', fallbackQuery: 'bollywood', genre: 'Electronic' },
    { id: 'devotional', en: 'Devotional', hi: 'भक्ति', emoji: '🕉️', query: 'bhajan', fallbackQuery: 'devotional', genre: 'Devotional' },
    { id: 'nostalgic', en: 'Nostalgic', hi: 'पुरानी यादें', emoji: '📼', query: 'old hindi', fallbackQuery: 'hindi', genre: 'World' },
  ],
  era: [
    { id: '70s', en: '70s', hi: '70 का दशक', emoji: '🎞️', query: '70s hindi', fallbackQuery: 'old hindi', genre: 'World' },
    { id: '80s', en: '80s', hi: '80 का दशक', emoji: '📻', query: '80s hindi', fallbackQuery: 'old hindi', genre: 'World' },
    { id: '90s', en: '90s', hi: '90 का दशक', emoji: '📼', query: '90s bollywood', fallbackQuery: 'bollywood', genre: 'World' },
    { id: '2000s', en: '2000s', hi: '2000 का दशक', emoji: '💿', query: '2000s bollywood', fallbackQuery: 'bollywood', genre: 'World' },
    { id: '2010s', en: '2010s', hi: '2010 का दशक', emoji: '📱', query: '2010s bollywood', fallbackQuery: 'bollywood', genre: 'World' },
    { id: 'latest', en: 'Latest', hi: 'नए गाने', emoji: '🎬', query: 'bollywood', fallbackQuery: 'hindi', genre: 'World' },
  ],
  language: [
    { id: 'hindi', en: 'Hindi', hi: 'हिंदी', emoji: '🇮🇳', query: 'hindi', fallbackQuery: 'bollywood', genre: 'World' },
    { id: 'bhojpuri', en: 'Bhojpuri', hi: 'भोजपुरी', emoji: '🥁', query: 'bhojpuri', fallbackQuery: 'desi', genre: 'World' },
    { id: 'punjabi', en: 'Punjabi', hi: 'पंजाबी', emoji: '🕺', query: 'punjabi', fallbackQuery: 'bhangra', genre: 'World' },
    { id: 'haryanvi', en: 'Haryanvi', hi: 'हरियाणवी', emoji: '🌾', query: 'haryanvi', fallbackQuery: 'desi', genre: 'World' },
    { id: 'rajasthani', en: 'Rajasthani', hi: 'राजस्थानी', emoji: '🏜️', query: 'rajasthani', fallbackQuery: 'indian folk', genre: 'World' },
    { id: 'marathi', en: 'Marathi', hi: 'मराठी', emoji: '🪔', query: 'marathi', fallbackQuery: 'indian', genre: 'World' },
  ],
};

// Queries used on Home. Trending tracks come from /tracks/trending (optionally by genre);
// top playlists come from /playlists/trending, falling back to a playlist search.
export const HOME_QUERIES = {
  trendingGenre: '',
  trendingSongs: 'hindi',
  topPlaylists: 'hindi',
  fallbackPlaylists: 'bollywood',
};

export const DEFAULT_SETTINGS = {
  lang: 'en',
  defaultVolume: 80,
  apiBase: '',
  shuffle: false,
  repeat: 'off', // off | all | one
};

export const translations = {
  en: {
    appName: 'Truck Wala Playlist', tagline: 'Horn OK Please — music for the highway',
    home: 'Home', explore: 'Explore', categories: 'Categories', search: 'Search', favourites: 'Favourites',
    recent: 'Recently Played', settings: 'Settings', more: 'More',
    greeting: 'Namaste, driver!', heroTitle: 'Highway ka Jukebox', heroSub: 'Live desi tracks, streamed straight to your cabin',
    continueHighway: 'Continue on the highway', featured: 'Truck Driver Special',
    play: 'Play', playAll: 'Play All', pause: 'Pause', next: 'Next', prev: 'Previous',
    shuffle: 'Shuffle', repeat: 'Repeat', repeatOff: 'Repeat off', repeatAll: 'Repeat all', repeatOne: 'Repeat one', volume: 'Volume', mute: 'Mute',
    addFav: 'Add to favourites', removeFav: 'Remove from favourites', addToQueue: 'Add to queue', moreLikeThis: 'More like this',
    songs: 'Songs', playlists: 'Playlists', albums: 'Albums', artists: 'Artists', tracks: 'songs',
    searchPlaceholder: 'Search songs, artists, playlists…', searchSongs: 'Search songs', searchHint: 'Type a song, artist or playlist name',
    noResults: 'Nothing found', noSongs: 'No songs found', noPlaylists: 'No playlists found', noArtists: 'No artists found',
    verified: 'Verified artist', artistTracks: 'Tracks by this artist', followers: 'followers', by: 'by',
    emptyFav: 'No favourite songs yet. Tap the heart on any song.', emptyRecent: 'Nothing played yet. Start a song!',
    clearHistory: 'Clear history', clearFavourites: 'Clear favourites', clearData: 'Clear all data', clearDataConfirm: 'Clear favourites, history and settings?',
    language: 'Language', defaultVolume: 'Default volume',
    nowPlaying: 'Now playing', nothingPlaying: 'Pick a song to start', loading: 'Loading…', buffering: 'Buffering…',
    queue: 'Queue', queueEmpty: 'Queue is empty', upNext: 'Up next', clearQueue: 'Clear queue', expand: 'Expand player', collapse: 'Collapse player',
    trending: 'Trending Now', topPlaylists: 'Top Playlists', browseCategories: 'Browse categories', seeAll: 'See all',
    mood: 'Mood', era: 'Era', all: 'All', byLanguage: 'Language',
    shuffleDefault: 'Shuffle by default', repeatMode: 'Repeat mode',
    apiUrl: 'Audius API host (optional)', apiUrlHint: 'Leave blank to use the official Audius API (api.audius.co). Paste another Audius discovery host if you want to pin a specific one.',
    apiUrlPlaceholder: 'https://api.audius.co/v1',
    testConnection: 'Test connection', testing: 'Testing…', connectionOk: 'Connected', connectionFailed: 'Connection failed',
    saveUrl: 'Save URL', saved: 'Saved', resetUrl: 'Use defaults', activeEndpoint: 'Active endpoint', activeHost: 'Active Audius host',
    apiDown: 'Cannot reach the music server', apiDownHint: 'The Audius API did not respond. Check your internet, retry, or set another Audius host in Settings.',
    retry: 'Retry', openSettings: 'Open Settings', details: 'Details',
    songUnavailable: 'Song unavailable — skipped', trackUnavailable: 'This track cannot be streamed', streamGated: 'This track is gated and cannot be played here',
    tooManyErrors: 'Several songs failed in a row. Playback stopped.',
    autoplayBlocked: 'Tap play to start — your browser blocked autoplay', playbackError: 'Playback problem',
    playlistNotFound: 'Playlist not found', backToCategories: 'Back to categories', back: 'Back',
    audiusNote: 'Music is streamed from the open Audius API. Content belongs to its respective artists and is for personal listening only.',
    playlistSongs: 'songs in this playlist', noRecent: 'No recent songs',
    audio: 'Audio', data: 'Data', about: 'About', playback: 'Playback',
    horn: 'Horn OK Please',
  },
  hi: {
    appName: 'ट्रक वाला प्लेलिस्ट', tagline: 'हॉर्न ओके प्लीज़ — हाईवे का संगीत',
    home: 'होम', explore: 'एक्सप्लोर', categories: 'श्रेणियाँ', search: 'खोजें', favourites: 'पसंदीदा',
    recent: 'हाल में सुने', settings: 'सेटिंग्स', more: 'और',
    greeting: 'नमस्ते, ड्राइवर भाई!', heroTitle: 'हाईवे का जूकबॉक्स', heroSub: 'लाइव देसी गाने, सीधे आपकी केबिन में',
    continueHighway: 'हाईवे पर जारी रखें', featured: 'ट्रक ड्राइवर स्पेशल',
    play: 'चलाएँ', playAll: 'सब चलाएँ', pause: 'रोकें', next: 'अगला', prev: 'पिछला',
    shuffle: 'शफ़ल', repeat: 'दोहराएँ', repeatOff: 'दोहराना बंद', repeatAll: 'सब दोहराएँ', repeatOne: 'एक गाना दोहराएँ', volume: 'आवाज़', mute: 'म्यूट',
    addFav: 'पसंदीदा में जोड़ें', removeFav: 'पसंदीदा से हटाएँ', addToQueue: 'कतार में जोड़ें', moreLikeThis: 'ऐसे और गाने',
    songs: 'गाने', playlists: 'प्लेलिस्ट', albums: 'एल्बम', artists: 'कलाकार', tracks: 'गाने',
    searchPlaceholder: 'गाने, कलाकार, प्लेलिस्ट खोजें…', searchSongs: 'गाने खोजें', searchHint: 'गाने, कलाकार या प्लेलिस्ट का नाम लिखें',
    noResults: 'कुछ नहीं मिला', noSongs: 'कोई गाना नहीं मिला', noPlaylists: 'कोई प्लेलिस्ट नहीं मिली', noArtists: 'कोई कलाकार नहीं मिला',
    verified: 'वेरिफ़ाइड कलाकार', artistTracks: 'इस कलाकार के गाने', followers: 'फ़ॉलोअर्स', by: 'कलाकार:',
    emptyFav: 'अभी कोई पसंदीदा गाना नहीं। किसी गाने का दिल दबाएँ।', emptyRecent: 'अभी कुछ नहीं सुना। कोई गाना शुरू करें!',
    clearHistory: 'इतिहास मिटाएँ', clearFavourites: 'पसंदीदा मिटाएँ', clearData: 'सारा डेटा मिटाएँ', clearDataConfirm: 'पसंदीदा, इतिहास और सेटिंग्स मिटाएँ?',
    language: 'भाषा', defaultVolume: 'डिफ़ॉल्ट आवाज़',
    nowPlaying: 'अभी चल रहा है', nothingPlaying: 'शुरू करने के लिए गाना चुनें', loading: 'लोड हो रहा है…', buffering: 'बफ़र हो रहा है…',
    queue: 'कतार', queueEmpty: 'कतार खाली है', upNext: 'अगले गाने', clearQueue: 'कतार साफ़ करें', expand: 'प्लेयर खोलें', collapse: 'प्लेयर बंद करें',
    trending: 'अभी ट्रेंडिंग', topPlaylists: 'टॉप प्लेलिस्ट', browseCategories: 'श्रेणियाँ देखें', seeAll: 'सभी देखें',
    mood: 'मूड', era: 'दौर', all: 'सभी', byLanguage: 'भाषा',
    shuffleDefault: 'डिफ़ॉल्ट रूप से शफ़ल', repeatMode: 'दोहराने का मोड',
    apiUrl: 'Audius API होस्ट (वैकल्पिक)', apiUrlHint: 'खाली छोड़ने पर आधिकारिक Audius API (api.audius.co) इस्तेमाल होगा। किसी ख़ास होस्ट के लिए दूसरा Audius होस्ट डालें।',
    apiUrlPlaceholder: 'https://api.audius.co/v1',
    testConnection: 'कनेक्शन जाँचें', testing: 'जाँच हो रही है…', connectionOk: 'कनेक्ट हो गया', connectionFailed: 'कनेक्शन नहीं हुआ',
    saveUrl: 'URL सेव करें', saved: 'सेव हो गया', resetUrl: 'डिफ़ॉल्ट इस्तेमाल करें', activeEndpoint: 'चालू एंडपॉइंट', activeHost: 'चालू Audius होस्ट',
    apiDown: 'म्यूज़िक सर्वर तक नहीं पहुँच पाए', apiDownHint: 'Audius API ने जवाब नहीं दिया। इंटरनेट जाँचें, दोबारा कोशिश करें, या सेटिंग्स में दूसरा Audius होस्ट डालें।',
    retry: 'दोबारा कोशिश करें', openSettings: 'सेटिंग्स खोलें', details: 'विवरण',
    songUnavailable: 'गाना उपलब्ध नहीं — छोड़ दिया', trackUnavailable: 'यह गाना स्ट्रीम नहीं हो सकता', streamGated: 'यह गाना लॉक है और यहाँ नहीं चल सकता',
    tooManyErrors: 'लगातार कई गाने नहीं चले। प्लेबैक रुक गया।',
    autoplayBlocked: 'शुरू करने के लिए प्ले दबाएँ — ब्राउज़र ने ऑटोप्ले रोका', playbackError: 'प्लेबैक में समस्या',
    playlistNotFound: 'प्लेलिस्ट नहीं मिली', backToCategories: 'श्रेणियों पर वापस', back: 'वापस',
    audiusNote: 'संगीत ओपन Audius API से स्ट्रीम होता है। सामग्री के अधिकार संबंधित कलाकारों के पास हैं और यह केवल निजी सुनने के लिए है।',
    playlistSongs: 'गाने इस प्लेलिस्ट में', noRecent: 'कोई हाल का गाना नहीं',
    audio: 'ऑडियो', data: 'डेटा', about: 'जानकारी', playback: 'प्लेबैक',
    horn: 'हॉर्न ओके प्लीज़',
  },
};
